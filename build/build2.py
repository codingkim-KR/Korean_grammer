import json, sys, re, os, collections, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from concepts_a import P
from concepts_b import W
from concepts_c import S, M, H, N
from concepts_d import UNITS2, NEW_CONCEPTS, EXTRA_BODY, EXTRA_EX, EXTRA_TRAP, NEW_CMP
from cmap import CMAP, REF_EXTRA
from phon import derive

DPATH, PHPATH, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
D = json.load(open(DPATH)); C = D['cards']; Q = D['q']; E = D['ex']; R = D['reference']; RO = D['reference_occurrences']
PH = json.load(open(PHPATH))
nf = lambda s: unicodedata.normalize('NFC', str(s or '')).lower().replace(' ', '')

# ---- concept list (order) ----
CON = P + W + S + M + H + N
for cid, (how, anchor, obj) in NEW_CONCEPTS.items():
    if how == 'after':
        i = [c['id'] for c in CON].index(anchor); CON.insert(i + 1, obj)
    else:
        CON.append(obj)
ids = [c['id'] for c in CON]
assert len(ids) == len(set(ids))
for cid, extra in EXTRA_BODY.items(): CON[ids.index(cid)].setdefault('body', []).extend(extra)
for cid, extra in EXTRA_EX.items(): CON[ids.index(cid)].setdefault('ex', []).extend(extra)
for cid, extra in EXTRA_TRAP.items(): CON[ids.index(cid)].setdefault('traps', []).extend(extra)
cidx = {c: i for i, c in enumerate(ids)}
errs = []

# ---- label mapping ----
V = [c for c in C if c[12]]
vlabels = collections.Counter(c[2] for c in V)
def topic(c): return ' '.join(Q[o[0]][4] for o in c[15])
def cond_ok(c, cond):
    if not cond: return True
    if cond.get('codes') and not any(x in c[8] for x in cond['codes']): return False
    if cond.get('re') and not re.search(cond['re'], c[3] + ' ' + c[1] + ' ' + topic(c)): return False
    if cond.get('hist') and '→' not in c[1]: return False
    if cond.get('nohist') and '→' in c[1]: return False
    return True
card_con = collections.defaultdict(list)
used = set()
for cid, items in CMAP.items():
    if cid not in cidx: errs.append(('cmap concept missing', cid)); continue
    for it in items:
        lab, cond = (it if isinstance(it, tuple) else (it, None))
        used.add(lab)
        if lab not in vlabels: errs.append(('label not in data', cid, lab)); continue
        for c in V:
            if c[2] == lab and cond_ok(c, cond) and cid not in card_con[c[0]]:
                card_con[c[0]].append(cid)
# phonology
RMAP = {'음절의 끝소리 규칙': 'coda', '자음군 단순화': 'cluster', '비음화': 'nasal', 'ㄹ의 비음화': 'nasal', '유음화': 'liquid',
        '구개음화': 'palatal', '된소리되기': 'fortis', 'ㄴ 첨가': 'ninsert', '거센소리되기': 'aspirate', 'ㅎ 탈락': 'drop',
        '사이시옷 뒤 된소리': 'sai', '연음': 'syllable'}
NOCH = {'구개음화': 'palatal', '된소리': 'fortis', '사잇소리': 'sai', 'ㄴ 첨가': 'ninsert', '비음화': 'nasal', '유음화': 'liquid'}
byid = {c[0]: c for c in C}
for k, v in PH.items():
    ch = v['chain']; c = byid[k]
    order = []
    for r, t, f in ch:
        if t or r in ('사이시옷 뒤 된소리',): order.append(RMAP[r])
    for r, t, f in ch:
        if r == '연음': order.append('syllable')
    if sum(1 for r, t, f in ch if t) >= 2: order.append('count')
    if not ch:
        txt = topic(c) + ' ' + ' '.join(o[3] or '' for o in c[15])
        for kw, cid in NOCH.items():
            if kw in txt: order.append(cid)
    for cid in order:
        if cid not in card_con[k]: card_con[k].append(cid)
FALLBACK = [('음절', 'syllable'), ('연음', 'syllable'), ('모음의 발음', 'system'), ('단모음', 'system'), ('표준어', 'spelling'),
            ('활용', 'regular'), ('음운 변동', 'count'), ('발음', 'count')]
for c in V:
    if card_con.get(c[0]): continue
    t = topic(c)
    for kw, cid in FALLBACK:
        if kw in t: card_con[c[0]].append(cid); break
unused = [(l, n) for l, n in vlabels.items() if l not in used and l != '표준 발음']
unmapped = [c for c in V if not card_con.get(c[0])]
print('unused labels', unused)
print('unmapped verified', len(unmapped), collections.Counter(c[2] for c in unmapped).most_common(20))

