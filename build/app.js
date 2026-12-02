(()=>{'use strict';
/* ---------- 기본 도구 ---------- */
const $=id=>document.getElementById(id);
const NFDRE=/[가-힣](?=[ᅠ-ᇿힰ-퟿])/g;
const esc=v=>String(v??'').replace(NFDRE,c=>c.normalize('NFD')).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const num=v=>Number(v).toLocaleString('ko-KR');
const safe=u=>/^https?:\/\//i.test(u||'')?esc(u):'';
const link=(u,t)=>safe(u)?'<a target="_blank" rel="noopener noreferrer" href="'+safe(u)+'">'+esc(t)+'</a>':'';
const nf=s=>String(s||'').normalize('NFC').toLowerCase().replace(/[‐‑‒–—−－­]/g,'-').replace(/\s+/g,'');
const DAY=86400000,LADDER=[1,3,7,14,30,60];
const v=$('view');
let D,X;
try{D=JSON.parse(pako.inflate(Uint8Array.from(atob($('db').textContent.trim()),c=>c.charCodeAt(0)),{to:'string'}));X=JSON.parse($('appdata').textContent)}
catch(e){v.textContent='자료를 읽지 못했다. 페이지를 새로고침해 보자.';return}
const C=D.cards,Q=D.q,E=D.ex,R=D.reference||[],RO=D.reference_occurrences||[],RL=D.reference_links||{};
const ids=new Map(C.map((c,i)=>[c[0],i]));
const CON=X.concepts,conIdx=new Map(CON.map((o,i)=>[o.id,i])),UNITS=X.units,unitName=Object.fromEntries(UNITS.map(u=>[u[0],u[1]]));
const CMP=[...D.cmp.map(x=>({...x,old:true})),...X.cmp2];
const consOf=c=>X.cardc[c[0]]||[];
const unitsOf=c=>[...new Set(consOf(c).map(i=>CON[i].u))];
const isVocab=c=>{const u=unitsOf(c);return u.length>0&&u.every(x=>x==='V')};
const V=C.filter(c=>c[12]),G=V.filter(c=>!isVocab(c)),VOC=V.filter(isVocab);
const OX=[];CON.forEach((o,ci)=>{o.qz.forEach((q,i)=>OX.push({k:'ox:'+o.id+':q'+i,ci,s:q[0],a:!!q[1],w:q[2],t:'ox'}));o.tr.forEach((t,i)=>OX.push({k:'ox:'+o.id+':t'+i,ci,s:t[0],a:false,w:t[1],t:'fix'}))});
const OXK=new Map(OX.map((x,i)=>[x.k,i])),validKey=k=>ids.has(k)||OXK.has(k);
const latestCache=new Map();
function latestExam(c){if(latestCache.has(c[0]))return latestCache.get(c[0]);let b=null;for(const o of c[15]){const e=E[Q[o[0]][1]];if(!b||String(e[8])>String(b[8]))b=e}latestCache.set(c[0],b);return b}
const ldate=c=>{const e=latestExam(c);return e?String(e[8]):''};
const byFreq=(a,b)=>b[13]-a[13]||ldate(b).localeCompare(ldate(a))||a[1].localeCompare(b[1],'ko');
const conCards=CON.map(()=>[]);V.forEach(c=>consOf(c).forEach(i=>conCards[i].push(c)));conCards.forEach(a=>a.sort(byFreq));
const term=C.map(c=>nf([c[1],c[2],c[12]?c[3]:'',c[4],c[5],...c[7],...c[16],...consOf(c).map(i=>CON[i].t)].join(' ')));
const refText=R.map(r=>nf([r[1],r[2],r[3],r[4],r[5]].join(' ')));
const counts=c=>c[13]===c[14]?num(c[13]):num(c[13])+'–'+num(c[14]);
function shortExam(e){return String(e[1]).replace(/대학수학능력시험 (\d+)월 모의평가/,'$1월 모평').replace('대학수학능력시험','수능').replace('전국연합학력평가','학평')}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function seeded(seed){let x=seed||1;return()=>{x^=x<<13;x>>>=0;x^=x>>17;x^=x<<5;x>>>=0;return x/4294967296}}
function shuffle(a,rnd=Math.random){for(let j=a.length-1;j>0;j--){const k=Math.floor(rnd()*(j+1));[a[j],a[k]]=[a[k],a[j]]}return a}
function notice(s){$('notice').textContent=s;clearTimeout(notice.t);notice.t=setTimeout(()=>{$('notice').textContent=''},4000)}

/* ---------- 저장 ---------- */
const KEY={srs:'ko-csat-grammar.srs.v1',memo:'ko-csat-grammar.memo.v1',flag:'ko-csat-grammar.flag.v1',con:'ko-csat-grammar.concept.v1',theme:'ko-csat-grammar.theme.v3'};
let storageOK=true;
function load(k,def){try{const x=localStorage.getItem(k);if(!x)return def;const o=JSON.parse(x);return o&&typeof o==='object'&&!Array.isArray(o)?o:def}catch(_){storageOK=false;return def}}
function save(k,val){try{localStorage.setItem(k,JSON.stringify(val));return true}catch(_){if(storageOK)notice('이 브라우저에서는 학습 기록을 저장할 수 없다. 오답 노트의 ‘기록 복사’로 따로 보관하자.');storageOK=false;return false}}
const okRec=r=>r&&typeof r==='object'&&(r.s==='k'||r.s==='c')&&Number.isFinite(r.due)&&Number.isFinite(r.lv)&&Number.isFinite(r.at);
let SRS=Object.create(null),MEMO=Object.create(null),FLAG=Object.create(null),CDONE=Object.create(null);
for(const [k,r] of Object.entries(load(KEY.srs,{})))if(validKey(k)&&okRec(r))SRS[k]={s:r.s,lv:Math.max(0,Math.min(5,r.lv|0)),due:r.due,at:r.at,n:r.n|0};
for(const [k,t] of Object.entries(load(KEY.memo,{})))if(ids.has(k)&&typeof t==='string'&&t.trim())MEMO[k]=t.slice(0,2000);
for(const [k,f] of Object.entries(load(KEY.flag,{})))if(ids.has(k)&&f&&typeof f==='object')FLAG[k]={at:Number(f.at)||Date.now(),why:String(f.why||'').slice(0,300)};
{const x=load(KEY.con,{});if(x.done&&typeof x.done==='object')for(const [k,t] of Object.entries(x.done))if(conIdx.has(k)&&Number.isFinite(t))CDONE[k]=t}
const stK=k=>{const r=SRS[k];return !r?'new':r.s==='c'?'confused':'known'},dueK=k=>{const r=SRS[k];return !!r&&r.due<=Date.now()};
const status=c=>stK(c[0]),isDue=c=>dueK(c[0]);
function rateFrom(id,snap,ok){const now=Date.now();let lv,s;if(ok){lv=snap?Math.min(5,snap.lv+1):2;s='k'}else{lv=0;s='c'}SRS[id]={s,lv,due:now+LADDER[lv]*DAY,at:now,n:(snap?snap.n:0)+1};save(KEY.srs,SRS);lead()}
function stBadges(c){const s=status(c),b=[];if(s==='confused')b.push('<span class="st st-c">헷갈려요</span>');else if(s==='known')b.push('<span class="st st-k">알아요</span>');if(isDue(c))b.push('<span class="st st-d">복습</span>');if(MEMO[c[0]])b.push('<span class="st st-m">메모</span>');if(FLAG[c[0]])b.push('<span class="st st-f">이상해요</span>');return b.join('')}

/* ---------- 머리말 ---------- */
function lead(){const known=V.filter(c=>status(c)==='known').length+OX.filter(x=>stK(x.k)==='known').length,due=V.filter(isDue).length+OX.filter(x=>dueK(x.k)).length;
  $('lead').innerHTML='개념 '+num(Object.keys(CDONE).length)+'/'+num(CON.length)+' 확인 · 알아요 '+num(known)+' · 오늘 복습 '+num(due)+(due?' <button class="link" data-gostudy="due">복습하기</button>':'')}
function setTheme(mode){const actual=mode==='auto'?(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):mode;document.documentElement.dataset.theme=actual;$('theme').textContent=({auto:'기기 테마',dark:'어두운 화면',light:'밝은 화면'})[mode]}
let tmode='auto';try{const s=localStorage.getItem(KEY.theme);if(['auto','light','dark'].includes(s))tmode=s}catch(_){}
setTheme(tmode);if(window.matchMedia)matchMedia('(prefers-color-scheme:dark)').addEventListener?.('change',()=>{if(tmode==='auto')setTheme('auto')});
$('theme').onclick=()=>{tmode=({auto:'dark',dark:'light',light:'auto'})[tmode];setTheme(tmode);try{localStorage.setItem(KEY.theme,tmode)}catch(_){}};
function navh(){const n=document.querySelector('.navwrap');if(n)document.documentElement.style.setProperty('--navh',n.offsetHeight+'px')}
window.addEventListener('resize',navh);

/* ---------- 시험 범위 ---------- */
const maxSY=Math.max(...E.map(e=>Number(e[3])||0));
const PRESETS=[['','전체 시험'],['recent5','최근 5년 수능·평가원'],['csat','수능'],['kice','평가원 모의평가'],['hs3','고3 학력평가'],['hs2','고2 학력평가'],['hs1','고1 학력평가']];
function examOk(e,p){if(!p)return true;const s=e[5];if(p==='recent5')return (s==='수능'||s.startsWith('평가원'))&&Number(e[3])>=maxSY-4;if(p==='csat')return s==='수능';if(p==='kice')return s.startsWith('평가원');if(p==='hs3')return s==='고3 학평';if(p==='hs2')return s==='고2 학평';if(p==='hs1')return s==='고1 학평';return true}
const cardExamOk=(c,p)=>!p||c[15].some(o=>examOk(E[Q[o[0]][1]],p));
const STATES=[['','모든 카드'],['new','새 카드'],['confused','헷갈려요'],['known','알아요'],['due','오늘 복습'],['memo','메모한 카드'],['flag','이상해요 표시']];
function stateOk(c,s){if(!s)return true;if(s==='due')return isDue(c);if(s==='memo')return !!MEMO[c[0]];if(s==='flag')return !!FLAG[c[0]];return status(c)===s}
const opt=(arr,sel)=>arr.map(([k,t])=>'<option value="'+esc(k)+'"'+(String(k)===String(sel)?' selected':'')+'>'+esc(t)+'</option>').join('');
function unitChips(sel,attr){return '<div class="chips" role="group" aria-label="단원">'+[['','전체 문법'],...UNITS.map(u=>[u[0],u[1]])].map(([k,t])=>'<button data-'+attr+'="'+k+'" aria-pressed="'+(sel===k)+'">'+esc(t)+'</button>').join('')+'</div>'}
function conOptions(unit,sel){const list=CON.map((o,i)=>[i,o]).filter(([i,o])=>(unit?o.u===unit:o.u!=='V')&&conCards[i].length);return '<option value="-1">전체 개념</option>'+list.map(([i,o])=>'<option value="'+i+'"'+(i===sel?' selected':'')+'>'+esc(o.t)+' ('+num(conCards[i].length)+')</option>').join('')}

/* ---------- 변동 과정 ---------- */
const TYPECLS={'교체':'t-rep','탈락':'t-del','첨가':'t-add','축약':'t-con'};
function tally(ch){const t={'교체':0,'탈락':0,'첨가':0,'축약':0};for(const s of ch)if(t[s[1]]!==undefined)t[s[1]]++;return {t,d:t['첨가']-t['탈락']-t['축약']}}
const signed=n=>n>0?'+'+n:String(n);
function chainHTML(w,ch,p,o={}){
  let h='<span class="chain'+(o.compact?' compact':'')+'">'+(o.noWord?'':'<span class="cw">'+esc(w)+'</span>');
  if(!ch.length)h+=(o.noWord?'':'<span class="arr" aria-hidden="true">→</span>')+'<span class="stp none"><small>변동 없음</small><b>['+esc(p)+']</b></span>';
  ch.forEach((s,i)=>{const ty=s[1];h+=(i||!o.noWord?'<span class="arr" aria-hidden="true">→</span>':'')+'<span class="stp '+(TYPECLS[ty]||'t-none')+'"><small>'+esc(s[0])+(ty?' · '+esc(ty):s[0]==='연음'?' · 변동 아님':'')+'</small><b>['+esc(s[2])+']</b></span>'});
  h+='</span>';
  if(o.sum!==false&&ch.length){const {t,d}=tally(ch),parts=Object.entries(t).filter(x=>x[1]).map(x=>x[0]+' '+x[1]);if(parts.length)h+='<span class="csum">'+esc(parts.join(' · '))+' → 음운 '+(d?signed(d)+'개':'개수 그대로')+'</span>'}
  return h}
function segment(s){if(!s)return '';return esc(s).replace(/([^+\/→·]{1,40}?)\s*\[([^\]]{1,42})\]/g,(_,x,y)=>'<span class="'+(/접두/.test(y)?'prefix':/접미|접사/.test(y)?'suffix':/어미/.test(y)?'ending':'root')+'">'+x.trim()+' <small>['+y+']</small></span>')}

/* ---------- 카드 행과 상세 ---------- */
function row(c){const i=ids.get(c[0]),ph=X.phon[c[0]],e=latestExam(c);
  const body=c[12]&&ph&&ph.ch.length?chainHTML(c[1],ph.ch,ph.p,{compact:true,noWord:true}):'<span class="rb">'+esc(c[12]?c[3]:'출제 위치만 확인된 표기다. 문맥의 뜻·기능은 아직 확인되지 않았다.')+'</span>';
  return '<li><button class="row'+(c[12]?'':' held')+'" data-open="'+i+'"><span class="rh"><strong class="hw">'+esc(c[1])+'</strong><span class="lab">'+esc(c[12]?c[2]:'검증 보류')+'</span>'+(c[12]?stBadges(c):'')+'</span>'+body+'<small class="rm">기출 '+counts(c)+'문항'+(e?' · 최근 '+esc(shortExam(e)):'')+'</small></button></li>'}
const CIRC={'①':1,'②':2,'③':3,'④':4,'⑤':5};
function choiceNo(o){const m=(String(o[2])+' '+String(o[5])).match(/선지\s*([①②③④⑤]|[1-5])/);return m?(CIRC[m[1]]||Number(m[1])):0}
function answerSet(a){return new Set(String(a??'').split(/[^①②③④⑤1-5]+|(?=[①②③④⑤])/).filter(Boolean).map(x=>CIRC[x]||Number(x)).filter(Boolean))}
function occHTML(o){const q=Q[o[0]],e=E[q[1]],ch=choiceNo(o),ans=answerSet(q[6]);
  const loc=esc(o[2]||o[5]||'')+(ch&&ans.has(ch)?' <span class="okc">정답 선지</span>':'');
  return '<li><p class="oh"><strong>'+esc(shortExam(e))+' · '+esc(q[2])+'번</strong> <span class="muted">'+loc+'</span></p>'+(o[1]?'<p>지면 표기　‘'+esc(o[1])+'’</p>':'')+(o[3]?'<p class="muted">문맥　'+esc(o[3])+'</p>':'')+(q[6]?'<p class="muted">문항 정답 '+esc(q[6])+'</p>':'')+'<p class="links">'+link(o[4]||q[5],o[7]?'문제지 ZIP':'문제지')+link(q[7],'정답')+link(q[8],'해설')+(RL[o[6]]?'<button class="link" data-refraw="'+esc(o[6])+'">참고 문법 보기</button>':'')+'</p>'+(o[7]?'<p class="muted small">압축 파일 안의 '+esc(o[7])+(o[8]?' · '+esc(o[8])+'쪽':'')+'</p>':'')+'</li>'}
function dictLinks(c){const a=c[9].slice(0,4).map(k=>{const d=D.d[k];return d?link(d[2],d[3]+' ‘'+d[0]+'’'):''}).concat(c[10].map(u=>link(u,/korean.go.kr/.test(u)?'국립국어원 자료':'참고 자료'))).filter(Boolean);return a.length?'<p class="dl">'+a.join(' ')+'</p>':''}
let modalOcc=false,modalBefore=null,modalIdx=-1,memoTimer;
function detailHTML(c){const i=ids.get(c[0]),ver=!!c[12],ph=X.phon[c[0]],e=latestExam(c),cs=consOf(c);
  const occ=[...c[15]].sort((a,b)=>String(E[Q[b[0]][1]][8]).localeCompare(String(E[Q[a[0]][1]][8])));
  let h='<div class="dtop"><span class="badge'+(ver?'':' hold')+'">'+(ver?'검증 완료':'검증 보류')+'</span><small>기출 '+counts(c)+'문항</small><button class="quiet" data-close="1">닫기</button></div>';
  h+='<h2 class="dhw">'+esc(c[1])+'</h2><p class="lab">'+esc(ver?c[2]:'출제 위치만 확인된 표기')+'</p>';
  if(cs.length)h+='<div class="chips small">'+cs.map(k=>'<button data-cid="'+esc(CON[k].id)+'">'+esc(CON[k].t)+'</button>').join('')+'</div>';
  if(c[1].includes('가로쓰기 반복 부호')&&D.fig)h+='<img class="figure" alt="실제 문제지의 가로쓰기 반복 부호" src="data:image/png;base64,'+D.fig+'">';
  if(ver&&ph)h+='<div class="dchain">'+chainHTML(c[1],ph.ch,ph.p)+'</div>';
  h+='<p class="point">'+esc(ver?c[3]:'아직 이 위치에서 어떤 뜻·기능으로 쓰였는지 확인되지 않았다. 출제 위치와 원문 링크만 참고하자.')+'</p>';
  if(c[4])h+='<div class="morph"><small>형태·구성</small><br>'+segment(c[4])+'</div>';
  const pc=c[6]&&!/유지|^(\S+) → \1$/.test(c[6])?c[6]:'';
  if(ver&&(c[5]||pc))h+='<p class="meta">'+(c[5]?'품사 '+esc(c[5]):'')+(pc?(c[5]?' · ':'')+'품사 변화 '+esc(pc):'')+'</p>';
  if(c[7].length)h+='<p class="meta">관련 접사 '+c[7].map(a=>'<button class="link" data-aff="'+esc(a)+'">'+esc(a)+'</button>').join(' ')+'</p>';
  h+=dictLinks(c);
  const cm=CMP.map((x,k)=>[x,k]).filter(([x])=>(x.ls||[]).includes(c[0])||(x.rs||[]).includes(c[0]));
  if(cm.length)h+='<p class="meta">비교 학습 '+cm.map(([x,k])=>'<button class="link" data-cmp="'+k+'">'+esc(x.title)+'</button>').join(' ')+'</p>';
  h+='<section class="dsec"><h3>출제 이력</h3><p class="meta">기출 '+counts(c)+'문항 · 채록 '+num(c[15].length)+'곳'+(e?' · 최근 '+esc(shortExam(e)):'')+'</p><ul class="history">'+occ.slice(0,modalOcc?occ.length:2).map(occHTML).join('')+'</ul>'+(occ.length>2?'<button data-occ="1">'+(modalOcc?'접기':'나머지 '+num(occ.length-2)+'곳 보기')+'</button>':'')+'</section>';
  if(ver){const s=status(c),f=FLAG[c[0]];
    h+='<section class="dsec"><h3>내 학습</h3><div class="actions"><button data-rate="1" aria-pressed="'+(s==='known')+'">알아요</button><button data-rate="0" aria-pressed="'+(s==='confused')+'">헷갈려요</button>'+(SRS[c[0]]?'<small class="muted">다음 복습 '+new Date(SRS[c[0]].due).toLocaleDateString('ko-KR')+'</small>':'')+'</div>';
    h+='<label class="memo">메모<textarea id="memoBox" rows="3" placeholder="헷갈린 이유, 외울 요령 등">'+esc(MEMO[c[0]]||'')+'</textarea></label>';
    h+='<div class="actions"><button data-flag="1" aria-pressed="'+(!!f)+'">'+(f?'이상해요 표시함':'이상해요 표시')+'</button>'+(f?'<input id="flagWhy" type="text" placeholder="무엇이 이상한지 (선택)" value="'+esc(f.why)+'">':'')+'</div></section>'}
  return '<article class="detail" data-ci="'+i+'">'+h+'</article>'}
function openCard(i,keepOcc){const c=C[Number(i)];if(!c)return;let d=$('detailDialog');
  if(!d.open){modalBefore=document.activeElement}
  if(!keepOcc)modalOcc=false;modalIdx=Number(i);d.innerHTML=detailHTML(c);if(!d.open)d.showModal();
  const mb=$('memoBox');if(mb)mb.addEventListener('input',()=>{clearTimeout(memoTimer);memoTimer=setTimeout(()=>{const t=mb.value.trim();if(t)MEMO[c[0]]=t.slice(0,2000);else delete MEMO[c[0]];save(KEY.memo,MEMO)},400)});
  const fw=$('flagWhy');if(fw)fw.addEventListener('input',()=>{if(FLAG[c[0]]){FLAG[c[0]].why=fw.value.slice(0,300);save(KEY.flag,FLAG)}});
  if(!keepOcc)d.querySelector('button')?.focus()}
function closeModal(){const d=$('detailDialog');if(d.open)d.close()}
$('detailDialog').addEventListener('close',()=>{modalBefore?.focus?.();if(['browse','notes','study'].includes(tab))refreshSoft()});

/* ---------- 탭 ---------- */
let tab='concept';
const TABS={concept,browse,study,compare,affix:affixes,refs,notes,info};
function openTab(n,opts={}){closeModal();tab=n;document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===n?'page':'false'));TABS[n]();lead();if(!opts.keepScroll){const nw=document.querySelector('.navwrap');if(nw&&window.scrollY>nw.offsetTop)window.scrollTo({top:nw.offsetTop})}}
function refreshSoft(){if(tab==='browse')browseResults();else if(tab==='notes')notes();else if(tab==='study')studyCard()}

