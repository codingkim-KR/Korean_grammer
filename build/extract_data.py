"""완성된 페이지(index.html)에 들어 있는 기출 자료(id="db")를 꺼내 JSON 파일로 저장한다.
사용: python3 -I extract_data.py ../index.html D.json"""
import base64, json, re, sys, zlib
src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
m = re.search(r'<script id="db"[^>]*>(.*?)</script>', s, re.S)
raw = zlib.decompress(base64.b64decode(m.group(1).strip()), 47)
D = json.loads(raw.decode('utf-8'))
json.dump(D, open(out, 'w', encoding='utf-8'), ensure_ascii=False)
print('cards', len(D['cards']), 'questions', len(D['q']), 'exams', len(D['ex']))
