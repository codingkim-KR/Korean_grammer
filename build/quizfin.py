"""quiz.py가 정한 판별 축에 '기출 예문', '판단할 말', 문항 문장, 선택지를 붙인다.

결과
  quiz[cardId] = [축, 질문, 정답, 선택지, 예문, 예문 종류, 출현 위치 번호]
    축이 ''이면 선택지 문제 없이 예문만 쓰는 카드(답 떠올리기)
  예문 종류: s 문제지 문장 발췌, p 지면 표기, e 해설 속 예문, c 상황 설명
  예문 안의 〔 〕는 판단할 말 표시
"""
import re, collections, unicodedata
from quiz import AXES, build, hash_, stem_final, CO

AXES['tense']['o'] = ['과거', '현재', '미래', '과거 회상']

# ---------- 조사 고르기 ----------
def batchim(w):
    for ch in reversed(str(w)):
        o = ord(ch)
        if 0xAC00 <= o <= 0xD7A3:
            t = (o - 0xAC00) % 28
            return '' if not t else ('ㄹ' if CO[t] == 'ㄹ' else 'x')
        if 0x11A8 <= o <= 0x11FF or 0xD7CB <= o <= 0xD7FB: return 'ㄹ' if o == 0x11AF else 'x'
        if 0x1161 <= o <= 0x11A7 or 0xD7B0 <= o <= 0xD7C6: return ''
        if 0x1100 <= o <= 0x115F: return 'x'
        if 0x3131 <= o <= 0x314E: return 'ㄹ' if ch == 'ㄹ' else 'x'
        if 0x314F <= o <= 0x318E: return ''
        if ch.isalnum(): return ''
    return ''

def jq(w, k):
    """‘w’ + 알맞은 조사"""
    b = batchim(w)
    if k == '으로': p = '로' if b in ('', 'ㄹ') else '으로'
    else: p = {'은': ('은', '는'), '이': ('이', '가'), '을': ('을', '를'), '과': ('과', '와')}[k][0 if b else 1]
    return '‘' + w + '’' + p

def nfs(s): return unicodedata.normalize('NFC', s or '').replace(' ', '')
def quotes(s): return re.findall(r'‘([^’]{1,40})’', s or '')

# ---------- 예문 ----------
GRAM = re.compile(r'어근|어간|접사|접두|접미|어미|조사|활용|규칙|파생|합성|의문문|형태소|품사|명사|대명사|수사|동사|형용사|부사|관형|감탄사|피동|사동|높임|시제|음운|변동|발음|표기|문장|성분|주어|목적어|서술어|보어|생략|의존|용언|체언|단어|교체|탈락|첨가|축약|분석|결합|형태|기능|의미|자립|실질|형식|해당|선지|보기|자료|모음|자음|국어|어휘|표준어')
PART = r'(?:을|를|이|가|은|는|의|에|에서|에게|께|께서|로|으로|과|와|도|만|이다|처럼|보다)'

def excerpt(o):
    t = o[3] or ''
    if '〔' not in t: return None
    seg = (t.split(' · ', 1)[1] if ' · ' in t else t).strip()
    seg = re.sub(r'<\s*보\s*기[^>]*>\s*', '', seg).replace('◦', ' ')
    seg = re.sub(r'^(…?)\s*(?:\d+\s*>|[)\]>:,.])\s*', r'\1', seg)
    seg = re.sub(r'^…\s+', '…', re.sub(r'\s{2,}', ' ', seg))
    if '[' in seg or '‘' in seg or '’' in seg: return None
    if GRAM.search(re.sub(r'〔[^〕]*〕', '', seg)): return None
    seg = re.sub(r'〕\s+(?=' + PART + r'(?:\s|[,.…!?]|$))', '〕', seg)
    seg = re.sub(r'\s+(?=[,.!?])', '', seg)
    seg = re.sub(r'\s{2,}', ' ', seg).strip()
    core = seg.strip('…').strip()
    outside = re.sub(r'〔[^〕]*〕', '', core).strip()
    if len(outside.replace(' ', '')) < 4 or len(core) > 90: return None
    if re.search(r'[가-힣]{8,}', outside): return None   # 띄어쓰기가 빠진 추출문
    return seg