/* ---------- 개념 ---------- */
let cView=null,cMore=false,cOX=Object.create(null),cDrill={id:'',ans:null};
function cxRow(c){return row(c)}
function cxIndex(){
  let h='<div class="headrow"><h2>개념 정리</h2><span class="muted">'+num(Object.keys(CDONE).length)+' / '+num(CON.length)+'개 확인</span></div>';
  h+='<p class="intro">교과서 순서로 정리한 개념이다. 개념마다 핵심, 판별 순서, 헷갈리는 지점, 확인 문제가 있고, 이 자료의 기출 사례로 바로 이어진다.</p>';
  h+='<div class="chips" role="navigation" aria-label="단원으로 이동">'+UNITS.map(u=>'<button data-cunit="'+esc(u[0])+'">'+esc(u[1])+'</button>').join('')+'</div>';
  for(const u of UNITS){const list=CON.map((o,i)=>[o,i]).filter(([o])=>o.u===u[0]);
    h+='<section class="cx-unit" id="cxu-'+esc(u[0])+'"><div class="cx-unithead"><h3>'+esc(u[1])+'</h3><small>'+esc(u[2])+' · '+list.length+'개</small></div><ul class="cx-list">'+list.map(([o,i])=>{const done=!!CDONE[o.id],n=conCards[i].length,l=n?latestExam(conCards[i].reduce((a,b)=>ldate(a)>ldate(b)?a:b)):null;
      return '<li><button class="cx-row'+(done?' done':'')+'" data-cid="'+esc(o.id)+'"><span class="cx-rowtop"><strong>'+esc(o.t)+'</strong>'+(done?'<span class="badge">확인</span>':'')+'</span><span class="cx-rowshort">'+esc(o.s)+'</span><small>'+(n?'기출 사례 '+num(n)+'개'+(l?' · 최근 '+esc(shortExam(l)):''):'개념 설명')+'</small></button></li>'}).join('')+'</ul></section>'}
  v.innerHTML=h}