# ---- order concepts within a card: primary first (order of CON) but keep phon order for pron cards ----
VOCAB = {cid for cid in ids if CON[cidx[cid]]['unit'] == 'V'}
cardc = {}
for k, lst in card_con.items():
    if k in PH: cardc[k] = [cidx[x] for x in lst]
    else: cardc[k] = sorted({cidx[x] for x in lst})

# ---- per-concept data ----
def short_exam(e):
    s = str(e[1]); s = re.sub(r'대학수학능력시험 (\d+)월 모의평가', r'\1월 모평', s)
    return s.replace('대학수학능력시험', '수능').replace('전국연합학력평가', '학평')
def latest(c):
    best = None
    for o in c[15]:
        e = E[Q[o[0]][1]]
        if best is None or str(e[8]) > str(best[8]): best = e
    return best
out = []
for o in CON:
    cid = o['id']
    cards = [c for c in V if cid in card_con.get(c[0], [])]
    cards.sort(key=lambda c: (-c[13], -(int(str(latest(c)[8])[:4]) if latest(c) else 0), c[1]))
    # real printed phrases
    phr = []; seen = set()
    for c in cards:
        for oc in c[15]:
            t = (oc[1] or '').strip()
            if not t or '→' in t or nf(t) == nf(c[1]) or len(t) < 3: continue
            if not (' ' in t or len(t) >= len(c[1]) + 2): continue
            key = nf(t)
            if key in seen: continue
            seen.add(key); e = E[Q[oc[0]][1]]
            phr.append([t, short_exam(e) + ' ' + str(Q[oc[0]][2]) + '번', c[0]])
            break
        if len(phr) >= 10: break
    # examples with derivation
    exs = []
    for e in o.get('ex', []):
        if isinstance(e, dict):
            ch = derive(e['w'], e['p'])
            if ch is None: errs.append(('example derive fail', cid, e['w'], e['p']))
            exs.append({'w': e['w'], 'p': e['p'], 'n': e['note'], 'ch': ch or []})
        else:
            exs.append({'t': e[0], 'n': e[1]})
    for r in o.get('related', []):
        if r not in cidx: errs.append(('related missing', cid, r))
    for code in o.get('codes', []):
        if code not in D['tax']: errs.append(('code missing', cid, code))
    out.append({'id': cid, 'u': o['unit'], 't': o['title'], 's': o['short'], 'b': o.get('body', []), 'tb': o.get('tables', []),
                'st': o.get('steps', []), 'ex': exs, 'tr': o.get('traps', []), 'qz': o.get('quiz', []),
                'n': len(cards), 'top': [c[0] for c in cards[:40]], 'phr': phr,
                'cmp': [], 'rel': o.get('related', []), 'drill': bool(o.get('drill'))})

# ---- reference mapping ----
ref_con = collections.defaultdict(list)
rlab = collections.Counter(r[2] for r in R)
for cid, items in CMAP.items():
    labs = [(it[0] if isinstance(it, tuple) else it) for it in items] + REF_EXTRA.get(cid, [])
    for i, r in enumerate(R):
        if r[2] in labs and cidx[cid] not in ref_con[i]: ref_con[i].append(cidx[cid])
for cid, labs in REF_EXTRA.items():
    for l in labs:
        if l not in rlab: errs.append(('ref label missing', cid, l))
# reference pronunciation chains
ref_phon = {}
for i, r in enumerate(R):
    if r[2] != '표준 발음': continue
    m = re.search(r'\[([^\]]+)\]', r[3])
    if not m: continue
    for p in re.split(r'[/,]', m.group(1)):
        ch = derive(r[1], p)
        if ch is not None:
            ref_phon[i] = {'p': p.strip(), 'ch': ch}
            for rr, t, f in ch:
                if t or rr == '사이시옷 뒤 된소리':
                    x = cidx[RMAP[rr]]
                    if x not in ref_con[i]: ref_con[i].append(x)
            break
for o in out:
    x = cidx[o['id']]
    o['refs'] = [i for i, l in ref_con.items() if x in l][:200]
    o['nref'] = sum(1 for l in ref_con.values() if x in l)
print('refs mapped', len(ref_con), 'ref phon', len(ref_phon))

# ---- compare pairs ----
cmpt = {x['title']: i for i, x in enumerate(D['cmp'])}
for o, src in zip(out, CON):
    o['cmp'] = []
    for t in src.get('cmp', []):
        if t in cmpt: o['cmp'].append(cmpt[t])
        else: errs.append(('cmp missing', o['id'], t))
def pick(pred, n=12):
    a = [c for c in V if pred(c)]; a.sort(key=lambda c: -c[13]); return [c[0] for c in a[:n]]
def has_rule(k, rule): return k in PH and any(s[0] == rule for s in PH[k]['chain'])
def decomp(s):
    return [(((ord(ch) - 0xAC00) % 28) if 0xAC00 <= ord(ch) <= 0xD7A3 else -1) for ch in s]
