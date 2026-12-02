import json, re, sys, os, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from phon import derive, summary
D = json.load(open(sys.argv[1])); C = D['cards']
FL = {'표준 발음', '음절 끝소리 규칙', '비음화', '구개음화', '유음화', '자음군 단순화', '자음군 단순화와 된소리되기', 'ㄴ 첨가와 유음화',
      '된소리되기', 'ㄴ 첨가', 'ㄴ 첨가와 비음화', 'ㄴ 첨가와 받침의 변동'}
out = {}; fail = []; nopr = []; none = []
for c in C:
    if not c[12] or c[2] not in FL: continue
    m = re.search(r'\[([^\]]+)\]', c[3])
    if not m: nopr.append((c[1], c[3][:60])); continue
    prons = [p for p in re.split(r'[/,]', m.group(1)) if p.strip()]
    ch = None; used = None
    for p in prons:
        ch = derive(c[1], p)
        if ch is not None: used = p; break
    if ch is None: fail.append((c[1], m.group(1), c[3][:50])); continue
    if ch == []: none.append(c[1])
    out[c[0]] = {'pron': used.strip(), 'chain': ch}
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False)
print('ok', len(out), 'nochange', len(none), 'fail', len(fail), 'no pron', len(nopr))
print('FAIL', fail[:60]); print('NOPR', nopr[:20])