function cxQuiz(o){return o.qz.map((q,i)=>{const key=o.id+':'+i,a=cOX[key];
  let h='<li class="cx-q"><p>'+esc(q[0])+'</p><div class="actions"><button class="ox" data-ox="'+esc(key)+':1" aria-pressed="'+(a===true)+'">O</button><button class="ox" data-ox="'+esc(key)+':0" aria-pressed="'+(a===false)+'">X</button></div>';
  if(a!==undefined)h+='<p class="res '+(a===q[1]?'ok':'no')+'"><strong>'+(a===q[1]?'맞았다.':'틀렸다.')+'</strong> 정답은 '+(q[1]?'O':'X')+'. '+esc(q[2])+'</p>';
  return h+'</li>'}).join('')}
function drillPool(i){return conCards[i].filter(c=>X.phon[c[0]]&&X.phon[c[0]].ch.some(s=>s[1]))}
function cxDrill(i){const pool=drillPool(i);if(!pool.length)return '';
  if(!cDrill.id||!pool.some(c=>c[0]===cDrill.id)){cDrill.id=pool[Math.floor(Math.random()*pool.length)][0];cDrill.ans=null}
  const c=C[ids.get(cDrill.id)],ph=X.phon[c[0]],{d}=tally(ph.ch);
  let h='<section class="cx-sec panel drill"><h3>변동 연습</h3><p class="meta">기출 발음 카드 '+num(pool.length)+'개에서 무작위로 뽑는다. 단계는 표기와 사전 발음을 대조해 구했다.</p><p class="drillw">'+esc(c[1])+' <span class="muted">→ ['+esc(ph.p)+']</span></p><p>음운 개수는 어떻게 바뀔까?</p><div class="actions">'+[-2,-1,0,1,2].map(n=>'<button class="ox" data-cdrill="'+n+'" aria-pressed="'+(cDrill.ans===n)+'">'+(n?signed(n):'그대로')+'</button>').join('')+'</div>';
  if(cDrill.ans!==null)h+='<p class="res '+(cDrill.ans===d?'ok':'no')+'"><strong>'+(cDrill.ans===d?'맞았다.':'다시 보자.')+'</strong></p>'+chainHTML(c[1],ph.ch,ph.p);
  return h+'<div class="actions"><button data-cdrillnext="1">다른 단어</button></div></section>'}