CL_FRONT = set('ㄳㄵㄼㄽㄾㅄ'); CO = [''] + list('ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ')
CLD = {'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㅄ': 'ㅂㅅ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄿ': 'ㄹㅍ'}
def cluster_exception(k):
    if k not in PH: return None
    c = byid[k]; w = re.sub(r'[\-\s]', '', c[1]); ch = PH[k]['chain']
    prev = w
    for r, t, f in ch:
        if r == '자음군 단순화':
            a = decomp(prev); b = decomp(f)
            for i, (x, y) in enumerate(zip(a, b)):
                if x != y and x > 0 and CO[x] in CLD:
                    cl = CO[x]; kept = CO[y]
                    rule = CLD[cl][0] if cl in CL_FRONT else CLD[cl][1]
                    return kept != rule
        prev = f
    return None
rel_texts = {c[0]: c[3] for c in V}
CMP_RULES = {
    'nasal-liquid': (lambda c: has_rule(c[0], 'ㄹ의 비음화'), lambda c: has_rule(c[0], '유음화')),
    'palatal-yn': (lambda c: has_rule(c[0], '구개음화'), lambda c: (c[0] in PH and not PH[c[0]]['chain'] and 'palatal' in card_con.get(c[0], [])) or (c[1] in ('홑이불', '밭이랑'))),
    'cluster-exc': (lambda c: cluster_exception(c[0]) is False, lambda c: cluster_exception(c[0]) is True),
    'adnom-vs': (lambda c: c[2] in ('관형사', '수 관형사', '관형사의 쓰임', '관형사와 형용사의 구분'), lambda c: c[2] in ('형용사의 관형사형', '관형사형과 시제')),
    'eseo': (lambda c: False, lambda c: False),
    'sai-yn': (lambda c: c[2] == '사이시옷을 쓰는 두 음절 한자어' or has_rule(c[0], '사이시옷 뒤 된소리'), lambda c: c[0] in PH and not PH[c[0]]['chain'] and 'sai' in card_con.get(c[0], [])),
    'adn-clause': (lambda c: c[2] in ('관형절과 안은문장', '관형절과 문장 성분의 생략') and '동격' not in c[3] and '생략된 성분이 없' not in c[3] and not re.search(r'다는|ㄹ 가능성', c[1]),
                   lambda c: c[2] in ('관형절과 안은문장',) and ('동격' in c[3] or re.search(r'다는|가능성', c[1]))),
    'conj-types': (lambda c: c[2] == '연결 어미 · 나열', lambda c: c[2] in ('연결 어미 · 계기', '이유나 근거를 나타내는 연결 어미', '배경을 제시하는 연결 어미')),
    'aux-vs': (lambda c: c[2] == '본용언', lambda c: c[2] in ('보조 용언', '동작상과 보조 용언')),
    'an-mot': (lambda c: c[2] == '긴 부정' and '않' in c[1], lambda c: c[2] == '긴 부정' and '못' in c[1]),
    'honor-direct': (lambda c: c[2] == '높임 어휘 · 주체', lambda c: False),
}
cmp2 = []
for p in NEW_CMP:
    lf, rf = CMP_RULES[p['key']]
    q = dict(p); q['ls'] = pick(lf); q['rs'] = pick(rf)
    cmp2.append(q)
    print('cmp', p['key'], len(q['ls']), len(q['rs']), [byid[k][1] for k in q['ls'][:4]], [byid[k][1] for k in q['rs'][:4]])
# link new compare pairs to concepts
CMP_CONCEPT = {'nasal-liquid': ['nasal', 'liquid'], 'palatal-yn': ['palatal'], 'cluster-exc': ['cluster'], 'adnom-vs': ['adnom'],
               'eseo': ['particle'], 'sai-yn': ['sai'], 'adn-clause': ['embed'], 'conj-types': ['conj'], 'aux-vs': ['aux'],
               'an-mot': ['negation'], 'honor-direct': ['honor']}
base = len(D['cmp'])
for j, p in enumerate(NEW_CMP):
    for cid in CMP_CONCEPT[p['key']]:
        out[cidx[cid]]['cmp'].append(base + j)

phon = {k: {'p': v['pron'], 'ch': v['chain']} for k, v in PH.items()}
res = {'units': UNITS2, 'concepts': out, 'phon': phon, 'cardc': cardc, 'cmp2': cmp2, 'refc': {str(i): l for i, l in ref_con.items()},
       'refphon': {str(i): v for i, v in ref_phon.items()}}
from quizfin import finalize as quiz_finalize
quiz, qstat, qdem = quiz_finalize(D, cardc, [{'unit': o['u']} for o in out])
res['quiz'] = quiz
print('quiz MC', sum(qstat.values()), 'example-only', sum(1 for v in quiz.values() if not v[0]), 'demoted', dict(qdem))
json.dump(res, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
print('errors', errs)
print('concepts', len(out), 'json bytes', len(json.dumps(res, ensure_ascii=False, separators=(',', ':')).encode()))
for o in out: print(o['u'], o['id'], o['n'], o['nref'], len(o['phr']))
