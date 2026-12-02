"""카드마다 '기출 예문에서 무엇인가'를 묻는 판별 축과 정답을 정한다."""
import json, re, sys, collections, unicodedata

AXES = {
    'word': {'q': '‘{h}’의 짜임은?', 'o': ['통사적 합성어', '비통사적 합성어', '접두 파생어', '접미 파생어', '단일어'],
             'pair': {'통사적 합성어': '비통사적 합성어', '비통사적 합성어': '통사적 합성어', '접두 파생어': '접미 파생어', '접미 파생어': '접두 파생어', '단일어': '접미 파생어'}},
    'conj': {'q': '‘{h}’는 어떻게 활용할까?', 'o': ['규칙 활용', 'ㅅ 불규칙 활용', 'ㄷ 불규칙 활용', 'ㅂ 불규칙 활용', '르 불규칙 활용', 'ㅎ 불규칙 활용', '러 불규칙 활용', '여 불규칙 활용', '우 불규칙 활용']},
    'short': {'q': '‘{h}’의 ‘-아/-어’ 활용형을 줄여 쓸 수 있을까?', 'o': ['줄여 쓸 수 있다', '줄여 쓸 수 없다']},
    'voice': {'q': '‘{h}’에 나타난 문법 요소는?', 'o': ['파생적 피동 (피동사)', '파생적 사동 (사동사)', '통사적 피동 (-어지다)', '통사적 사동 (-게 하다)', '이중 피동'],
              'pair': {'파생적 피동 (피동사)': '파생적 사동 (사동사)', '파생적 사동 (사동사)': '파생적 피동 (피동사)', '통사적 피동 (-어지다)': '이중 피동', '이중 피동': '통사적 피동 (-어지다)', '통사적 사동 (-게 하다)': '파생적 사동 (사동사)'}},
    'nominal': {'q': '‘{h}’에 쓰인 ‘-(으)ㅁ, -기, -이’의 정체는?', 'qa': '이 문항에서 ‘{h}’의 정체는?', 'o': ['명사 파생 접미사', '명사형 전성 어미', '부사 파생 접미사']},
    'pos': {'q': '이 예문에서 ‘{h}’의 품사는?', 'o': ['명사', '대명사', '수사', '관형사', '부사', '감탄사', '동사', '형용사'],
            'near': {'관형사': ['형용사', '동사', '대명사', '수사'], '형용사': ['관형사', '동사', '부사'], '수사': ['관형사', '명사', '대명사'],
                     '대명사': ['관형사', '명사', '수사'], '부사': ['형용사', '관형사', '감탄사'], '감탄사': ['부사', '명사', '대명사']}},
    'case': {'q': '‘{h}’에 쓰인 조사의 종류는?', 'o': ['주격 조사', '목적격 조사', '부사격 조사', '관형격 조사', '보조사', '접속 조사'],
             'pair': {'부사격 조사': '접속 조사', '접속 조사': '부사격 조사', '보조사': '주격 조사', '주격 조사': '보조사'}},
    'honor': {'q': '‘{h}’로 높이는 대상은?', 'o': ['주체 (문장의 주어)', '객체 (목적어·부사어)', '상대 (듣는 사람)']},
    'depn': {'q': '‘{h}’에서 판단할 말의 정체와 띄어쓰기는?', 'o': ['의존 명사라서 띄어 쓴다', '조사라서 붙여 쓴다', '어미라서 붙여 쓴다']},
    'aux': {'q': '이 예문의 ‘{h}’는 본용언일까, 보조 용언일까?', 'o': ['본용언', '보조 용언']},
    'neg': {'q': '‘{h}’는 어떤 부정 표현일까?', 'o': ['긴 부정 · ‘안’ 부정', '긴 부정 · ‘못’ 부정', '짧은 부정 · ‘안’ 부정', '짧은 부정 · ‘못’ 부정', '부정 명령 (-지 말다)'],
            'pair': {'긴 부정 · ‘안’ 부정': '긴 부정 · ‘못’ 부정', '긴 부정 · ‘못’ 부정': '긴 부정 · ‘안’ 부정'}},
    'pref': {'q': '‘{h}’에 쓰인 선어말 어미가 나타내는 것은?', 'qa': '선어말 어미 ‘{h}’가 나타내는 것은?', 'o': ['주체 높임', '과거 시제', '현재 시제', '추측·미래', '과거 회상']},
    'mkpref': {'q': '중세 국어의 선어말 어미 ‘{h}’가 나타내는 것은?', 'o': ['객체 높임', '주체 높임', '상대 높임', '과거 회상', '현재 시제'],
               'pair': {'객체 높임': '주체 높임', '주체 높임': '객체 높임'}},
    'syll': {'q': '‘{h}’의 음절 유형은?', 'o': ['모음', '반모음+모음', '모음+자음', '반모음+모음+자음', '자음+모음', '자음+반모음+모음', '자음+모음+자음', '자음+반모음+모음+자음']},
    'cons': {'q': '‘{h}’의 조음 위치와 조음 방법은?', 'o': []},
    'rootstem': {'q': '이 문항에서 ‘{h}’의 문법적 지위는?', 'o': ['어근', '어간', '접사', '어미'], 'pair': {'어근': '어간', '어간': '어근', '접사': '어미'}},
    'sai': {'q': '사이시옷 규정에 맞게 적은 것은?', 'o': []},
    'onoma': {'q': '‘{h}’는 무엇을 흉내 낸 말일까?', 'o': ['소리 (의성어)', '모양 (의태어)']},
    'disc': {'q': '‘{h}’는 어떤 담화 표현일까?', 'o': ['지시 표현', '대용 표현', '접속 표현']},
    'rootmean': {'q': '합성어 ‘{h}’에서 어근은 어떤 뜻으로 쓰였을까?', 'o': ['중심적 의미 그대로', '주변적 (확장된) 의미']},
    'poly': {'q': '‘{h}’에 쓰인 말과 같은 꼴의 다른 쓰임은 어떤 관계일까?', 'o': ['다의어 (뜻이 서로 이어짐)', '동음이의어 (별개의 단어)']},
    'adcl': {'q': '‘{h}’의 관형절에서 생략된 성분은?', 'o': ['주어', '목적어', '부사어', '생략된 성분 없음 (동격 관형절)']},
    'mkcase': {'q': '중세 국어 ‘{h}’에서 조사의 기능은?', 'o': ['주격 조사', '목적격 조사', '관형격 조사', '부사격 조사', '호격 조사', '보조사'],
               'pair': {'관형격 조사': '부사격 조사', '부사격 조사': '관형격 조사'}},
    'mkq': {'q': '‘{h}’는 어떤 의문문에 쓰일까?', 'o': ['판정 의문문 (예/아니요)', '설명 의문문 (의문사)']},
    'hist': {'q': '‘{h}’에서 일어난 변화는?', 'o': ['구개음화', '원순 모음화', '단모음화', '끝음절 모음 변화', '표기법 변화 (끊어 적기)', 'ㅢ → ㅣ 변화']},
    'ptype': {'q': '‘{h}’는 어떤 음운 변동 유형일까?', 'o': ['교체', '탈락', '첨가', '축약']},
    'morphtype': {'q': '이 문항에서 ‘{h}’는 어떤 형태소일까?', 'o': ['자립·실질 형태소', '의존·실질 형태소', '의존·형식 형태소']},
    'valency': {'q': '이 예문에서 ‘{h}’는 몇 자리 서술어일까?', 'o': ['한 자리', '두 자리', '세 자리']},
    'tense': {'q': '관형사형 ‘{h}’가 나타내는 시제는?', 'o': ['과거', '현재', '미래']},
    'conn': {'q': '‘{h}’로 이어진 문장은?', 'o': ['대등하게 이어진 문장', '종속적으로 이어진 문장']},
    'ending': {'q': '‘{h}’에 쓰인 ‘{e}’는 어떤 어미일까?', 'qa': '‘{h}’는 어떤 어미일까?', 'o': ['선어말 어미', '종결 어미', '연결 어미', '관형사형 전성 어미', '명사형 전성 어미'],
               'pair': {'관형사형 전성 어미': '명사형 전성 어미', '연결 어미': '종결 어미', '종결 어미': '연결 어미'}},
}

