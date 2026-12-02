"""Derive standard phonological processes from (spelling, dictionary pronunciation).
Only derivations whose final output equals the dictionary pronunciation are kept."""
import itertools, json, re, sys, unicodedata

ON = list('ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ')
VO = list('ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ')
CO = [''] + list('ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ')

def dec(word):
    out = []
    for ch in word:
        o = ord(ch) - 0xAC00
        if not 0 <= o < 11172:
            return None
        out.append([ON[o // 588], VO[(o % 588) // 28], CO[o % 28]])
    return out

def com(syls):
    s = ''
    for on, vo, co in syls:
        s += chr(0xAC00 + ON.index(on) * 588 + VO.index(vo) * 28 + CO.index(co))
    return s

NEUT = {'ㄱ': 'ㄱ', 'ㄲ': 'ㄱ', 'ㅋ': 'ㄱ', 'ㄷ': 'ㄷ', 'ㅅ': 'ㄷ', 'ㅆ': 'ㄷ', 'ㅈ': 'ㄷ', 'ㅊ': 'ㄷ',
        'ㅌ': 'ㄷ', 'ㅎ': 'ㄷ', 'ㅂ': 'ㅂ', 'ㅍ': 'ㅂ', 'ㄴ': 'ㄴ', 'ㄹ': 'ㄹ', 'ㅁ': 'ㅁ', 'ㅇ': 'ㅇ'}
CL = {'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ',
      'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ'}
ASP = {'ㄱ': 'ㅋ', 'ㄷ': 'ㅌ', 'ㅂ': 'ㅍ', 'ㅈ': 'ㅊ'}
TENSE = {'ㄱ': 'ㄲ', 'ㄷ': 'ㄸ', 'ㅂ': 'ㅃ', 'ㅅ': 'ㅆ', 'ㅈ': 'ㅉ'}
NASAL = {'ㄱ': 'ㅇ', 'ㄷ': 'ㄴ', 'ㅂ': 'ㅁ'}
IY = set('ㅣㅑㅕㅛㅠ')

# rule name -> (type, rank)
RULE = {
    'ㄴ 첨가': ('첨가', 0), '사이시옷 뒤 된소리': ('', 6), '자음군 단순화': ('탈락', 1), '음절의 끝소리 규칙': ('교체', 2),
    '거센소리되기': ('축약', 3), 'ㅎ 탈락': ('탈락', 3), '구개음화': ('교체', 4),
    '비음화': ('교체', 5), 'ㄹ의 비음화': ('교체', 5), '유음화': ('교체', 5), '된소리되기': ('교체', 6), '연음': ('', 7),
}

def close(x):
    """coda in closing position -> list of (consonant, steps[(rule, coda, onset_override?)])"""
    res = []
    if x in CL:
        for keep in CL[x]:
            c = keep
            st = [('자음군 단순화', c)]
            if NEUT[c] != c:
                c = NEUT[c]
                st.append(('음절의 끝소리 규칙', c))
            res.append((c, st))
    elif x:
        if NEUT[x] != x:
            res.append((NEUT[x], [('음절의 끝소리 규칙', NEUT[x])]))
        else:
            res.append((x, []))
    else:
        res.append(('', []))
    return res

def boundary(x, y, v):
    """alternatives for coda x, next onset y, next vowel v.
    returns list of (final_coda, final_onset, steps) where steps = [(rule, coda_after, onset_after)]"""
    alts = []
    def add(c, o, st):
        alts.append((c, o, st))

    if y == 'ㅇ':
        if not x:
            add('', 'ㅇ', [])
        else:
            # ㄴ 첨가 then consonant boundary with ㄴ
            if v in IY and x != 'ㅇ' or (v in IY and x == 'ㅇ'):
                for c, o, st in boundary(x, 'ㄴ', v):
                    add(c, o, [('ㄴ 첨가', x, 'ㄴ')] + st)
            # 연음 before a formal morpheme
            if x in CL:
                a, b = CL[x]
                if b == 'ㅎ':
                    add('', a, [('ㅎ 탈락', a, 'ㅇ'), ('연음', '', a)])
                elif b == 'ㅌ' and v == 'ㅣ':
                    add(a, 'ㅊ', [('구개음화', a, 'ㅊ')])
                else:
                    add(a, b, [('연음', a, b)])
                    if b in TENSE and a in 'ㄱㅂ':
                        add(a, TENSE[b], [('연음', a, b), ('된소리되기', a, TENSE[b])])
            elif x == 'ㅎ':
                add('', 'ㅇ', [('ㅎ 탈락', '', 'ㅇ')])
            elif x == 'ㅇ':
                add('ㅇ', 'ㅇ', [])
            else:
                if x in ('ㄷ', 'ㅌ') and v == 'ㅣ':
                    add('', {'ㄷ': 'ㅈ', 'ㅌ': 'ㅊ'}[x], [('구개음화', '', {'ㄷ': 'ㅈ', 'ㅌ': 'ㅊ'}[x])])
                add('', x, [('연음', '', x)])
            # 대표음으로 바꾼 뒤 연음 (실질 형태소 앞)
            for c, st in close(x):
                if c and c != 'ㅇ' and st:
                    add('', c, [(r, k, 'ㅇ') for r, k in st] + [('연음', '', c)])
        return alts

    if y == 'ㅎ':
        if x in ASP:
            o = ASP[x]
            st = [('거센소리되기', '', o)]
            add('', o, st)
            if o == 'ㅌ' and v == 'ㅣ':
                add('', 'ㅊ', st + [('구개음화', '', 'ㅊ')])
        if x in CL and CL[x][1] in ASP:
            a, b = CL[x]
            add(a, ASP[b], [('거센소리되기', a, ASP[b])])
        for c, st in close(x):
            if st and c in ASP:
                add('', ASP[c], [(r, k, 'ㅎ') for r, k in st] + [('거센소리되기', '', ASP[c])])
        if not x or x in 'ㄴㄹㅁㅇ':
            add(x, 'ㅎ', [])
        return alts

    # consonant onset
    if x == 'ㅎ' or (x in CL and CL[x][1] == 'ㅎ'):
        rest = '' if x == 'ㅎ' else CL[x][0]
        if y in ASP:
            add(rest, ASP[y], [('거센소리되기', rest, ASP[y])])
        if y == 'ㄴ':
            if x == 'ㅎ':
                add('ㄴ', 'ㄴ', [('음절의 끝소리 규칙', 'ㄷ', 'ㄴ'), ('비음화', 'ㄴ', 'ㄴ')])
            else:
                add(rest, 'ㄴ', [('ㅎ 탈락', rest, 'ㄴ')])
                if rest == 'ㄹ':
                    add('ㄹ', 'ㄹ', [('ㅎ 탈락', rest, 'ㄴ'), ('유음화', 'ㄹ', 'ㄹ')])
        return alts

    if x == 'ㅅ' and y in TENSE:
        add('', TENSE[y], [('사이시옷 뒤 된소리', '', TENSE[y])])
    for c, st0 in close(x):
        base = [(r, k, y) for r, k in st0]
        cands = [(c, y, base)]
        # ㄹ handling
        if y == 'ㄹ':
            if c in ('ㅁ', 'ㅇ'):
                cands = [(c, 'ㄴ', base + [('ㄹ의 비음화', c, 'ㄴ')])]
            elif c in NASAL:
                n = NASAL[c]
                cands = [(n, 'ㄴ', base + [('ㄹ의 비음화', c, 'ㄴ'), ('비음화', n, 'ㄴ')])]
            elif c == 'ㄴ':
                cands = [('ㄹ', 'ㄹ', base + [('유음화', 'ㄹ', 'ㄹ')]), ('ㄴ', 'ㄴ', base + [('ㄹ의 비음화', 'ㄴ', 'ㄴ')])]
        elif y == 'ㄴ' and c == 'ㄹ':
            cands = [('ㄹ', 'ㄹ', base + [('유음화', 'ㄹ', 'ㄹ')])]
        elif y in ('ㄴ', 'ㅁ') and c in NASAL:
            cands = [(NASAL[c], y, base + [('비음화', NASAL[c], y)])]
        for cc, oo, st in cands:
            add(cc, oo, st)
            if oo in TENSE and cc in ('ㄱ', 'ㄷ', 'ㅂ', 'ㄴ', 'ㅁ', 'ㄹ', 'ㅇ', ''):
                add(cc, TENSE[oo], st + [('된소리되기', cc, TENSE[oo])])
    return alts

def norm_pron(p):
    p = re.sub(r'[ː:\-\s]', '', p)
    return p

def derive(spell, pron):
    spell = re.sub(r'[\-\s]', '', spell)
    S, T = dec(spell), dec(norm_pron(pron))
    if not S or not T or len(S) != len(T):
        return None
    if any(a[1] != b[1] for a, b in zip(S, T)):
        return None
    n = len(S)
    per = []
    for i in range(n):
        x = S[i][2]
        if i == n - 1:
            opts = [(c, None, [(r, k, None) for r, k in st]) for c, st in close(x)]
            ok = [o for o in opts if o[0] == T[i][2]]
        else:
            opts = boundary(x, S[i + 1][0], S[i + 1][1])
            ok = [o for o in opts if o[0] == T[i][2] and o[1] == T[i + 1][0]]
        if not ok:
            return None
        ok.sort(key=lambda o: len([s for s in o[2] if s[0] != '연음']))
        per.append(ok[0])
    # first syllable onset must match
    if S[0][0] != T[0][0]:
        return None
    # build global sequence of steps ordered by rule rank
    events = []
    for i, (c, o, st) in enumerate(per):
        for j, (r, k, oo) in enumerate(st):
            events.append((RULE[r][1], i, j, r, k, oo))
    keyed=[]
    for i,(c,o,st) in enumerate(per):
        m=-1
        for j,(r,k,oo) in enumerate(st):
            m=max(m,RULE[r][1]); keyed.append((m,i,j,r,k,oo))
    events=sorted(keyed)
    cur = [list(s) for s in S]
    chain = []
    for rank, i, j, r, k, oo in events:
        cur[i][2] = k
        if oo is not None and i + 1 < n:
            cur[i + 1][0] = oo
        form = com(cur)
        chain.append([r, RULE[r][0], form])
    if com(cur) != com(T):
        return None
    if not chain:
        return []
    # merge consecutive 비음화 double step (ㄹ의 비음화 + 앞 비음화) keeps both
    return chain

def summary(chain):
    t = {'교체': 0, '탈락': 0, '첨가': 0, '축약': 0}
    for r, ty, f in chain:
        if ty:
            t[ty] += 1
    return t, t['첨가'] - t['탈락'] - t['축약']

if __name__ == '__main__':
    tests = [('국물', '궁물'), ('막일', '망닐'), ('물약', '물략'), ('맏이', '마지'), ('굳히다', '구치다'),
             ('넓죽하다', '넙쭈카다'), ('읊다', '읍따'), ('흙화덕', '흐콰덕'), ('끓이다', '끄리다'),
             ('홑옷', '호돋'), ('끝인사', '끄딘사'), ('앞일', '암닐'), ('삯일', '상닐'), ('종로', '종노'),
             ('백로', '뱅노'), ('신라', '실라'), ('벼훑이', '벼훌치'), ('급행열차', '그팽녈차'), ('옷맵시', '온맵씨'),
             ('좋아', '조ː아'), ('넓히다', '널피다'), ('닭장', '닥짱'), ('얹다', '언따'), ('견디다', '견디다'),
             ('색연필', '생년필'), ('꽃잎', '꼰닙'), ('풀잎', '풀립'), ('놓는', '논는'), ('않는', '안는'),
             ('밭이랑', '반니랑'), ('닭이', '달기'), ('넋이', '넉씨'), ('의견란', '의견난')]
    for s, p in tests:
        ch = derive(s, p)
        print(s, p, '→', ' / '.join(f'{r}({t}) {f}' for r, t, f in ch) if ch else None, summary(ch) if ch else '')