JAMO = set('ㄱㄴㄹㅁㅂㅅ')
JPART = {'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㅄ': 'ㅂㅅ'}
FORMS = {'case': ['만', '뿐', '대로', '도', '은', '는', '까지', '마저', '조차', '부터', '밖에', '처럼', '마다', '이나', '나', '이야', '야', '라도', '이라도', '와', '과', '하고', '이랑', '랑', '에', '에서', '에게', '한테', '로', '으로', '보다', '같이', '의', '이', '가', '을', '를', '께', '께서'],
         'depn': ['만', '뿐', '대로', '만큼', '데', '지', '바', '채', '줄', '리', '수', '것', '듯', '따름', '밖에', '차', '판', '터', '만치', '척', '체', '김', '등', '들'],
         'honor': ['께', '께서']}
def mark(text, h, t):
    """예문 속 판단할 말에 〔 〕 표시"""
    if '〔' in text: return text
    tj = (t or '').strip('-‒–')
    if tj in JAMO:
        hit = []
        for i, ch in enumerate(text):
            o = ord(ch) - 0xAC00
            if 0 <= o < 11172:
                b = CO[o % 28]
                if b == tj or tj in JPART.get(b, ''): hit.append(i)
        end = [i for i in hit if i + 1 == len(text) or not ('가' <= text[i + 1] <= '힣')]
        for i in (end or hit)[:1]: return text[:i] + '〔' + text[i] + '〕' + text[i + 1:]
        return text
    if (t or '').startswith(('-', '‒', '–')) and tj:
        for mm in re.finditer(re.escape(tj), text):
            j = mm.end()
            if j == len(text) or not ('가' <= text[j] <= '힣'):
                return text[:mm.start()] + '〔' + tj + '〕' + text[j:]
    for w in (t, h):
        w = (w or '').strip()
        w = w.strip('-‒–')
        if w.endswith('다') and len(w) > 1 and w not in text: w = w[:-1]
        if not w or w == text: continue
        i = text.find(w)
        if i < 0: continue
        if w == t and h:
            hs = h.strip('-').rstrip('다') if len(h) > 1 else h
            j = text.find(hs)
            if j >= 0:
                k = text.find(w, j)
                if 0 <= k < j + len(hs): i = k
        return text[:i] + '〔' + w + '〕' + text[i + len(w):]
    return text

def example(c, ax, t):
    """(예문, 종류, 출현 위치)"""
    h = c[1]; occ = c[15]
    if ax == 'sai': return '', '', -1
    for i, o in enumerate(occ):
        s = excerpt(o)
        if s: return s, 's', i
    for i, o in enumerate(occ):
        p = (o[1] or '').strip()
        if ' ' in p and '→' not in p and len(p) <= 40 and not re.search(r'[\[\]]', p) and not p.startswith(('-', '‒', '–')):
            m = mark(p, h, t)
            if '〔' in m or nfs(p) != nfs(h) or ax in NEED or ax == 'depn': return m, 'p', i
    for i, o in enumerate(occ):
        p = (o[1] or '').strip()
        if p and nfs(p) != nfs(h) and len(p) <= 30 and not re.search(r'[\[\]→]', p) and not p.startswith(('-', '‒', '–')):
            return mark(p, h, t), 'p', i
    if not ax or h.startswith(('-', '‒', '–')): return '', '', -1
    stem = h[:-1] if h.endswith('다') and len(h) > 1 else h
    if ax == 'nominal':
        m = re.search(r'(?:관형어|부사어)\s*‘([^’]+)’', c[3]) or re.search(r'‘([^’]+)’(?:이|가)\s*(?:명사\s*)?‘' + re.escape(h), c[3])
        if m: return mark(m.group(1) + ' ' + h, h, t), 'e', -1
    key = (t or stem).strip('-')
    for q in quotes(c[3]):
        if ' ' in q and key and key in q and len(q) > len(h) and '→' not in q and not GRAM.search(q):
            return mark(q, h, t), 'e', -1
    return '', '', -1