function refCard(i){const r=R[i],ph=X.refphon[String(i)];return '<li><button class="row ref" data-refopen="'+i+'"><span class="rh"><strong class="hw">'+esc(r[1])+'</strong><span class="lab">'+esc(r[2])+'</span></span>'+(ph?chainHTML(r[1],ph.ch,ph.p,{compact:true,noWord:true}):'<span class="rb">'+esc(r[3])+'</span>')+'<small class="rm">참고 사례 · 출제 빈도에서 제외</small></button></li>'}
function cxDetail(idx){const o=CON[idx],prev=CON[idx-1],next=CON[idx+1],u=UNITS.find(x=>x[0]===o.u),cards=conCards[idx],done=!!CDONE[o.id];
  let h='<div class="cx-top"><button class="quiet" data-cback="1">← 개념 목록</button><small>'+esc(u?u[1]:'')+' · '+(idx+1)+' / '+CON.length+'</small></div><article class="cx-art"><h2 class="cx-title">'+esc(o.t)+'</h2><p class="cx-lead">'+esc(o.s)+'</p>';
  if(o.b.length)h+='<section class="cx-sec"><h3>핵심</h3>'+o.b.map(p=>'<p>'+esc(p)+'</p>').join('')+'</section>';
  for(const t of o.tb)h+='<section class="cx-sec"><h3>'+esc(t.cap)+'</h3><div class="tablewrap"><table class="cx-table"><thead><tr>'+t.head.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+t.rows.map(r=>'<tr>'+r.map((x,j)=>j?'<td>'+esc(x)+'</td>':'<th scope="row">'+esc(x)+'</th>').join('')+'</tr>').join('')+'</tbody></table></div></section>';
  if(o.st.length)h+='<section class="cx-sec"><h3>판별 순서</h3><ol class="cx-steps">'+o.st.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></section>';
  if(o.ex.length)h+='<section class="cx-sec"><h3>예시</h3><ul class="cx-ex">'+o.ex.map(e=>e.w?'<li>'+chainHTML(e.w,e.ch,e.p)+'<small>'+esc(e.n)+'</small></li>':'<li><strong>'+esc(e.t)+'</strong><small>'+esc(e.n)+'</small></li>').join('')+'</ul></section>';
  if(o.phr.length)h+='<section class="cx-sec"><h3>기출 지면에 실린 표현</h3><ul class="cx-phr">'+o.phr.map(p=>'<li><button class="link" data-open="'+ids.get(p[2])+'">‘'+esc(p[0])+'’</button> <small>'+esc(p[1])+'</small></li>').join('')+'</ul></section>';
  if(o.tr.length)h+='<section class="cx-sec"><h3>헷갈리는 지점</h3><ul class="cx-traps">'+o.tr.map(t=>'<li><p class="no"><small>흔한 오해</small>'+esc(t[0])+'</p><p class="yes"><small>바로잡기</small>'+esc(t[1])+'</p></li>').join('')+'</ul></section>';
  if(o.drill)h+=cxDrill(idx);
  if(o.qz.length)h+='<section class="cx-sec"><h3>확인 문제</h3><ol class="cx-quiz">'+cxQuiz(o)+'</ol></section>';
  h+='<section class="cx-sec"><div class="cx-casehd"><h3>이 자료의 기출 사례</h3><small>'+(cards.length?num(cards.length)+'개 · 많이 나온 순':'검증된 사례 없음')+'</small></div>';
  if(cards.length){const lim=cMore?Math.min(40,cards.length):6;h+='<ul class="rows">'+cards.slice(0,lim).map(cxRow).join('')+'</ul><div class="actions">'+(cards.length>6?'<button data-cmore="1">'+(cMore?'접기':'더 보기')+'</button>':'')+(cards.length>6?'<button data-bcon="'+idx+'">찾아보기에서 '+num(cards.length)+'개 모두 보기</button>':'')+'</div>'}
  h+='</section>';
  if(o.nref){h+='<section class="cx-sec"><div class="cx-casehd"><h3>참고 사례</h3><small>사전·다른 문항 근거 '+num(o.nref)+'개 · 출제 빈도 제외</small></div><ul class="rows">'+o.refs.slice(0,4).map(refCard).join('')+'</ul>'+(o.nref>4?'<button data-refcon="'+idx+'">참고 문법에서 '+num(o.nref)+'개 모두 보기</button>':'')+'</section>'}
  const rel=o.rel.filter(r=>conIdx.has(r));
  if(rel.length||o.cmp.length)h+='<section class="cx-sec"><h3>이어서 보기</h3><div class="chips wrap">'+rel.map(r=>'<button data-cid="'+esc(r)+'">'+esc(CON[conIdx.get(r)].t)+'</button>').join('')+o.cmp.map(k=>CMP[k]?'<button data-cmp="'+k+'">비교: '+esc(CMP[k].title)+'</button>':'').join('')+'</div></section>';
  h+='<div class="cx-foot"><button class="'+(done?'primary':'')+'" data-cdone="'+esc(o.id)+'" aria-pressed="'+done+'">'+(done?'확인한 개념':'이 개념을 확인했다')+'</button><div class="actions">'+(prev?'<button data-cid="'+esc(prev.id)+'">← '+esc(prev.t)+'</button>':'')+(next?'<button data-cid="'+esc(next.id)+'">'+esc(next.t)+' →</button>':'')+'</div></div></article>';
  v.innerHTML=h}
function concept(){if(cView&&conIdx.has(cView))cxDetail(conIdx.get(cView));else{cView=null;cxIndex()}}
function setHash(h){try{if(location.hash.slice(1)!==h)location.hash=h}catch(_){}}
function cxOpen(id){cView=id;cMore=false;cDrill={id:'',ans:null};if(tab!=='concept')openTab('concept');else{concept();lead()}setHash('c-'+id);const nw=document.querySelector('.navwrap');window.scrollTo({top:nw?nw.offsetTop:0})}
function fromHash(){let h='';try{h=decodeURIComponent(location.hash.slice(1))}catch(_){}
  if(h.startsWith('c-')&&conIdx.has(h.slice(2))){if(tab!=='concept'||cView!==h.slice(2)){cView=h.slice(2);cMore=false;openTab('concept')}return true}
  if(h==='concepts'){if(tab!=='concept'||cView){cView=null;openTab('concept')}return true}
  return false}
window.addEventListener('hashchange',fromHash);

/* ---------- 찾아보기 ---------- */
let bMoreOpen=null,sMoreOpen=false;let bq='',bUnit='',bCon=-1,bExam='',bState='',bSort='freq',bLimit=30,hLimit=30;
function browse(){
  v.innerHTML='<div class="toolbar"><div class="searchrow"><input id="bq" type="search" autocomplete="off" placeholder="검색: 달리기, -히-, 구개음화" value="'+esc(bq)+'" aria-label="통합 검색"><button id="bclear" class="quiet">지우기</button></div>'+unitChips(bUnit,'bunit')+
  '<details id="bmore"'+((bMoreOpen===null?window.innerWidth>740:bMoreOpen)?' open':'')+'><summary>조건</summary><div class="filtergrid"><label>개념<select id="bcon">'+conOptions(bUnit,bCon)+'</select></label><label>시험 범위<select id="bexam">'+opt(PRESETS,bExam)+'</select></label><label>학습 상태<select id="bstate">'+opt(STATES,bState)+'</select></label><label>정렬<select id="bsort">'+opt([['freq','많이 나온 순'],['recent','최근 출제순'],['alpha','가나다순']],bSort)+'</select></label></div></details></div><div id="bres"></div>';
  $('bmore').ontoggle=e=>{bMoreOpen=e.target.open};const inp=$('bq');let t;inp.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{bq=inp.value;bLimit=30;hLimit=30;browseResults()},120)};
  $('bclear').onclick=()=>{inp.value='';bq='';bLimit=30;browseResults();inp.focus()};
  $('bcon').onchange=e=>{bCon=Number(e.target.value);bLimit=30;browseResults()};
  $('bexam').onchange=e=>{bExam=e.target.value;bLimit=30;browseResults()};
  $('bstate').onchange=e=>{bState=e.target.value;bLimit=30;browseResults()};
  $('bsort').onchange=e=>{bSort=e.target.value;browseResults()};
  browseResults()}
function bPool(){let p=bCon>=0?conCards[bCon]:bUnit==='V'?VOC:bUnit?G.filter(c=>unitsOf(c).includes(bUnit)):G;return p.filter(c=>cardExamOk(c,bExam)&&stateOk(c,bState))}
function browseResults(){const box=$('bres');if(!box)return;
  const words=bq.trim().split(/\s+/).filter(Boolean).map(nf);let h='';
  if(!words.length&&bCon<0){
    const units=bUnit?[bUnit]:UNITS.map(u=>u[0]).filter(u=>u!=='V');let total=0,groups='';
    for(const u of units)for(let i=0;i<CON.length;i++){if(CON[i].u!==u)continue;const a=conCards[i].filter(c=>cardExamOk(c,bExam)&&stateOk(c,bState));if(!a.length)continue;total+=a.length;
      groups+='<section class="group"><div class="ghead"><h3><button class="link strong" data-cid="'+esc(CON[i].id)+'">'+esc(CON[i].t)+'</button></h3><small>'+esc(unitName[u])+' · '+num(a.length)+'개</small></div><ul class="rows">'+a.slice(0,3).map(row).join('')+'</ul>'+(a.length>3?'<button class="more" data-bcon="'+i+'">이 개념 카드 '+num(a.length)+'개 모두 보기</button>':'')+'</section>'}
    h='<div class="headrow"><h2>'+(bUnit?esc(unitName[bUnit]):'문법 카드')+'</h2><span class="muted">개념별로 묶음 · 빈출 3개씩</span></div>'+(groups||'<p class="empty">조건에 맞는 카드가 없다.</p>');
    box.innerHTML=h;return}
  let pool=bPool();if(words.length)pool=pool.filter(c=>words.every(t=>term[ids.get(c[0])].includes(t)));
  const query=words.join(''),rel=c=>nf(c[1])===query?3:c[16].some(x=>nf(x)===query)?2:nf(c[1]).startsWith(query)?1:0;
  pool=[...pool].sort((a,b)=>(words.length?rel(b)-rel(a):0)||(bSort==='alpha'?a[1].localeCompare(b[1],'ko'):bSort==='recent'?ldate(b).localeCompare(ldate(a))||b[13]-a[13]:byFreq(a,b)));
  h='<div class="headrow"><h2>'+(bCon>=0?'<button class="link strong" data-cid="'+esc(CON[bCon].id)+'">'+esc(CON[bCon].t)+'</button>':'검색 결과')+'</h2><span class="muted">카드 '+num(pool.length)+'개'+(bCon>=0?' · <button class="link" data-bcon="-1">개념 해제</button>':'')+'</span></div>';
  h+=pool.length?'<ul class="rows">'+pool.slice(0,bLimit).map(row).join('')+'</ul>'+(pool.length>bLimit?'<button class="more" data-bmore="1">더 보기 ('+num(pool.length-bLimit)+'개 남음)</button>':''):'<p class="empty">검증된 카드 가운데 맞는 것이 없다.</p>';
  if(words.length){const held=C.filter((c,i)=>!c[12]&&term[i].includes(query.length?words[0]:'')&&words.every(t=>term[i].includes(t))&&cardExamOk(c,bExam));
    const rn=R.reduce((n,r,i)=>n+(words.every(t=>refText[i].includes(t))?1:0),0);
    if(rn)h+='<p class="meta xref">사전·다른 문항 근거로 확인한 참고 사례 '+num(rn)+'개 <button class="link" data-refq="'+esc(bq)+'">참고 문법에서 보기</button></p>';
    if(held.length)h+='<details class="heldbox"'+(pool.length?'':' open')+'><summary>출제 위치만 확인된 표기 '+num(held.length)+'개 (뜻·기능 확인 전)</summary><ul class="rows">'+held.slice(0,hLimit).map(row).join('')+'</ul>'+(held.length>hLimit?'<button class="more" data-hmore="1">더 보기</button>':'')+'</details>'}
  box.innerHTML=h}