WORD = {'통사적 합성어': '통사적 합성어', '합성어': '통사적 합성어', '합성어 안의 파생어': '통사적 합성어', '파생 후 합성': '통사적 합성어',
        '합성 후 합성': '통사적 합성어', '비통사적 합성어': '비통사적 합성어', '접두 파생어': '접두 파생어', '접미 파생어': '접미 파생어',
        '파생어': '접미 파생어', '거듭 파생한 단어': '접미 파생어', '파생어 안의 합성 구조': '접미 파생어', '접두사와 접미사가 결합한 단어': '접미 파생어',
        '합성 후 파생': '접미 파생어', '부사 파생어': '접미 파생어', '단일어': '단일어'}
IRR = {'ㅅ 불규칙 활용', 'ㄷ 불규칙 활용', 'ㅂ 불규칙 활용', '르 불규칙 활용', 'ㅎ 불규칙 활용', '러 불규칙 활용', '여 불규칙 활용', '우 불규칙 활용'}
OLD = re.compile(r'[ᄀ-ᇿꥠ-꥿ힰ-퟿ㆍㅿㆁㆆㅸ]')
PLACE = {'양순음': '입술소리', '치조음': '잇몸소리', '경구개음': '센입천장소리', '연구개음': '여린입천장소리', '후음': '목청소리', '성문음': '목청소리'}
MANNER = ['파열음', '파찰음', '마찰음', '비음', '유음']
VALID_CONS = {('입술소리', '파열음'), ('입술소리', '비음'), ('잇몸소리', '파열음'), ('잇몸소리', '마찰음'), ('잇몸소리', '비음'), ('잇몸소리', '유음'),
              ('센입천장소리', '파찰음'), ('여린입천장소리', '파열음'), ('여린입천장소리', '비음'), ('목청소리', '마찰음')}