def unspace(text, T):
    """띄어쓰기 문제: 판단할 말 앞을 붙여 적어 답이 드러나지 않게 한다"""
    t0 = (T or '').strip('-‒–')
    m = re.search(r'〔([^〕]*)〕', text)
    if m and t0:
        inner = m.group(1); i = inner.find(t0)
        if i >= 0: text = text[:m.start()] + inner[:i].rstrip(' ') + '〔' + t0 + '〕' + inner[i + len(t0):] + text[m.end():]
    return re.sub(r'\s+〔', '〔', text)

# ---------- 판단할 말 ----------
TAG = {'case': r'보조사|.*격 조사|접속 조사|주격 조사', 'honor': r'.*조사', 'depn': r'의존 명사|보조사|조사',
       'nominal': r'명사형 전성 어미|명사형 어미|.*접미사', 'pref': r'.*선어말 어미', 'mkcase': r'.*조사',
       'morphtype': r'.*어간|명사|대명사|부사|관형사|수사'}

BOJO = ['만', '뿐', '대로', '도', '은', '는', '까지', '마저', '조차', '부터', '밖에', '마다', '이나', '나', '이야', '야', '라도', '이라도', '요', '커녕', '든지', '이든지']
BYANS = {'보조사': BOJO, '부사격 조사': ['에', '에서', '에게', '한테', '께', '로', '으로', '보다', '처럼', '만큼', '같이', '와', '과', '하고', '랑', '이랑', '더러', '보고'],
         '주격 조사': ['이', '가', '께서', '에서'], '접속 조사': ['와', '과', '하고', '이랑', '랑', '이며', '에다']}
TAGANS = {'보조사': '보조사', '부사격 조사': '부사격', '주격 조사': '주격', '접속 조사': '접속'}

def target(c, ax, ans=''):
    m = TAG.get(ax)
    if not m: return ''
    need = TAGANS.get(ans, '') if ax == 'case' else ''
    for seg, tag in re.findall(r'([^\s+\[\]()]+)\s*\[([^\]]+)\]', c[4] or ''):
        if re.fullmatch(m, tag) and nfs(seg) != nfs(c[1]) and need in tag: return seg
    if ax == 'mkcase':
        parts = [p.strip() for p in re.sub(r'\[[^\]]*\]', '', c[4] or '').split('+')]
        if len(parts) == 2 and parts[1] and nfs(parts[1]) != nfs(c[1]): return parts[1]
    if ax in ('case', 'depn', 'honor'):
        pool = BYANS.get(ans, []) if ax == 'case' else FORMS[ax]
        hn = nfs(c[1]); cands = []
        for q in set(quotes(c[3])) | set(pool):
            qn = nfs(q)
            if qn not in pool or qn == hn: continue
            i = hn.find(qn, 1)
            if i >= 1: cands.append((len(qn), -i, q))
        if cands: return max(cands)[2]
    return ''