/* ---------- 암기 ---------- */
const QZ=X.quiz||{};
const EXLAB={s:'문제지 발췌',p:'지면 표기',e:'해설 속 예문',c:'상황',d:'예문 · 판단할 곳은 붙여 적었다'};
const RULES=['음절의 끝소리 규칙','자음군 단순화','비음화','유음화','구개음화','된소리되기','ㄴ 첨가','거센소리되기','ㅎ 탈락'];
const ruleOf=r=>r==='ㄹ의 비음화'?'비음화':r==='사이시옷 뒤 된소리'?'된소리되기':r;
const truthOf=ph=>new Set(ph.ch.filter(s=>s[1]||s[0]==='사이시옷 뒤 된소리').map(s=>ruleOf(s[0])));
function jo(w,k){const s=String(w).replace(/[\s\-‒–’‘)\]]+$/,''),o=s.charCodeAt(s.length-1)||0;let b='';
  if(o>=0xAC00&&o<=0xD7A3){const t=(o-0xAC00)%28;b=t?(t===8?'ㄹ':'x'):''}else if(o>=0x11A8&&o<=0x11FF)b=o===0x11AF?'ㄹ':'x';else if(o>=0x3131&&o<=0x314E)b=o===0x3139?'ㄹ':'x';
  if(k==='으로')return b&&b!=='ㄹ'?'으로':'로';return ({'은':['은','는'],'이':['이','가']})[k][b?0:1]}
const markEx=t=>esc(t).replace(/〔([^〕]*)〕/g,'<mark>$1</mark>');
function kindOf(c){if(isVocab(c))return 'vocab';const ph=X.phon[c[0]];if(ph)return ph.ch.some(s=>s[1]||s[0]==='사이시옷 뒤 된소리')?'rules':'pron';const z=QZ[c[0]];return z&&z[0]?'mc':'flash'}
let sMode='ex',sDeck='due',sUnit='',sCon=-1,sExam='',sOrder='freq',sQueue=[],sPos=0,sSig='',sAns=null,sSnap=undefined,sRated=null,sSel=null;
const sTouched={ex:false,ox:false};
const DECKS=[['due','오늘 복습'],['new','새 문제'],['confused','헷갈리는 것'],['all','전체']];
function sBase(){
  if(sMode==='ox')return OX.filter(x=>sCon>=0?x.ci===sCon:!sUnit||CON[x.ci].u===sUnit).map(x=>x.k);
  const p=sCon>=0?conCards[sCon]:sUnit==='V'?VOC:sUnit?G.filter(c=>unitsOf(c).includes(sUnit)):G;
  return p.filter(c=>cardExamOk(c,sExam)).map(c=>c[0])}
function sFilter(keys,d){return d==='due'?keys.filter(dueK):d==='new'?keys.filter(k=>!SRS[k]):d==='confused'?keys.filter(k=>stK(k)==='confused'):keys}
function study(){const base=sBase(),cnt=Object.fromEntries(DECKS.map(([k])=>[k,sFilter(base,k).length])),ox=sMode==='ox';
  if(sDeck==='due'&&!cnt.due&&!sTouched[sMode])sDeck=cnt.confused?'confused':'new';
  v.innerHTML='<div class="headrow"><h2>암기</h2><span class="muted">틀리거나 헷갈린 문제는 1·3·7일 뒤에 다시 나온다</span></div>'+
  '<div class="seg" role="group" aria-label="암기 방식"><button data-smode="ex" aria-pressed="'+!ox+'"><strong>기출 예문 판단</strong><small>예문 속 말이 무엇인지 고른다</small></button><button data-smode="ox" aria-pressed="'+ox+'"><strong>개념 문장</strong><small>O·X와 흔한 오해 바로잡기</small></button></div>'+
  '<div class="toolbar plain"><div class="chips" role="group" aria-label="덱">'+DECKS.map(([k,t])=>'<button data-sdeck="'+k+'" aria-pressed="'+(sDeck===k)+'">'+t+' <small>'+num(cnt[k])+'</small></button>').join('')+'</div>'+unitChips(sUnit,'sunit')+
  '<details id="smore"'+(sMoreOpen?' open':'')+'><summary>범위·순서</summary><div class="filtergrid"><label>개념<select id="scon">'+conOptions(sUnit,sCon)+'</select></label>'+(ox?'':'<label>시험 범위<select id="sexam">'+opt(PRESETS,sExam)+'</select></label>')+'<label>순서<select id="sorder">'+opt(ox?[['freq','개념 순서'],['random','무작위']]:[['freq','많이 나온 순'],['recent','최근 기출 순'],['random','무작위']],sOrder)+'</select></label></div></details></div><div id="scard"></div>';
  $('smore').ontoggle=e=>{sMoreOpen=e.target.open};$('scon').onchange=e=>{sCon=Number(e.target.value);resetQueue();study()};
  if($('sexam'))$('sexam').onchange=e=>{sExam=e.target.value;resetQueue();study()};
  $('sorder').onchange=e=>{sOrder=e.target.value;resetQueue();study()};
  studyCard()}
function resetQueue(){sSig='';sAns=null;sSnap=undefined;sRated=null;sSel=null}
function buildQueue(){const sig=[sMode,sDeck,sUnit,sCon,sExam,sOrder].join('|');if(sig===sSig)return;sSig=sig;
  let a=sFilter(sBase(),sDeck);
  if(sOrder==='random')shuffle(a);else if(sMode==='ex'){const cs=a.map(k=>C[ids.get(k)]);cs.sort(sOrder==='recent'?(x,y)=>ldate(y).localeCompare(ldate(x))||y[13]-x[13]:byFreq);a=cs.map(c=>c[0])}
  sQueue=a;sPos=0;sAns=null;sSnap=undefined;sRated=null;sSel=null}
function deckCounts(){const base=sBase();document.querySelectorAll('button[data-sdeck]').forEach(x=>{const s=x.querySelector('small');if(s)s.textContent=num(sFilter(base,x.dataset.sdeck).length)})}
function keyBadges(k){const s=stK(k);return (s==='confused'?'<span class="st st-c">헷갈려요</span>':s==='known'?'<span class="st st-k">알아요</span>':'')+(dueK(k)?'<span class="st st-d">복습</span>':'')}
function occOf(c){const z=QZ[c[0]];if(z&&z[6]>=0&&c[15][z[6]])return c[15][z[6]];let b=null;for(const o of c[15])if(!b||String(E[Q[o[0]][1]][8])>String(E[Q[b[0]][1]][8]))b=o;return b}
function qMeta(c,o){if(!o)return '';const q=Q[o[0]],e=E[q[1]];
  return '<p class="qmeta"><strong>'+esc(shortExam(e))+' '+esc(q[2])+'번</strong>'+(o[2]?' · '+esc(o[2]):'')+(c[15].length>1?' · 기출 '+counts(c)+'문항':'')+'</p>'+(q[4]?'<p class="qtopic">문항 주제　'+esc(q[4])+'</p>':'')}
function exBlock(c,o,z){if(z&&z[4])return '<div class="qex"><small>'+esc(EXLAB[z[5]]||'예문')+'</small><p>'+markEx(z[4])+'</p></div>';
  const p=o&&o[1]?String(o[1]).trim():'';
  return p&&nf(p)!==nf(c[1])&&!(z&&(z[0]==='depn'||z[0]==='sai'))?'<div class="qex"><small>지면 표기</small><p>'+esc(p)+'</p></div>':''}
function answerHTML(c,o,head,ok){const ph=X.phon[c[0]],cs=consOf(c);let h='<div class="answer">';
  if(head)h+='<p class="res '+(ok?'ok':'no')+'">'+head+'</p>';
  if(!(head&&head.includes('‘'+esc(c[2])+'’')))h+='<p class="alab">'+esc(c[2])+'</p>';
  if(ph)h+=chainHTML(c[1],ph.ch,ph.p);
  h+='<p>'+esc(c[3])+'</p>'+(c[4]?'<div class="morph">'+segment(c[4])+'</div>':'');
  if(isVocab(c)&&o&&o[3])h+='<p class="meta">문항 속 쓰임　'+esc(o[3])+'</p>';
  if(o){const ch=choiceNo(o);if(ch&&answerSet(Q[o[0]][6]).has(ch))h+='<p class="meta"><span class="okc">정답 선지</span> 이 표현이 실린 선지가 그 문항의 정답이었다.</p>'}
  if(cs.length)h+='<p class="meta">개념 '+cs.map(k=>'<button class="link" data-cid="'+esc(CON[k].id)+'">'+esc(CON[k].t)+'</button>').join(' ')+'</p>';
  return h+'</div>'}