ON = list('ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'); VO = list('ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ')
CO = [''] + list('ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ')
DIPH = set('ㅑㅒㅕㅖㅘㅙㅛㅝㅞㅠ')

def dec(ch):
    o = ord(ch) - 0xAC00
    return (ON[o // 588], VO[(o % 588) // 28], CO[o % 28]) if 0 <= o < 11172 else None
def comp(on, vo, co):
    return chr(0xAC00 + ON.index(on) * 588 + VO.index(vo) * 28 + CO.index(co))

def syll_type(h):
    h = h.strip()
    if len(h) != 1: return None
    d = dec(h)
    if not d or d[1] == 'ㅢ': return None
    on, vo, co = d
    parts = ([] if on == 'ㅇ' else ['자음']) + (['반모음', '모음'] if vo in DIPH else ['모음']) + (['자음'] if co else [])
    return '+'.join(parts)

def sai_pair(h):
    """(바른 표기, 틀린 표기)"""
    if len(h) < 2: return None
    a = dec(h[0])
    if not a: return None
    if a[2] == 'ㅅ':
        wrong = comp(a[0], a[1], '') + h[1:]
    elif a[2] == '':
        wrong = comp(a[0], a[1], 'ㅅ') + h[1:]
    else:
        return None
    return [h, wrong]

def stem_final(h):
    h = h.rstrip('다')
    if not h: return ''
    d = dec(h[-1])
    if not d: return ''
    if h.endswith('르'): return '르'
    return d[2]

def assign(c, Q, E, topic):
    lab, h, x, morph = c[2], c[1], c[3], c[4]
    old = bool(OLD.search(h)) or any(code.startswith('H') for code in c[8])
    # 음운 유형 (XaY)
    if lab in ('교체', '탈락', '첨가', '축약'): return ('ptype', lab)
    if lab in WORD: return ('word', WORD[lab])
    if lab in IRR: return ('conj', lab)
    if lab == '규칙 활용': return ('conj', '규칙 활용')
    if lab == '규칙 활용과 줄일 수 없는 형태': return ('short', '줄여 쓸 수 없다')
    if lab == '규칙 활용과 준말': return ('short', '줄여 쓸 수 있다')
    V = {'피동 파생 동사': '파생적 피동 (피동사)', '사동 파생 동사': '파생적 사동 (사동사)', '통사적 피동': '통사적 피동 (-어지다)',
         '통사적 사동': '통사적 사동 (-게 하다)', '이중 피동': '이중 피동'}
    if lab in V: return ('voice', V[lab])
    N = {'명사 파생 접미사': '명사 파생 접미사', '명사형 전성 어미': '명사형 전성 어미', '명사형 어미': '명사형 전성 어미',
         '부사 파생 접미사': '부사 파생 접미사', '도구를 나타내는 명사 파생 접미사': '명사 파생 접미사',
         '행위를 나타내는 명사 파생 접미사': '명사 파생 접미사', '명사 파생 접미사의 여러 뜻': '명사 파생 접미사'}
    if lab in N and not old: return ('nominal', N[lab])
    # 높임
    if lab in ('높임 어휘 · 주체',): return ('honor', '주체 (문장의 주어)')
    if lab in ('객체 높임 어휘', '높임 부사격 조사'): return ('honor', '객체 (목적어·부사어)')
    if lab in ('주격 조사', '격 조사', '부사격 조사') and not old:
        if '께서' in h: return ('honor', '주체 (문장의 주어)')
        if '께' in h: return ('honor', '객체 (목적어·부사어)')
        if lab == '부사격 조사' or re.search(r'비교|부사격', x): return ('case', '부사격 조사')
        if lab == '주격 조사': return ('case', '주격 조사')
        return None
    if lab in ('보조사', '덧붙임의 보조사') and not old: return ('case', '보조사')
    if lab == '접속 조사': return ('case', '접속 조사')
    # 띄어쓰기
    if lab in ('의존 명사', '의존 명사의 띄어쓰기'): return ('depn', '의존 명사라서 띄어 쓴다')
    if lab in ('보조사의 띄어쓰기', '조사의 띄어쓰기', '조사'): return ('depn', '조사라서 붙여 쓴다')
    if lab == '연결 어미' and 'F10' in c[8]: return ('depn', '어미라서 붙여 쓴다')
    if lab in ('보조 용언', '동작상과 보조 용언'): return ('aux', '보조 용언')
    if lab == '본용언': return ('aux', '본용언')
    if lab == '긴 부정':
        if '못' in h: return ('neg', '긴 부정 · ‘못’ 부정')
        if re.search(r'않|아니', h): return ('neg', '긴 부정 · ‘안’ 부정')
        return None
    if lab in ('금지', '금지 표현'): return ('neg', '부정 명령 (-지 말다)')
    if lab in ('선어말 어미', '현재 시제 선어말 어미', '명사형 어미에 앞선 선어말 어미') and not old:
        if lab == '현재 시제 선어말 어미': return ('pref', '현재 시제')
        if re.search(r'시', h): return ('pref', '주체 높임')
        if '더' in h: return ('pref', '과거 회상')
        if '겠' in h: return ('pref', '추측·미래')
        if re.search(r'았|었', h): return ('pref', '과거 시제')
        return None
    if lab in ('중세 선어말 어미', '객체 높임 선어말 어미'):
        if re.search(r'ᅀᆞᆸ|ᄉᆞᆸ|ᄌᆞᆸ|ᅀᆞᇦ|ᄉᆞᇦ|ᄌᆞᇦ', h): return ('mkpref', '객체 높임')
        if re.search(r'시|샤', h): return ('mkpref', '주체 높임')
        if '더' in h: return ('mkpref', '과거 회상')
        if 'ᄂᆞ' in h: return ('mkpref', '현재 시제')
        return None
    if lab == '표기된 음절의 자모 구성':
        t = syll_type(h)
        return ('syll', t) if t else None
    if lab == '자음의 조음 위치와 방법':
        p = next((v for k, v in PLACE.items() if k in x), None); m = next((k for k in MANNER if k in x), None)
        return ('cons', p + ' · ' + m) if p and m else None
    if lab in ('어근', '파생 명사의 어근'): return ('rootstem', '어근')
    if lab in ('어간', '중세 어간', '중세 파생어의 어간', '명사형의 동사 어간'): return ('rootstem', '어간')
    if lab in ('접미사', '거듭 파생의 첫 접사'): return ('rootstem', '접사')
    if lab in ('사이시옷의 표기', '사이시옷을 쓰는 두 음절 한자어'):
        pr = sai_pair(h)
        return ('sai', h, pr) if pr else None
    if lab == '소리·모양을 나타내는 부사':
        s, m = '소리' in x, '모양' in x
        if s and not m: return ('onoma', '소리 (의성어)')
        if m and not s: return ('onoma', '모양 (의태어)')
        return None
    D_ = {'지시 표현': '지시 표현', '대용 표현': '대용 표현', '접속 표현': '접속 표현', '접속 부사': '접속 표현'}
    if lab in D_: return ('disc', D_[lab])
    if lab == '합성어 속 어근의 주변적 의미': return ('rootmean', '주변적 (확장된) 의미')
    if lab == '합성어 속 어근의 중심적 의미': return ('rootmean', '중심적 의미 그대로')
    if lab == '다의어': return ('poly', '다의어 (뜻이 서로 이어짐)')
    if lab == '동음이의어': return ('poly', '동음이의어 (별개의 단어)')
    if lab in ('관형절과 안은문장', '관형절과 문장 성분의 생략'):
        if re.search(r'생략된 필수 성분이 없|모두 갖춥|생략된 성분이 없', x): return ('adcl', '생략된 성분 없음 (동격 관형절)')
        for k in ('목적어', '부사어', '주어'):
            if re.search(k + r'[^,.]*생략|생략[^,.]*' + k, x) or (k in x and '생략' in x and k != '주어'):
                return ('adcl', k)
        if '주어' in x and '생략' in x: return ('adcl', '주어')
        return None
    if lab in ('관형사', '관형사의 쓰임', '수 관형사'): return ('pos', '관형사')
    if lab == '수사': return ('pos', '수사')
    if lab in ('대명사의 쓰임', '대명사') and not old: return ('pos', '대명사')
    if lab == '부사의 쓰임': return ('pos', '부사')
    if lab == '감탄사의 쓰임': return ('pos', '감탄사')
    if lab == '형용사의 관형사형': return ('pos', '형용사')
    if lab == '관형사와 형용사의 구분' and c[5] in AXES['pos']['o']: return ('pos', c[5])
    MK = {'중세 주격 조사': '주격 조사', '중세 목적격 조사': '목적격 조사', '목적격 조사': '목적격 조사', '옛 표기와 목적격 조사': '목적격 조사',
          '중세 관형격 조사': '관형격 조사', '관형격 조사 및 이어적기': '관형격 조사', '높임 대상 뒤 관형격 조사': '관형격 조사',
          '중세 부사격 조사': '부사격 조사', '부사격 조사와 이어적기': '부사격 조사', '높임의 부사격 조사': '부사격 조사',
          '객체를 높이는 조사': '부사격 조사', '중세 호격 조사': '호격 조사', '중세 보조사': '보조사'}
    if lab in MK: return ('mkcase', MK[lab])
    if lab == '부사격 조사' and old: return ('mkcase', '부사격 조사')
    if lab == '판정 의문문': return ('mkq', '판정 의문문 (예/아니요)')
    if lab == '설명 의문문': return ('mkq', '설명 의문문 (의문사)')
    H = {'원순모음화': '원순 모음화', '단모음화': '단모음화', '끝음절 모음 변화': '끝음절 모음 변화', '표기법의 변화': '표기법 변화 (끊어 적기)',
         '모음의 변화': 'ㅢ → ㅣ 변화'}
    if lab in H: return ('hist', H[lab])
    if lab == '구개음화' and '→' in h: return ('hist', '구개음화')
    if lab == '형태소의 자립성과 실질성':
        if '자립·실질' in x: return ('morphtype', '자립·실질 형태소')
        if '의존·실질' in x or ('실질' in x and '혼자 쓰이지 못' in x): return ('morphtype', '의존·실질 형태소')
        if '형식' in x: return ('morphtype', '의존·형식 형태소')
        return None
    if lab == '다의어와 서술어 자릿수':
        if x.count('뜻에서는') > 1: return None
        n = sum(1 for k in ('주어', '목적어', '부사어') if k in x)
        return ('valency', ['', '한 자리', '두 자리', '세 자리'][n]) if 1 <= n <= 3 else None
    if lab == '관형사형과 시제':
        if '현재' in x: return ('tense', '현재')
        if re.search(r'이미|앞서|과거', x): return ('tense', '과거')
        return None
    if lab == '연결 어미 · 나열': return ('conn', '대등하게 이어진 문장')
    if lab in ('연결 어미 · 계기', '연결 어미 · 지속', '이유나 근거를 나타내는 연결 어미', '배경을 제시하는 연결 어미'): return ('conn', '종속적으로 이어진 문장')
    if lab == '관형사형 어미':
        m = re.search(r'(-[^\s\[\]+]+)\s*\[관형사형 어미\]', morph or '')
        if m: return ('ending', '관형사형 전성 어미', None, m.group(1))
        return None
    if lab in ('종결 어미', '근거를 덧붙이는 종결 어미'): return ('ending', '종결 어미')
    if lab == '연결 어미': return ('ending', '연결 어미')
    return None

def cons_options(ans, rnd_key):
    p, m = ans.split(' · ')
    cands = []
    for (pp, mm) in sorted(VALID_CONS):
        s = pp + ' · ' + mm
        if s == ans: continue
        score = (pp == p) + (mm == m)
        cands.append((-score, (hash_(rnd_key + s)), s))
    cands.sort()
    return [ans] + [s for _, _, s in cands[:3]]

def hash_(s):
    h = 2166136261
    for ch in s:
        h ^= ord(ch); h = (h * 16777619) & 0xFFFFFFFF
    return h

def build(D, cardc, CON):
    C = D['cards']; Q = D['q']; E = D['ex']
    vocab = {i for i, o in enumerate(CON) if o['unit'] == 'V'}
    out = {}; stat = collections.Counter(); none = collections.Counter()
    def topic(c): return ' '.join(Q[o[0]][4] for o in c[15])
    for c in C:
        if not c[12]: continue
        cc = cardc.get(c[0], [])
        if cc and all(i in vocab for i in cc): continue
        r = assign(c, Q, E, topic)
        if not r: none[c[2]] += 1; continue
        ax, ans = r[0], r[1]
        opts = r[2] if len(r) > 2 and r[2] else None
        e = r[3] if len(r) > 3 else None
        if ax == 'cons': opts = cons_options(ans, c[0])
        if ax not in ('sai', 'cons'):
            assert ans in AXES[ax]['o'], (ax, ans)
        out[c[0]] = [ax, ans, opts, e]
        stat[ax] += 1
    return out, stat, none

if __name__ == '__main__':
    D = json.load(open(sys.argv[1])); A = json.load(open(sys.argv[2]))
    cardc = {k: v for k, v in A['cardc'].items()}
    CON = [{'unit': o['u']} for o in A['concepts']]
    out, stat, none = build(D, cardc, CON)
    print('assigned', len(out), dict(stat))
    print('no axis (grammar, non-phon)', sum(none.values()), none.most_common(40))