# ---------- 질문 ----------
def question(ax, h, t, e):
    T = t or h
    if ax == 'word': return '‘' + h + '’의 짜임은?'
    if ax == 'conj': return jq(h, '은') + ' 어떻게 활용할까?'
    if ax == 'short': return '‘' + h + '’의 ‘-아/-어’ 활용형은 줄여 쓸 수 있을까?'
    if ax == 'voice': return '‘' + h + '’에 나타난 문법 요소는?'
    if ax == 'nominal': return ('‘' + h + '’의 ' + jq(t, '은') if t else '‘' + h + '’에 쓰인 ‘-(으)ㅁ, -기, -이’는') + ' 무엇일까?'
    if ax == 'pos': return '이 예문에서 ‘' + h + '’의 품사는?'
    if ax == 'case': return ('‘' + h + '’의 ' if t else '') + jq(T, '은') + ' 어떤 조사일까?'
    if ax == 'honor': return jq(T, '으로') + ' 높이는 대상은?'
    if ax == 'depn': return jq(T, '은') + ' 무엇이고, 어떻게 띄어 쓸까?'
    if ax == 'aux': return '이 예문의 ' + jq(h, '은') + ' 본용언일까, 보조 용언일까?'
    if ax == 'neg': return jq(h, '은') + ' 어떤 부정 표현일까?'
    if ax == 'pref': return ('‘' + h + '’에 쓰인 ' if t else '선어말 어미 ') + jq(T, '이') + ' 나타내는 것은?'
    if ax == 'mkpref': return '중세 국어의 선어말 어미 ' + jq(h, '이') + ' 나타내는 것은?'
    if ax == 'syll': return '‘' + h + '’의 음절 유형은?'
    if ax == 'cons': return '‘' + h + '’의 조음 위치와 조음 방법은?'
    if ax == 'sai': return '사이시옷 규정에 맞게 적은 것은?'
    if ax == 'onoma': return jq(h, '은') + ' 무엇을 흉내 낸 말일까?'
    if ax == 'disc': return '이 담화에서 ' + jq(h, '은') + ' 어떤 표현일까?'
    if ax == 'rootmean': return '합성어 ‘' + h + '’에서 어근은 어떤 뜻으로 쓰였을까?'
    if ax == 'poly': return '이 예문의 ' + jq(h, '과') + ' 같은 꼴의 다른 쓰임은 어떤 관계일까?'
    if ax == 'adcl': return '‘' + h + '’의 관형절에서 생략된 성분은?'
    if ax == 'mkcase': return '중세 국어 ' + ('‘' + h + '’에 쓰인 ' if t else '') + jq(T, '은') + ' 어떤 조사일까?'
    if ax == 'mkq': return jq(h, '은') + ' 어떤 의문문에 쓰일까?'
    if ax == 'hist': return '‘' + h + '’에서 일어난 변화는?'
    if ax == 'ptype': return jq(h, '은') + ' 어떤 음운 변동 유형일까?'
    if ax == 'morphtype': return ('‘' + h + '’의 ' if t else '') + jq(T, '은') + ' 어떤 형태소일까?'
    if ax == 'valency': return '이 예문에서 ' + jq(h, '은') + ' 몇 자리 서술어일까?'
    if ax == 'tense':
        if h.startswith(('-', '‒', '–')): return '관형사형 어미 ' + jq(h, '이') + ' 나타내는 시제는?'
        return ('‘' + h + '’의 관형사형 어미 ' + jq(e, '이') if e and nfs(e) != nfs(h) else '관형사형 ' + jq(h, '이')) + ' 나타내는 시제는?'
    if ax == 'conn': return jq(h, '으로') + ' 이어진 문장은?'
    if ax == 'ending':
        if e and nfs(e) != nfs(h): return '‘' + h + '’에 쓰인 ' + jq(e, '은') + ' 어떤 어미일까?'
        return jq(h, '은') + ' 어떤 어미일까?'
    raise KeyError(ax)