function exBody(c){const kd=kindOf(c),z=QZ[c[0]],o=occOf(c),ph=X.phon[c[0]];let h=qMeta(c,o);
  if(kd==='mc'){
    h+=exBlock(c,o,z)+'<h3 class="qq">'+esc(z[1])+'</h3><div class="mc">'+z[3].map((t,i)=>{let cls='';if(sAns){if(t===z[2])cls=' right';else if(t===sAns.pick)cls=' wrong'}return '<button class="opt'+cls+'" data-zpick="'+i+'"'+(sAns?' disabled':'')+'>'+esc(t)+'</button>'}).join('')+'</div>';
    if(sAns)h+=answerHTML(c,o,'<strong>'+(sAns.ok?'맞았다.':'아쉽다.')+'</strong> 정답은 ‘'+esc(z[2])+'’',sAns.ok);
    return h}
  if(kd==='rules'){const truth=truthOf(ph),sel=sAns?sAns.sel:(sSel||(sSel=new Set()));
    h+='<h3 class="qw">'+esc(c[1])+' <span class="muted pron">→ ['+esc(ph.p)+']</span></h3><p class="qq">표준 발음이 되기까지 일어나는 변동을 모두 고르자.</p><div class="chips wrap">'+RULES.map(r=>{let cls='';if(sAns)cls=truth.has(r)?(sel.has(r)?' right':' miss'):(sel.has(r)?' wrong':'');return '<button class="pickr'+cls+'" data-rule="'+esc(r)+'" aria-pressed="'+(!sAns&&sel.has(r))+'"'+(sAns?' disabled':'')+'>'+esc(r)+'</button>'}).join('')+'</div>';
    h+=sAns?answerHTML(c,o,'<strong>'+(sAns.ok?'맞았다.':'다시 보자.')+'</strong> 일어난 변동: '+esc([...truth].join(', ')),sAns.ok):'<div class="actions"><button class="primary" data-check="1">확인</button></div>';
    return h}
  const ctx=(z&&z[4]&&/\s/.test(z[4]))||(o&&/\s/.test(String(o[1]||'').trim()));
  const prompt=kd==='pron'?'표준 발음은 어떻게 될까?':kd==='vocab'?(ctx?'이 문맥에서 ‘'+esc(c[1])+'’의 뜻은?':'‘'+esc(c[1])+'’의 뜻은?'):'이 기출에서 ‘'+esc(c[1])+'’'+jo(c[1],'은')+' 문법적으로 무엇일까?';
  h+=kd==='pron'?'<h3 class="qw">'+esc(c[1])+'</h3>':exBlock(c,o,z);
  h+='<p class="qq">'+prompt+'</p>';
  h+=sAns?answerHTML(c,o,null,null):'<div class="actions"><button class="primary" data-reveal="1">답 보기</button></div>';
  return h}
function oxBody(x){const o=CON[x.ci];let h='<p class="qmeta"><strong>'+esc(o.t)+'</strong> · '+esc(unitName[o.u]||'')+'</p>';
  const more='<p class="meta"><button class="link" data-cid="'+esc(o.id)+'">개념 정리에서 보기</button></p>';
  if(x.t==='fix'){
    h+='<p class="qtopic">흔한 오해 바로잡기</p><h3 class="qq">'+esc(x.s)+'</h3><p class="qsub">틀린 말이다. 어디가 왜 틀렸는지 먼저 말해 보자.</p>';
    return h+(sAns?'<div class="answer"><p><strong>바로잡기</strong>　'+esc(x.w)+'</p>'+more+'</div>':'<div class="actions"><button class="primary" data-reveal="1">바로잡기 보기</button></div>')}
  h+='<h3 class="qq">'+esc(x.s)+'</h3><div class="oxrow">'+[1,0].map(n=>{let cls='';if(sAns){if((n===1)===x.a)cls=' right';else if(sAns.pick===n)cls=' wrong'}return '<button class="opt oxb'+cls+'" data-oxpick="'+n+'" aria-label="'+(n?'O, 맞다':'X, 틀리다')+'"'+(sAns?' disabled':'')+'>'+(n?'O':'X')+'</button>'}).join('')+'</div>';
  if(sAns)h+='<div class="answer"><p class="res '+(sAns.ok?'ok':'no')+'"><strong>'+(sAns.ok?'맞았다.':'틀렸다.')+'</strong> 정답은 '+(x.a?'O':'X')+'.</p><p>'+esc(x.w)+'</p>'+more+'</div>';
  return h}
function studyCard(){const box=$('scard');if(!box)return;buildQueue();deckCounts();
  if(!sQueue.length){box.innerHTML='<section class="panel empty">'+({due:'오늘 복습할 문제가 없다. ‘새 문제’로 시작해 보자.',new:'이 범위의 새 문제를 모두 한 번씩 풀었다.',confused:'헷갈리는 문제가 없다.',all:'이 범위에 문제가 없다.'})[sDeck]+'</section>'+progressHTML();return}
  if(sPos>=sQueue.length)sPos=0;const key=sQueue[sPos];
  if(sSnap===undefined)sSnap=SRS[key]?{...SRS[key]}:null;
  let h='<section class="quiz"><small class="qcount">'+num(sPos+1)+' / '+num(sQueue.length)+' · '+DECKS.find(d=>d[0]===sDeck)[1]+' '+keyBadges(key)+'</small>';
  h+=sMode==='ox'?oxBody(OX[OXK.get(key)]):exBody(C[ids.get(key)]);
  if(sAns)h+='<div class="actions rate"><button data-srate="1" aria-pressed="'+(sRated===true)+'">알아요</button><button data-srate="0" aria-pressed="'+(sRated===false)+'">헷갈려요</button>'+(sMode==='ex'?'<button class="quiet" data-open="'+ids.get(key)+'">출제 이력·메모</button>':'')+'<button class="primary" data-snext="1">다음 →</button></div>'+(sRated!==null&&SRS[key]?'<p class="meta">다음 복습 '+new Date(SRS[key].due).toLocaleDateString('ko-KR')+'</p>':'');
  else h+='<div class="actions"><button class="quiet" data-snext="1">건너뛰기</button></div>';
  box.innerHTML=h+'</section>'+progressHTML()}
const MCN=Object.values(QZ).filter(z=>z[0]).length;
function progressHTML(){const ox=sMode==='ox',keys=ox?OX.map(x=>x.k):V.map(c=>c[0]);let k=0,cf=0,d=0;
  for(const x of keys){const s=stK(x);if(s==='known')k++;else if(s==='confused')cf++;if(dueK(x))d++}
  return '<section class="panel stats"><div class="statgrid"><div><strong>'+num(d)+'</strong><small>오늘 복습</small></div><div><strong>'+num(cf)+'</strong><small>헷갈려요</small></div><div><strong>'+num(k)+'</strong><small>알아요</small></div><div><strong>'+num(keys.length-k-cf)+'</strong><small>아직 안 푼 것</small></div></div><p class="meta">'+
  (ox?'개념 문장 '+num(OX.length)+'개: 확인 문제 '+num(OX.filter(x=>x.t==='ox').length)+'개, 흔한 오해 '+num(OX.filter(x=>x.t==='fix').length)+'개.':'기출 카드 '+num(V.length)+'장: 예문 판단 '+num(MCN)+'개, 발음 변동 고르기 '+num(G.filter(c=>kindOf(c)==='rules').length)+'개, 나머지는 답 떠올리기.')+
  ' 기록은 이 브라우저에 저장된다. 기기를 옮길 때는 오답 노트의 ‘기록 복사’를 쓰자.</p></section>'}

/* ---------- 비교 ---------- */
let cmpIndex=0;
function compare(){const x=CMP[cmpIndex];
  const col=(title,bul,exs,arr)=>'<section class="panel"><h3>'+esc(title)+'</h3>'+(bul&&bul.length?'<ul class="bul">'+bul.map(b=>'<li>'+esc(b)+'</li>').join('')+'</ul>':'')+(exs&&exs.length?'<ul class="cx-ex">'+exs.map(e=>'<li><strong>'+esc(e[0])+'</strong>'+(e[1]?'<small>'+esc(e[1])+'</small>':'')+'</li>').join('')+'</ul>':'')+((arr||[]).length?'<p class="meta">이 자료의 기출 사례 '+num(arr.length)+'개</p><ul class="rows">'+arr.slice(0,5).map(k=>ids.has(k)?row(C[ids.get(k)]):'').join('')+'</ul>'+(arr.length>5?'<details><summary>나머지 '+num(arr.length-5)+'개</summary><ul class="rows">'+arr.slice(5).map(k=>ids.has(k)?row(C[ids.get(k)]):'').join('')+'</ul></details>':''):'')+'</section>';
  v.innerHTML='<div class="headrow"><h2>비교 학습</h2><span class="muted">'+num(CMP.length)+'쌍</span></div><label class="field">비교할 문법 요소<select id="cmpPick">'+CMP.map((c,i)=>'<option value="'+i+'"'+(i===cmpIndex?' selected':'')+'>'+esc(c.title)+'</option>').join('')+'</select></label><section class="comparison"><h2>'+esc(x.title)+'</h2><p class="intro">'+esc(x.guide)+'</p><div class="twocol">'+col(x.left,x.lb,x.lex,x.ls)+col(x.right,x.rb,x.rex,x.rs)+'</div></section>';
  $('cmpPick').onchange=e=>{cmpIndex=Number(e.target.value);compare()}}

/* ---------- 접사 ---------- */
let affix='';const AFF=new Map();V.forEach(c=>c[7].forEach(a=>{if(!AFF.has(a))AFF.set(a,[]);AFF.get(a).push(c)}));AFF.forEach(a=>a.sort(byFreq));
function affixes(){const keys=[...AFF.keys()].sort((a,b)=>a.localeCompare(b,'ko')),sel=AFF.get(affix)||[];
  v.innerHTML='<div class="headrow"><h2>접사 색인</h2><span class="muted">검증된 접사 표기 '+num(keys.length)+'개</span></div><div class="chips wrap">'+keys.map(a=>'<button data-aff="'+esc(a)+'" aria-pressed="'+(a===affix)+'">'+esc(a)+' <small>'+AFF.get(a).length+'</small></button>').join('')+'</div>'+(sel.length?'<h3 class="sub">'+esc(affix)+' · '+sel.length+'개</h3><ul class="rows">'+sel.map(row).join('')+'</ul>':'<p class="empty">접사를 고르면 결합한 단어와 출제 이력이 나온다.</p>')}

