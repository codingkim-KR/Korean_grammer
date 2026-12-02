import re, sys, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src, data_json, out = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(src, encoding='utf-8').read()
scripts = [(m.group(0), m.end(), s.find('</script>', m.end())) for m in re.finditer(r'<script[^>]*>', s)]
db = [x for x in scripts if 'id="db"' in x[0]][0]
inline = [x for x in scripts if 'id=' not in x[0]]
tagged = [x for x in scripts if 'id="pako"' in x[0]]
pako = tagged[0] if tagged else ([x for x in inline if 'Puzrin' in s[x[1]:x[1] + 3000]] or [x for x in inline if 'pako' in s[x[1]:x[1] + 3000].lower()])[0]
db_tag = s[db[1] - len(db[0]):db[2] + 9]
pako_js = s[pako[1]:pako[2]]
css = open(os.path.join(HERE, 'app.css'), encoding='utf-8').read()
js = open(os.path.join(HERE, 'app.js'), encoding='utf-8').read()
font = base64.b64encode(open(os.path.join(HERE, 'yet.woff2'), 'rb').read()).decode()
data = open(data_json, encoding='utf-8').read().replace('</', '<\\/')
ff = '@font-face{font-family:Yet;src:url(data:font/woff2;base64,' + font + ') format("woff2");unicode-range:U+1100-11FF,U+A960-A97F,U+D7B0-D7FF,U+3165-318E,U+302E-302F;font-display:swap}'
html = ('<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        '<title>기출 문법 아카이브</title><style>' + ff + css + '</style></head><body>'
        '<a class="skip" href="#main">본문으로</a>'
        '<header><div class="mast"><div><p class="eyebrow">수능 · 평가원 · 전국연합학력평가</p><h1>기출 문법 아카이브</h1><p id="lead">학습 자료를 여는 중이다.</p></div><button id="theme" aria-label="화면 테마 변경">화면 테마</button></div></header>'
        '<div class="navwrap"><nav id="tabs" aria-label="화면 선택"><button data-tab="concept">개념</button><button data-tab="browse">찾아보기</button><button data-tab="study">암기</button><button data-tab="compare">비교</button><button data-tab="affix">접사</button><button data-tab="refs">참고 문법</button><button data-tab="notes">오답 노트</button></nav></div>'
        '<main id="main" tabindex="-1"><div id="view" aria-live="off"><p>자료를 불러오는 중이다.</p></div></main>'
        '<p role="status" aria-live="polite" id="notice"></p>'
        '<footer><span>기출 문법 아카이브 · 자료 기준 2026. 12. 1.</span><button id="infoBtn" class="link">자료 정보</button></footer>'
        '<dialog id="detailDialog" aria-label="카드 상세"></dialog>'
        '<noscript>이 페이지는 JavaScript가 켜진 브라우저에서 열어야 한다.</noscript>'
        '<script id="appdata" type="application/json">' + data + '</script>' + db_tag +
        '<script id="pako">' + pako_js + '</script><script>' + js + '</script></body></html>')
open(out, 'w', encoding='utf-8').write(html)
print('bytes', len(html.encode()))