# ---------- 선택지 ----------
def options(ax, ans, given, key, h):
    """보기 수가 다섯 이하면 늘 같은 순서로 다 보여 주고, 많으면 넷을 골라 섞는다"""
    mix = lambda a: sorted(a, key=lambda o: hash_(key + '|' + o))
    if given: return mix(given)
    allo = AXES[ax]['o']
    if len(allo) <= 5: return list(allo)
    chosen = [ans]
    pair = AXES[ax].get('pair', {}).get(ans)
    if pair: chosen.append(pair)
    for n in AXES[ax].get('near', {}).get(ans, []):
        if n not in chosen and len(chosen) < 4: chosen.append(n)
    if ax == 'conj':
        f = stem_final(h)
        m = {'ㅅ': 'ㅅ 불규칙 활용', 'ㄷ': 'ㄷ 불규칙 활용', 'ㅂ': 'ㅂ 불규칙 활용', '르': '르 불규칙 활용', 'ㅎ': 'ㅎ 불규칙 활용'}.get(f)
        for n in ([m] if m else []) + (['규칙 활용'] if ans != '규칙 활용' else []):
            if n not in chosen and len(chosen) < 4: chosen.append(n)
    rest = sorted([o for o in allo if o not in chosen], key=lambda o: hash_(key + o))
    return mix(chosen + rest[:4 - len(chosen)])

# ---------- 묶기 ----------
AMBIG = {'이', '그', '저', '하나', '둘', '셋', '넷', '다섯', '여섯', '몇', '새', '헌', '아니', '보다', '같이', '만큼', '대로', '뿐', '오늘', '내일'}
NEED = {'nominal', 'conn', 'valency', 'aux', 'poly'}
DROP = {'rootstem', 'poly'}

def finalize(D, cardc, CON):
    C = D['cards']; byid = {c[0]: c for c in C}
    raw, _, _ = build(D, cardc, CON)
    groups = collections.defaultdict(set)
    for k, (ax, ans, o, e) in raw.items(): groups[nfs(byid[k][1])].add((ax, ans))
    vocab = {i for i, o in enumerate(CON) if o['unit'] == 'V'}
    out = {}; stat = collections.Counter(); demote = collections.Counter()
    for c in C:
        if not c[12]: continue
        k = c[0]; h = c[1]
        r = raw.get(k)
        if r and r[0] in DROP: demote[r[0]] += 1; r = None
        if r and r[0] == 'morphtype' and '의존 명사' in (c[4] or ''): demote['morphtype'] += 1; r = None
        if not r:
            ex, kind, oi = example(c, '', '')
            if ex and (kind != 'p' or '〔' in ex): out[k] = ['', '', '', [], ex, kind, oi]
            continue
        ax, ans, given, e = r
        if ax == 'ending' and e == '-던': ax, ans = 'tense', '과거 회상'
        elif ax == 'ending' and e == '-는': ax, ans = 'tense', '현재'
        elif ax == 'ending' and e in ('-ㄹ', '-을'): ax, ans = 'tense', '미래'
        t = e if ax == 'tense' else target(c, ax, ans)
        if ax == 'ending': t = e or ''
        ex, kind, oi = example(c, ax, t)
        if ax == 'disc' and ans in ('지시 표현', '대용 표현') and not ex:
            x = re.sub(r'\s+', ' ', c[3]).strip()
            if x and not re.search(r'지시|대용', x): ex, kind, oi = x, 'c', -1
        bare = ' ' not in h
        need = ax in NEED or (ax == 'pos' and h in AMBIG) or (ax == 'depn' and bare and not t) or (ax == 'case' and h in ('와', '과', '와/과')) \
            or (len(groups[nfs(h)]) > 1 and bare) or (ax == 'disc' and ans in ('지시 표현', '대용 표현'))
        if need and not (ex and (' ' in ex or kind == 'c')):
            demote[ax] += 1
            if ex and (kind != 'p' or '〔' in ex): out[k] = ['', '', '', [], ex, kind, oi]
            continue
        if ax == 'depn':
            if not ex and ' ' in h: ex, oi = mark(h, '', t or h), -1
            if ex: ex, kind = unspace(ex, t or h), 'd'
        q = question(ax, h, t if nfs(t) != nfs(h) else '', e)
        opts = options(ax, ans, given, k, h)
        assert ans in opts, (k, ax, ans, opts)
        out[k] = [ax, q, ans, opts, ex, kind, oi]
        stat[ax] += 1
    return out, stat, demote