/* ---------- 참고 문법 ---------- */
let refQ='',refCon=-1,refRaw='',refLimit=20,refOpen=-1;
function refs(){const cons=CON.map((o,i)=>[o,i]).filter(([o])=>o.nref);
  v.innerHTML='<div class="headrow"><h2>참고 문법</h2><span class="muted">출제 빈도에서 제외한 근거 자료</span></div><p class="intro">사전이나 다른 문항에서 문법 설명의 근거는 확인했지만, 연결된 기출 위치에서 같은 뜻·기능으로 쓰였는지는 아직 확인되지 않은 항목이다.</p><div class="toolbar plain"><div class="searchrow"><input id="rq" type="search" placeholder="예: 만큼, 접미사, 띄어쓰기" value="'+esc(refQ)+'" aria-label="참고 문법 검색"></div><div class="filtergrid"><label>개념<select id="rcon"><option value="-1">전체 개념</option>'+cons.map(([o,i])=>'<option value="'+i+'"'+(i===refCon?' selected':'')+'>'+esc(o.t)+' ('+num(o.nref)+')</option>').join('')+'</select></label></div>'+(refRaw?'<p class="meta">선택한 출제 위치 한 곳의 참고 항목만 보는 중 <button class="link" data-refclear="1">해제</button></p>':'')+'</div><div id="rres"></div>';
  let t;$('rq').oninput=e=>{clearTimeout(t);t=setTimeout(()=>{refQ=e.target.value;refRaw='';refLimit=20;refResults()},120)};
  $('rcon').onchange=e=>{refCon=Number(e.target.value);refLimit=20;refResults()};refResults()}
function refResults(){const box=$('rres');if(!box)return;const words=refQ.trim().split(/\s+/).filter(Boolean).map(nf),out=[];
  R.forEach((r,i)=>{if(refCon>=0&&!(X.refc[String(i)]||[]).includes(refCon))return;if(!words.every(t=>refText[i].includes(t)))return;if(refRaw&&!(RO[r[9]]||[]).some(o=>o[1]===refRaw))return;out.push(i)});
  box.innerHTML='<p class="meta">참고 항목 '+num(out.length)+'개</p>'+(out.length?'<ul class="rows">'+out.slice(0,refLimit).map(i=>i===refOpen?refDetail(i):refCard(i)).join('')+'</ul>'+(out.length>refLimit?'<button class="more" data-rmore="1">더 보기</button>':''):'<p class="empty">맞는 참고 항목이 없다.</p>')}
function refDetail(i){const r=R[i],docs=(r[7]||[]).map(id=>D.d[id]).filter(Boolean),grp=RO[r[9]]||[],ph=X.refphon[String(i)];
  return '<li class="refd"><div class="panel"><div class="rh"><strong class="hw">'+esc(r[1])+'</strong><span class="lab">'+esc(r[2])+'</span><button class="quiet" data-refopen="-1">접기</button></div>'+(ph?chainHTML(r[1],ph.ch,ph.p):'')+'<p>'+esc(r[3])+'</p>'+(r[4]?'<div class="morph">'+segment(r[4])+'</div>':'')+'<p class="dl">'+docs.map(d=>link(d[2],d[3]+' ‘'+d[0]+'’')).concat((r[8]||[]).map((u,j)=>link(u,r[10]&&j<2?(j?'근거 문항 해설':'근거 문제지'):'참고 자료'))).join(' ')+'</p>'+(r[10]?'<p class="meta">이 설명을 확인한 문항 '+esc(shortExam(E[Q[r[10]-1][1]])+' '+Q[r[10]-1][2]+'번')+'</p>':'')+(grp.length?'<p class="meta">연결된 출제 위치 '+num(grp.length)+'곳 (같은 뜻으로 쓰였는지는 미확인)</p><ul class="history">'+grp.slice(0,8).map(o=>{const q=Q[o[0]];return '<li>'+esc(shortExam(E[q[1]])+' '+q[2]+'번')+' · ‘'+esc(o[2])+'’ '+link(q[5],q[11]?'문제지 ZIP':'문제지')+'</li>'}).join('')+'</ul>':'')+'</div></li>'}

/* ---------- 오답 노트 ---------- */
function notes(){const due=[...V.filter(isDue).map(c=>c[0]),...OX.filter(x=>dueK(x.k)).map(x=>x.k)],conf=V.filter(c=>status(c)==='confused').sort(byFreq),oxc=OX.filter(x=>stK(x.k)==='confused'),memo=V.filter(c=>MEMO[c[0]]),flag=V.filter(c=>FLAG[c[0]]);
  let h='<div class="headrow"><h2>오답 노트</h2><span class="muted">헷갈린 카드·메모·이상해요 표시</span></div>';
  h+='<section class="panel"><div class="statgrid"><div><strong>'+num(due.length)+'</strong><small>오늘 복습</small></div><div><strong>'+num(conf.length)+'</strong><small>헷갈려요</small></div><div><strong>'+num(memo.length)+'</strong><small>메모</small></div><div><strong>'+num(flag.length)+'</strong><small>이상해요</small></div></div><div class="actions">'+(due.length?'<button class="primary" data-gostudy="due">오늘 복습 시작</button>':'')+(conf.length?'<button data-gostudy="confused">헷갈리는 카드만 풀기</button>':'')+'</div></section>';
  h+='<section class="cx-sec"><h3>헷갈리는 카드</h3>'+(conf.length?'<ul class="rows">'+conf.slice(0,60).map(row).join('')+'</ul>':'<p class="empty">아직 없다. 암기에서 ‘헷갈려요’를 고른 카드가 여기에 모인다.</p>')+'</section>';
  h+='<section class="cx-sec"><h3>헷갈리는 개념 문장</h3>'+(oxc.length?'<ul class="oxnote">'+oxc.map(x=>'<li><p>'+(x.t==='fix'?'<small>흔한 오해</small> ':'')+esc(x.s)+(x.t==='ox'?' <strong>'+(x.a?'O':'X')+'</strong>':'')+'</p><p class="muted">'+esc(x.w)+'</p><button class="link" data-cid="'+esc(CON[x.ci].id)+'">'+esc(CON[x.ci].t)+'</button></li>').join('')+'</ul>':'<p class="empty">아직 없다. 암기의 ‘개념 문장’에서 틀리거나 헷갈린 문장이 여기에 모인다.</p>')+'</section>';
  h+='<section class="cx-sec"><h3>메모한 카드</h3>'+(memo.length?'<ul class="rows">'+memo.map(c=>row(c).replace('</button></li>','<span class="memo-t">'+esc(MEMO[c[0]])+'</span></button></li>')).join('')+'</ul>':'<p class="empty">카드 상세에서 메모를 남기면 여기에 모인다.</p>')+'</section>';
  h+='<section class="cx-sec"><h3>이상해요 표시</h3>'+(flag.length?'<p class="meta">자동으로 만든 설명이라 틀린 카드가 섞여 있을 수 있다. 목록을 복사해 보내 주면 고칠 수 있다.</p><button data-copyflags="1">목록 복사</button><ul class="rows">'+flag.map(c=>row(c).replace('</button></li>',(FLAG[c[0]].why?'<span class="memo-t">'+esc(FLAG[c[0]].why)+'</span>':'')+'</button></li>')).join('')+'</ul>':'<p class="empty">이상한 카드를 보면 카드 상세에서 ‘이상해요 표시’를 누르자.</p>')+'</section>';
  h+='<section class="cx-sec"><h3>기록 관리</h3><p class="meta">학습 기록·메모·표시는 이 브라우저에만 저장된다. 다른 기기로 옮기려면 복사해 두었다가 붙여 넣자.</p><div class="actions"><button data-copyrec="1">기록 복사</button><button data-pasterec="1">기록 붙여넣기</button><label class="filebtn">파일에서 가져오기<input id="recFile" type="file" accept=".json,application/json"></label></div><div id="recBox"></div></section>';
  v.innerHTML=h;
  $('recFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>5e6){notice('파일이 너무 크다.');return}try{applyRecord(JSON.parse(await f.text()))}catch(x){notice('가져오기 실패: '+(x.message||'형식을 확인하자.'))}e.target.value=''}}
function recordObj(){return {format:'ko-grammar-study',version:2,exported:new Date().toISOString(),srs:SRS,memo:MEMO,flag:FLAG,concepts:CDONE}}
function applyRecord(o){if(!o||o.format!=='ko-grammar-study'||o.version!==2)throw Error('이 페이지에서 복사한 기록이 아니다.');let n=0;
  for(const [k,r] of Object.entries(o.srs||{}))if(validKey(k)&&okRec(r)&&(!SRS[k]||r.at>=SRS[k].at)){SRS[k]={s:r.s,lv:Math.max(0,Math.min(5,r.lv|0)),due:r.due,at:r.at,n:r.n|0};n++}
  for(const [k,t] of Object.entries(o.memo||{}))if(ids.has(k)&&typeof t==='string'&&t.trim()&&!MEMO[k]){MEMO[k]=t.slice(0,2000);n++}
  for(const [k,f] of Object.entries(o.flag||{}))if(ids.has(k)&&f&&!FLAG[k]){FLAG[k]={at:Number(f.at)||Date.now(),why:String(f.why||'').slice(0,300)};n++}
  for(const [k,t] of Object.entries(o.concepts||{}))if(conIdx.has(k)&&Number.isFinite(t)&&!CDONE[k]){CDONE[k]=t;n++}
  save(KEY.srs,SRS);save(KEY.memo,MEMO);save(KEY.flag,FLAG);save(KEY.con,{done:CDONE});notice('기록 '+num(n)+'개를 적용했다.');lead();if(tab==='notes')notes()}
async function copyText(t,label){try{await navigator.clipboard.writeText(t);notice(label+'을(를) 복사했다.')}catch(_){const b=$('recBox')||v;b.insertAdjacentHTML('afterbegin','<label class="memo">자동 복사가 막혀 있다. 아래 내용을 길게 눌러 복사하자.<textarea rows="5" readonly>'+esc(t)+'</textarea></label>')}}

/* ---------- 자료 정보 ---------- */
function info(){const s=D.stat;
  v.innerHTML='<div class="headrow"><h2>자료 정보</h2><span class="muted">조사 기준 2026. 12. 1.</span></div><section class="panel"><div class="statgrid">'+[[s.exams,'대표 원문 확보 시험'],[s.complete,'판본까지 조사 완료'],[s.incomplete,'일부 판본·듣기·전사 보류'],[s.raw,'원본 채록 위치'],[s.verified,'검증 완료 카드'],[G.length,'그중 문법 카드'],[VOC.length,'그중 어휘 카드'],[s.held,'문맥 확인이 남은 표기'],[R.length,'참고 문법 항목'],[Object.keys(X.phon).length,'변동 과정을 붙인 발음 카드']].map(([n,t])=>'<div><strong>'+num(n)+'</strong><small>'+t+'</small></div>').join('')+'</div>'+
  '<p class="meta">같은 문항에서 여러 번 나온 표기는 문항 빈도에 한 번만 셌다. 판본 사이의 동일 문항 여부가 미확정이면 빈도를 범위로 표시한다. 발음 카드의 변동 단계는 표기와 사전 발음을 대조해 자동으로 구했고, 결과가 사전 발음과 일치하는 것만 실었다. 개념 설명·예시·비교 학습의 판별 기준은 학습용으로 새로 쓴 것이다.</p></section>'+
  '<section class="panel"><h3>추가 조사가 필요한 시험 '+num((D.issues||[]).length)+'회</h3><ul class="plain">'+(D.issues||[]).map(x=>'<li><strong>'+esc(x.name)+'</strong><br><small>'+esc(x.reason)+'</small></li>').join('')+'</ul></section>';}

/* ---------- 이벤트 ---------- */
function handle(e){const b=e.target.closest('button');if(!b||b.disabled)return;const k=b.dataset;
  if(k.close){closeModal();return}
  if(k.open!==undefined){openCard(k.open);return}
  if(k.cid!==undefined){closeModal();cxOpen(k.cid);return}
  if(k.cback){cView=null;concept();setHash('concepts');return}
  if(k.cunit!==undefined){const s=document.getElementById('cxu-'+k.cunit);if(s)s.scrollIntoView({block:'start',behavior:'smooth'});return}
  if(k.cmore){cMore=!cMore;concept();return}
  if(k.cdone!==undefined){if(CDONE[k.cdone])delete CDONE[k.cdone];else CDONE[k.cdone]=Date.now();save(KEY.con,{done:CDONE});concept();lead();return}
  if(k.ox!==undefined){const p=k.ox.split(':');cOX[p[0]+':'+p[1]]=p[2]==='1';concept();return}
  if(k.cdrill!==undefined){cDrill.ans=Number(k.cdrill);concept();return}
  if(k.cdrillnext){const i=conIdx.get(cView),pool=drillPool(i).filter(c=>c[0]!==cDrill.id);if(pool.length)cDrill={id:pool[Math.floor(Math.random()*pool.length)][0],ans:null};concept();return}
  if(k.bcon!==undefined){closeModal();bCon=Number(k.bcon);if(bCon>=0){bUnit=CON[bCon].u==='V'?'V':'';bq=''}bLimit=30;openTab('browse');return}
  if(k.bunit!==undefined){bUnit=k.bunit;bCon=-1;bLimit=30;browse();return}
  if(k.bmore){bLimit+=30;browseResults();return}
  if(k.hmore){hLimit+=30;browseResults();return}
  if(k.refq!==undefined){refQ=k.refq;refCon=-1;refRaw='';refLimit=20;refOpen=-1;openTab('refs');return}
  if(k.refcon!==undefined){refCon=Number(k.refcon);refQ='';refRaw='';refLimit=20;refOpen=-1;openTab('refs');return}
  if(k.refraw!==undefined){refRaw=k.refraw;refQ='';refCon=-1;refLimit=20;refOpen=-1;closeModal();openTab('refs');return}
  if(k.refclear){refRaw='';refs();return}
  if(k.refopen!==undefined){const i=Number(k.refopen);if(tab!=='refs'){refQ=R[i]?R[i][1]:'';refCon=-1;refRaw='';refOpen=i;openTab('refs');return}refOpen=refOpen===i?-1:i;refResults();return}
  if(k.rmore){refLimit+=20;refResults();return}
  if(k.cmp!==undefined){cmpIndex=Number(k.cmp);closeModal();openTab('compare');return}
  if(k.aff!==undefined){affix=k.aff;closeModal();openTab('affix');return}
  if(k.occ){modalOcc=!modalOcc;openCard(modalIdx,true);return}
  if(k.rate!==undefined){const c=C[modalIdx];rateFrom(c[0],SRS[c[0]]?{...SRS[c[0]]}:null,k.rate==='1');openCard(modalIdx,true);return}
  if(k.flag){const c=C[modalIdx];if(FLAG[c[0]])delete FLAG[c[0]];else FLAG[c[0]]={at:Date.now(),why:''};save(KEY.flag,FLAG);openCard(modalIdx,true);return}
  if(k.gostudy!==undefined){const g=G.some(isDue),vo=VOC.some(isDue);sMode=g||vo||!OX.some(x=>dueK(x.k))?'ex':'ox';sUnit=sMode==='ex'&&!g&&vo?'V':'';sCon=-1;sDeck=k.gostudy;sTouched[sMode]=true;resetQueue();openTab('study');return}
  if(k.smode!==undefined){if(sMode!==k.smode){sMode=k.smode;sDeck='due';if(sOrder==='recent')sOrder='freq';resetQueue();study()}return}
  if(k.sdeck!==undefined){sDeck=k.sdeck;sTouched[sMode]=true;resetQueue();study();return}
  if(k.sunit!==undefined){sUnit=k.sunit;sCon=-1;resetQueue();study();return}
  if(k.zpick!==undefined){const c=C[ids.get(sQueue[sPos])],z=QZ[c[0]],t=z[3][Number(k.zpick)],ok=t===z[2];sAns={pick:t,ok};sRated=ok;rateFrom(c[0],sSnap,ok);studyCard();return}
  if(k.oxpick!==undefined){const x=OX[OXK.get(sQueue[sPos])],n=Number(k.oxpick),ok=(n===1)===x.a;sAns={pick:n,ok};sRated=ok;rateFrom(x.k,sSnap,ok);studyCard();return}
  if(k.rule!==undefined){const t=sSel||(sSel=new Set());if(t.has(k.rule))t.delete(k.rule);else t.add(k.rule);studyCard();return}
  if(k.check){const c=C[ids.get(sQueue[sPos])],truth=truthOf(X.phon[c[0]]),sel=sSel||new Set(),ok=sel.size===truth.size&&[...sel].every(r=>truth.has(r));sAns={sel:new Set(sel),ok};sRated=ok;rateFrom(c[0],sSnap,ok);studyCard();return}
  if(k.reveal){sAns={};studyCard();return}
  if(k.srate!==undefined){const ok=k.srate==='1';sRated=ok;rateFrom(sQueue[sPos],sSnap,ok);studyCard();return}
  if(k.snext){const cur=sQueue[sPos];sAns=null;sSnap=undefined;sRated=null;sSel=null;
    if(sDeck!=='all'&&!sFilter([cur],sDeck).length)sQueue.splice(sPos,1);else sPos++;
    if(sPos>=sQueue.length)sPos=0;studyCard();const q=$('scard');if(q&&q.getBoundingClientRect().top<0)q.scrollIntoView({block:'start'});return}
  if(k.copyflags){const t=V.filter(c=>FLAG[c[0]]).map(c=>[c[1],c[2],c[0],FLAG[c[0]].why].join(' | ')).join('\n');copyText(t,'이상해요 목록');return}
  if(k.copyrec){copyText(JSON.stringify(recordObj()),'학습 기록');return}
  if(k.pasterec){$('recBox').innerHTML='<label class="memo">복사해 둔 기록을 붙여 넣자<textarea id="recPaste" rows="5"></textarea></label><button class="primary" data-applyrec="1">적용</button>';return}
  if(k.applyrec){try{applyRecord(JSON.parse($('recPaste').value))}catch(x){notice('적용 실패: '+(x.message||'형식을 확인하자.'))}return}
}
document.addEventListener('click',e=>{if(e.target.closest('#view,#detailDialog,#lead'))handle(e)});
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{const n=b.dataset.tab;if(n==='concept'&&tab==='concept'&&cView){cView=null;setHash('concepts')}if(n==='refs'){refRaw='';refOpen=-1}openTab(n)});
$('infoBtn').onclick=()=>openTab('info');
navh();lead();if(!fromHash())openTab('concept',{keepScroll:true});navh();
})();
