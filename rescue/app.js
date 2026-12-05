(function () {
  "use strict";
  const BANK = window.RESCUE_BANK || [];
  const L = window.RESCUE_LEX || [];
  const KEY = "rescue2650:v1";

  // ---------------- storage ----------------
  let memStore = null;
  function loadDB() {
    try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch (e) { if (memStore) return memStore; }
    return {};
  }
  const DB = loadDB();
  DB.range = DB.range || [26, 50];
  DB.stats = DB.stats || {};
  DB.wrong = DB.wrong || [];
  DB.wrongAuto = DB.wrongAuto || [];
  DB.flags = DB.flags || [];
  DB.typeStats = DB.typeStats || {};
  DB.total = DB.total || [0, 0];
  DB.setup = DB.setup || {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { memStore = DB; } }

  // ---------------- utils ----------------
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const rnd = n => Math.floor(Math.random() * n);
  const pick = a => a[rnd(a.length)];
  function shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const snip = q => { const t = strip(String(q.body || "").replace(/<div class="bogi-h">.*?<\/div>/g, "")) || strip(q.stem); return esc(t.length > 80 ? t.slice(0, 80) + "…" : t); };
  const strip = h => String(h).replace(/<[^>]+>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
  const NUMS = ["①", "②", "③", "④", "⑤"];
  const KO = "ㄱㄴㄷㄹㅁㅂㅅㅇ";
  const EN = "abcdefgh";
  const inR = e => e.d >= DB.range[0] && e.d <= DB.range[1];
  const qInR = q => q.days.some(d => d >= DB.range[0] && d <= DB.range[1]);
  function toast(msg) { const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 1800); }

  function comboOptions(n, correct, sameSize) {
    const c = correct.slice().sort((a, b) => a - b);
    const key = s => s.join(",");
    const all = [];
    for (let mask = 1; mask < (1 << n); mask++) {
      const s = []; for (let i = 0; i < n; i++) if (mask & (1 << i)) s.push(i);
      if (sameSize && s.length !== c.length) continue;
      if (!sameSize && (s.length < Math.max(1, c.length - 1) || s.length > Math.min(n, c.length + 1))) continue;
      if (key(s) === key(c)) continue;
      const d = s.filter(x => !c.includes(x)).length + c.filter(x => !s.includes(x)).length;
      all.push({ s, d });
    }
    const near = shuffle(all.filter(o => o.d <= 2)), far = shuffle(all.filter(o => o.d > 2));
    const picked = near.slice(0, 3).concat(far.slice(0, 1));
    for (const o of near.slice(3).concat(far.slice(1))) { if (picked.length >= 4) break; picked.push(o); }
    const list = [c].concat(picked.slice(0, 4).map(o => o.s));
    list.sort((a, b) => a.length - b.length || a.join(",").localeCompare(b.join(","), "en", { numeric: true }));
    return { list, answer: list.findIndex(s => key(s) === key(c)) };
  }

  // ---------------- pen marks ----------------
  function penCircle(w, h, seed) {
    const cx = w / 2, cy = h / 2, rx = w / 2 - 3, ry = h / 2 - 3;
    const start = -2.3 + (seed % 7) * 0.12, N = 54, turns = 1.12;
    let d = "", len = 0, px = 0, py = 0;
    for (let k = 0; k <= N; k++) {
      const t = start + Math.PI * 2 * turns * k / N;
      const wob = 1 + 0.045 * Math.sin(3 * t + seed) + (k / N) * 0.07;
      const x = cx + rx * wob * Math.cos(t), y = cy + ry * wob * Math.sin(t);
      if (k) len += Math.hypot(x - px, y - py);
      d += (k ? " L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
      px = x; py = y;
    }
    return `<svg class="draw" viewBox="0 0 ${w} ${h}" style="color:var(--pen);--len:${Math.ceil(len)}" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  function penSlash(w, h) {
    const d = `M${w * 0.12} ${h * 0.86} Q${w * 0.45} ${h * 0.55} ${w * 0.9} ${h * 0.1}`;
    return `<svg class="draw" viewBox="0 0 ${w} ${h}" style="color:var(--pen);--len:${Math.ceil(Math.hypot(w, h) * 1.1)}" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`;
  }

  // ---------------- lexicon helpers for auto questions ----------------
  const normKo = t => t.replace(/\([^)]*\)|\[[^\]]*\]/g, "").replace(/[~\s.·]/g, "");
  const koCache = new Map();
  function koToks(e) { if (!koCache.has(e.i)) koCache.set(e.i, e.m.split(/[,;]/).map(normKo).filter(x => x.length >= 2)); return koCache.get(e.i); }
  function koOverlap(a, b) {
    for (const x of koToks(a)) for (const y of koToks(b)) {
      if (x === y) return true;
      const s = x.length <= y.length ? x : y, l = s === x ? y : x;
      if (s.length >= 2 && l.includes(s)) return true;
    }
    return false;
  }
  const enSet = e => new Set([e.w.toLowerCase()].concat(e.s.map(x => x.toLowerCase())));
  function compat(a, b) {
    if (a === b || a.w === b.w) return false;
    if (koOverlap(a, b)) return false;
    const A = enSet(a); for (const x of enSet(b)) if (A.has(x)) return false;
    if (a.a.map(x => x.toLowerCase()).includes(b.w.toLowerCase())) return false;
    if (b.a.map(x => x.toLowerCase()).includes(a.w.toLowerCase())) return false;
    return true;
  }
  const looks = e => (e.look || []).map(i => L[i]);
  const samePos = (e, n = 90) => shuffle(L.filter(x => x.p === e.p && x !== e)).slice(0, n);
  function pickSet(t, cands, k, extra) {
    const out = [], seen = new Set([t.i]);
    for (const c of cands) {
      if (out.length >= k) break;
      if (seen.has(c.i)) continue; seen.add(c.i);
      if (!compat(t, c) || out.some(o => !compat(o, c))) continue;
      if (extra && !extra(c)) continue;
      out.push(c);
    }
    return out;
  }
  function pickPairwise(pool, k, extra) {
    const out = [];
    for (const c of shuffle(pool)) { if (out.length >= k) break; if (out.some(o => !compat(o, c))) continue; if (extra && !extra(c)) continue; out.push(c); }
    return out;
  }
  const trapCands = t => shuffle(looks(t).slice(0, 6)).slice(0, 4).concat(samePos(t));
  const poolR = f => L.filter(e => inR(e) && (!f || f(e)));
  const eLine = (x, ok) => `<p class="${ok ? "" : "sub"}">${ok ? "✔ " : ""}<b>${esc(x.w)}</b> ${esc(x.m)} <span class="pos">Day ${x.d}</span></p>`;

  const AUTO = [
    ["meaning", "철자 → 뜻"], ["spelling", "뜻 → 철자"], ["def2word", "영영풀이 → 단어"], ["word2def", "단어 → 영영풀이"],
    ["syn", "유의어 고르기"], ["ant", "반의어 고르기"], ["wrongpair", "단어·뜻 연결 오류"], ["ox", "보기 O/X 조합"],
    ["synrows", "유의어 세 쌍 연결"], ["groups", "같은 뜻 묶음"], ["relation", "관계가 다른 쌍"], ["cross", "영영풀이 크로스워드"],
    ["particle", "숙어 빈칸(전치사)"], ["phrase", "숙어 뜻"],
  ];
  const AUTO_NAME = Object.fromEntries(AUTO);
  let autoSeq = 0;
  function mk(key, o) { return Object.assign({ id: "a" + Date.now().toString(36) + (autoSeq++), type: "auto:" + key, typeName: AUTO_NAME[key], group: "자동" }, o); }

  const GEN = {
    meaning(t) {
      t = t || pick(poolR());
      const ds = pickSet(t, trapCands(t), 4); if (ds.length < 4) return null;
      const o = shuffle([t].concat(ds));
      return mk("meaning", { stem: "다음 단어의 뜻으로 가장 적절한 것은?", body: `<div class="cue">${esc(t.w)}</div>`, options: o.map(x => esc(x.m)), answer: o.indexOf(t), explain: o.map(x => eLine(x, x === t)).join(""), words: [t.i] });
    },
    spelling(t) {
      t = t || pick(poolR());
      const ds = pickSet(t, trapCands(t), 4); if (ds.length < 4) return null;
      const o = shuffle([t].concat(ds));
      return mk("spelling", { stem: "다음 뜻을 가진 단어로 가장 적절한 것은?", body: `<div class="cue ko">${esc(t.m)}</div>`, options: o.map(x => esc(x.w)), answer: o.indexOf(t), explain: o.map(x => eLine(x, x === t)).join("") + `<p class="sub">철자가 비슷한 단어를 오답으로 넣었다.</p>`, words: [t.i] });
    },
    def2word(t) {
      t = t || pick(poolR(e => e.f));
      const ds = pickSet(t, trapCands(t), 4); if (ds.length < 4) return null;
      const o = shuffle([t].concat(ds));
      return mk("def2word", { stem: "다음 영영풀이에 해당하는 단어로 가장 적절한 것은?", body: `<div class="cue def">${esc(t.f)}</div>`, options: o.map(x => esc(x.w)), answer: o.indexOf(t), explain: o.map(x => eLine(x, x === t) + `<p class="sub">— ${esc(x.f)}</p>`).join(""), words: [t.i] });
    },
    word2def(t) {
      t = t || pick(poolR(e => e.f));
      const ds = pickSet(t, trapCands(t), 4, c => c.f); if (ds.length < 4) return null;
      const o = shuffle([t].concat(ds));
      return mk("word2def", { stem: "다음 단어의 영영풀이로 가장 적절한 것은?", body: `<div class="cue">${esc(t.w)}</div>`, options: o.map(x => esc(x.f)), answer: o.indexOf(t), explain: o.map(x => eLine(x, x === t) + `<p class="sub">— ${esc(x.f)}</p>`).join(""), words: [t.i] });
    },
    syn(t) {
      t = t || pick(poolR(e => e.s.length));
      if (!t.s.length) return null;
      const ans = pick(t.s);
      const tset = enSet(t);
      const opts = [{ txt: ans, rel: "syn", src: t }];
      const has = s => tset.has(s.toLowerCase()) || opts.some(o => o.txt.toLowerCase() === s.toLowerCase());
      if (t.a.length && Math.random() < 0.7) opts.push({ txt: pick(t.a), rel: "ant", src: t });
      for (const c of shuffle(looks(t).slice(0, 6))) { if (opts.length >= 4) break; if (!c.s.length || !compat(t, c)) continue; const s = pick(c.s); if (has(s)) continue; opts.push({ txt: s, rel: "look", src: c }); }
      for (const c of samePos(t)) { if (opts.length >= 5) break; if (!c.s.length || !compat(t, c)) continue; const s = pick(c.s); if (has(s)) continue; opts.push({ txt: s, rel: "other", src: c }); }
      if (opts.length < 5) return null;
      const o = shuffle(opts);
      const ex = `<p><b>${esc(t.w)}</b> ${esc(t.m)} — 유의어: ${esc(t.s.join(", "))}</p>` + o.filter(x => x.rel !== "syn").map(x => x.rel === "ant" ? `<p class="sub">${esc(x.txt)}: ${esc(t.w)}의 반의어</p>` : `<p class="sub">${esc(x.txt)}: ${esc(x.src.w)}(${esc(x.src.m)})의 유의어</p>`).join("");
      return mk("syn", { stem: "다음 단어와 의미가 가장 가까운 것은?", body: `<div class="cue">${esc(t.w)}</div>`, options: o.map(x => esc(x.txt)), answer: o.findIndex(x => x.rel === "syn"), explain: ex, words: [t.i] });
    },
    ant(t) {
      t = t || pick(poolR(e => e.a.length));
      if (!t.a.length) return null;
      const ans = pick(t.a);
      const bad = new Set(t.a.map(x => x.toLowerCase()).concat([t.w.toLowerCase()]));
      const opts = [{ txt: ans, rel: "ant" }];
      const has = s => bad.has(s.toLowerCase()) || opts.some(o => o.txt.toLowerCase() === s.toLowerCase());
      for (const s of shuffle(t.s).slice(0, 2)) if (!has(s)) opts.push({ txt: s, rel: "syn" });
      for (const c of trapCands(t)) {
        if (opts.length >= 5) break;
        if (!compat(t, c)) continue;
        const pool = c.s.concat(c.a); if (!pool.length) continue;
        const s = pick(pool); if (has(s)) continue;
        opts.push({ txt: s, rel: "other", src: c });
      }
      if (opts.length < 5) return null;
      const o = shuffle(opts);
      const ex = `<p><b>${esc(t.w)}</b> ${esc(t.m)} — 반의어: ${esc(t.a.join(", "))}</p>` + o.filter(x => x.rel !== "ant").map(x => x.rel === "syn" ? `<p class="sub">${esc(x.txt)}: ${esc(t.w)}의 유의어(함정)</p>` : `<p class="sub">${esc(x.txt)}: ${esc(x.src.w)}(${esc(x.src.m)})와 관련된 말</p>`).join("");
      return mk("ant", { stem: "다음 단어와 의미가 <u>반대인</u> 것은?", body: `<div class="cue">${esc(t.w)}</div>`, options: o.map(x => esc(x.txt)), answer: o.findIndex(x => x.rel === "ant"), explain: ex, words: [t.i] });
    },
    wrongpair() {
      const items = pickPairwise(poolR(), 5); if (items.length < 5) return null;
      const k = rnd(5), t = items[k];
      const swap = pickSet(t, trapCands(t), 1, c => !items.includes(c))[0]; if (!swap) return null;
      return mk("wrongpair", {
        stem: "다음 중 단어와 뜻의 연결이 옳지 <u>않은</u> 것은?", body: "",
        options: items.map((e, j) => `${esc(e.w)} – ${esc(j === k ? swap.m : e.m)}`), answer: k,
        explain: `<p><b>${esc(t.w)}</b>의 뜻은 ${esc(t.m)}이다. 제시된 뜻은 <b>${esc(swap.w)}</b>의 뜻이다.</p>` + items.filter(e => e !== t).map(e => eLine(e, false)).join(""),
        words: items.map(e => e.i),
      });
    },
    ox() {
      const ents = pickPairwise(poolR(), 5); if (ents.length < 5) return null;
      const nTrue = 2 + rnd(3);
      const truth = shuffle([0, 1, 2, 3, 4].map(i => i < nTrue));
      const st = [];
      for (let i = 0; i < 5; i++) { const s = stmt(ents[i], truth[i]); if (!s) return null; st.push(s); }
      const tIdx = truth.map((v, i) => v ? i : -1).filter(i => i >= 0);
      const { list, answer } = comboOptions(5, tIdx, false);
      return mk("ox", {
        stem: "다음 설명 중 옳은 것만을 &lt;보기&gt;에서 있는 대로 고른 것은?",
        body: `<div class="bogi"><div class="bogi-h">&lt;보 기&gt;</div>${st.map((s, i) => `<p class="li"><span class="lb">${KO[i]}.</span> ${s.txt}</p>`).join("")}</div>`,
        options: list.map(s => s.map(i => KO[i]).join(", ")), answer,
        explain: st.map((s, i) => `<p><b>${KO[i]} (${truth[i] ? "O" : "X"})</b> ${s.why}</p>`).join(""),
        words: ents.map(e => e.i),
      });
    },
    synrows() {
      const ents = pickPairwise(poolR(e => e.s.length), 15); if (ents.length < 15) return null;
      const ansRow = rnd(5);
      const rows = [0, 1, 2, 3, 4].map(r => ents.slice(r * 3, r * 3 + 3).map(e => ({ e, x: pick(e.s), ok: true })));
      for (let r = 0; r < 5; r++) {
        if (r === ansRow) continue;
        const j = rnd(3), p = rows[r][j];
        const f = falseSyn(p.e); if (!f) return null;
        p.x = f.x; p.ok = false; p.why = f.why;
      }
      return mk("synrows", {
        stem: "다음 중 단어와 그 유의어가 모두 올바르게 연결된 것은?", body: "",
        optHead: ["Word", "Synonym"], optRows: rows.map(row => row.map(p => [esc(p.e.w), esc(p.x)])),
        options: rows.map(row => row.map(p => p.e.w + " : " + p.x).join(" / ")), answer: ansRow,
        explain: rows.map((row, i) => row.filter(p => !p.ok).map(p => `<p><b>${NUMS[i]}</b> ${esc(p.e.w)} : ${esc(p.x)} ✗ — ${p.why}</p>`).join("")).join("") + `<p class="sub">${NUMS[ansRow]}의 세 쌍은 모두 유의어다.</p>`,
        words: ents.map(e => e.i),
      });
    },
    groups() {
      const ents = pickPairwise(poolR(e => e.s.length >= 2), 8); if (ents.length < 8) return null;
      const nF = 2 + rnd(3);
      const isF = shuffle([0, 1, 2, 3, 4, 5, 6, 7].map(i => i < nF));
      const gs = [];
      for (let i = 0; i < 8; i++) {
        const e = ents[i], s = shuffle(e.s);
        if (!isF[i]) { gs.push({ txt: [e.w, s[0], s[1]], ok: true }); continue; }
        const f = falseSyn(e); if (!f) return null;
        gs.push({ txt: [e.w, s[0], f.x], ok: false, why: f.why });
      }
      const bad = gs.map((g, i) => g.ok ? -1 : i).filter(i => i >= 0);
      const { list, answer } = comboOptions(8, bad, true);
      return mk("groups", {
        stem: "주어진 단어의 묶음 중 같은 뜻을 가진 단어로만 구성되지 <u>않은</u> 것을 모두 고른 것은?",
        body: `<div class="bogi"><div class="bogi-h">&lt;보 기&gt;</div>${gs.map((g, i) => `<p class="li"><span class="lb">${EN[i]}.</span> ${esc(g.txt.join(", "))}</p>`).join("")}</div>`,
        options: list.map(s => s.map(i => EN[i]).join(", ")), answer,
        explain: gs.map((g, i) => g.ok ? "" : `<p><b>${EN[i]}</b> ${esc(g.txt[2])} — ${g.why}</p>`).join("") + `<p class="sub">나머지 묶음은 모두 같은 뜻이다.</p>`,
        words: ents.map(e => e.i),
      });
    },
    relation() {
      const synMajor = Math.random() < 0.5;
      const antPool = poolR(e => e.a.length), synPool = poolR(e => e.s.length);
      const major = pickPairwise(synMajor ? synPool : antPool, 4); if (major.length < 4) return null;
      const odd = pickPairwise((synMajor ? antPool : synPool).filter(e => major.every(m => compat(m, e))), 1)[0]; if (!odd) return null;
      const pairs = major.map(e => ({ e, x: pick(synMajor ? e.s : e.a), rel: synMajor ? "유의" : "반의" }));
      const k = rnd(5);
      pairs.splice(k, 0, { e: odd, x: pick(synMajor ? odd.a : odd.s), rel: synMajor ? "반의" : "유의" });
      return mk("relation", {
        stem: "다음 중 두 단어의 관계가 나머지 넷과 <u>다른</u> 것은?", body: "",
        options: pairs.map(p => `${esc(p.e.w)} – ${esc(p.x)}`), answer: k,
        explain: pairs.map((p, i) => `<p class="${i === k ? "" : "sub"}"><b>${NUMS[i]}</b> ${esc(p.e.w)}(${esc(p.e.m)}) – ${esc(p.x)}: ${p.rel} 관계</p>`).join(""),
        words: pairs.map(p => p.e.i),
      });
    },
    cross() {
      for (let attempt = 0; attempt < 12; attempt++) {
        const target = pick(W5);
        const used = new Set(), clues = [];
        let ok = true;
        for (const ch of target) {
          const c = shuffle(poolR(e => /^[a-z]+$/.test(e.w) && e.w.length >= 4 && e.w.includes(ch) && !used.has(e.i) && e.f))[0];
          if (!c) { ok = false; break; }
          used.add(c.i);
          const pos = pick([...c.w].map((x, i) => x === ch ? i : -1).filter(i => i >= 0)) + 1;
          clues.push({ e: c, pos });
        }
        if (!ok) continue;
        const ham = w => [...w].filter((x, i) => x !== target[i]).length;
        let ds = shuffle(W5.filter(w => w !== target && w.length === target.length && ham(w) <= 2)).slice(0, 4);
        if (ds.length < 4) ds = ds.concat(shuffle(W5.filter(w => w !== target && !ds.includes(w) && w.length === target.length)).slice(0, 4 - ds.length));
        if (ds.length < 4) continue;
        const o = shuffle([target].concat(ds));
        const ord = n => ["첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째", "일곱째", "여덟째", "아홉째", "열째"][n - 1] || n + "번째";
        const CIRC = ["ⓐ", "ⓑ", "ⓒ", "ⓓ", "ⓔ", "ⓕ"];
        return mk("cross", {
          stem: "영영풀이 ⓐ~ⓔ에 해당하는 단어를 찾은 뒤, 각 단어에서 지정된 순서의 글자를 차례로 이으면 만들어지는 단어는?",
          body: `<div class="bogi"><div class="bogi-h">&lt;힌 트&gt;</div>${clues.map((c, i) => `<p class="li"><span class="lb">${CIRC[i]}</span> ${esc(c.e.f)} <span class="pos">[${c.e.w.length}글자 중 ${ord(c.pos)} 글자]</span></p>`).join("")}</div>`,
          options: o.map(esc), answer: o.indexOf(target),
          explain: clues.map((c, i) => `<p><b>${CIRC[i]}</b> ${esc(c.e.w)} (${esc(c.e.m)}) → ${ord(c.pos)} 글자 <b>${c.e.w[c.pos - 1]}</b></p>`).join("") + `<p class="key">${clues.map(c => c.e.w[c.pos - 1]).join(" + ")} = <b>${target}</b></p>`,
          words: clues.map(c => c.e.i),
        });
      }
      return null;
    },
    particle(t) {
      const PART = ["to", "of", "with", "for", "in", "on", "at", "from", "by", "into", "out", "up", "off", "down", "over", "away", "back", "apart", "behind", "about", "as"];
      t = t || pick(poolR(e => e.p === "p" && e.w.split(" ").some(x => PART.includes(x))));
      if (!t) return null;
      const toks = t.w.split(" ");
      const idx = toks.map((x, i) => PART.includes(x) ? i : -1).filter(i => i >= 0); if (!idx.length) return null;
      const k = pick(idx), ans = toks[k];
      const o = shuffle([ans].concat(shuffle(PART.filter(p => p !== ans)).slice(0, 4)));
      return mk("particle", {
        stem: "다음 숙어의 빈칸에 들어갈 말로 가장 적절한 것은?",
        body: `<div class="cue">${toks.map((x, i) => i === k ? '<span class="blank"></span>' : esc(x)).join(" ")}</div><div class="cue ko">${esc(t.m)}</div>`,
        options: o.map(esc), answer: o.indexOf(ans),
        explain: `<p><b>${esc(t.w)}</b> ${esc(t.m)} <span class="pos">Day ${t.d}</span></p><p class="sub">${esc(t.f)}</p>`,
        words: [t.i],
      });
    },
    phrase(t) {
      t = t || pick(poolR(e => e.p === "p"));
      const ds = pickSet(t, shuffle(looks(t)).concat(shuffle(L.filter(e => e.p === "p"))), 4); if (ds.length < 4) return null;
      const o = shuffle([t].concat(ds));
      return mk("phrase", { stem: "다음 숙어의 뜻으로 가장 적절한 것은?", body: `<div class="cue">${esc(t.w)}</div>`, options: o.map(x => esc(x.m)), answer: o.indexOf(t), explain: o.map(x => eLine(x, x === t)).join(""), words: [t.i] });
    },
  };

  function falseSyn(e) {
    if (e.a.length && Math.random() < 0.5) { const x = pick(e.a); return { x, why: `${esc(x)}는 ${esc(e.w)}의 반의어다.` }; }
    const c = pickSet(e, trapCands(e), 1, c => c.s.length)[0];
    if (c) { const x = pick(c.s); return { x, why: `${esc(x)}는 ${esc(c.w)}(${esc(c.m)})의 유의어다. ${esc(e.w)}의 유의어는 ${esc(e.s.join(", "))}.` }; }
    if (e.a.length) { const x = pick(e.a); return { x, why: `${esc(x)}는 ${esc(e.w)}의 반의어다.` }; }
    return null;
  }
  function stmt(e, tf) {
    const kinds = ["def", "ko"];
    if (e.s.length) kinds.push("syn", "syn");
    if (e.a.length && e.s.length) kinds.push("ant");
    const k = pick(kinds);
    const w = esc(e.w);
    if (k === "syn") {
      if (tf) { const x = pick(e.s); return { txt: `The synonym of “${w}” is “${esc(x)}.”`, why: `${w}의 유의어: ${esc(e.s.join(", "))}` }; }
      const f = falseSyn(e); if (!f) return null;
      return { txt: `The synonym of “${w}” is “${esc(f.x)}.”`, why: f.why };
    }
    if (k === "ant") {
      if (tf) { const x = pick(e.a); return { txt: `The antonym of “${w}” is “${esc(x)}.”`, why: `${w} ↔ ${esc(e.a.join(", "))}` }; }
      const x = pick(e.s); return { txt: `The antonym of “${w}” is “${esc(x)}.”`, why: `${esc(x)}는 ${w}의 유의어다. 반의어는 ${esc(e.a.join(", ") || "-")}.` };
    }
    const c = tf ? null : pickSet(e, trapCands(e), 1, c => c.f)[0];
    if (!tf && !c) return null;
    if (k === "def") return { txt: `“${w}” means “${esc(tf ? e.f : c.f)}.”`, why: tf ? `${w}: ${esc(e.m)}` : `제시된 풀이는 ${esc(c.w)}(${esc(c.m)})의 뜻이다. ${w}는 ${esc(e.m)}.` };
    return { txt: `‘${w}’의 뜻은 ‘${esc(tf ? e.m : c.m)}’이다.`, why: tf ? `${w}: ${esc(e.m)}` : `제시된 뜻은 ${esc(c.w)}의 뜻이다. ${w}는 ${esc(e.m)}.` };
  }

  const W5 = "heart brain storm plant smile clean dream light stone water earth ocean river music peace train cloud grace trust faith shine bread chair table house horse mouse apple grape lemon melon piano tiger eagle whale snake beach coast field frame glass green honey magic metal money night north paint paper phone place power radio sharp sheep shirt sleep smart sound space spice sport start steam steel sugar sweet teeth thing toast touch tower voice watch wheel white world dance flame flour ghost globe heavy candy story stork store stamp stair stare share shore score scare spare spark spare sport short shout south mouth month youth truth tooth booth bloom broom brown crown clown cream dread drama drain grain train trail trial tribe bride pride price prize prime crime cream steam stamp swamp sweep sleep sheet shelf smell spell spill still chill child chain charm chart chase cheap cheat check cheer chess chest clock flock frost front fruit grand grant grass great green greet grind group guard guest guide habit harsh haste hatch heard hears heats hello hobby hotel human humor ideal image inner input judge juice knife knock label laugh layer learn least leave lever limit lunch magic major maker march match mayor medal mercy minor model moral motor mount nerve noise novel nurse offer often olive order other owner panel party pasta patch pause pearl pedal phase photo pilot pitch plane plate point pound press pride proof proud queen quick quiet quilt quote raise range rapid ratio reach ready relax reply rider ridge right rival roast robot rough round route royal salad sauce scale scene scope seven shade shake shape shelf shift shock skill skirt slide slope smoke snack solar solid solve spend split sport squad staff stage stake steal stick stock stone stool storm stove straw strip study style sugar sunny super swing sword taste teach thick thief thumb tight timer title topic total trace track trade treat trend truck tulip twist uncle union upper usual valid value video visit vital vivid vocal waste wheat while whole woman worry worth wound write yield young zebra".split(" ").filter((w, i, a) => /^[a-z]{5}$/.test(w) && a.indexOf(w) === i);

  function genAuto(keys, target) {
    for (let k = 0; k < 30; k++) {
      const key = pick(keys);
      const fn = GEN[key];
      let q = null;
      try { q = target ? (fn.length ? fn(target) : null) : fn(); } catch (e) { q = null; }
      if (q && q.options.length === 5 && new Set(q.options).size === 5) return q;
    }
    return null;
  }

  // ---------------- bank helpers ----------------
  const BANK_TYPES = [];
  BANK.forEach(q => { if (!BANK_TYPES.find(t => t.type === q.type)) BANK_TYPES.push({ type: q.type, name: q.typeName, group: q.group }); });
  const byId = Object.fromEntries(BANK.map(q => [q.id, q]));
  const bankInRange = types => BANK.filter(q => qInR(q) && (!types || types.includes(q.type)));

  // ---------------- state ----------------
  const S = { view: "home", params: {}, sess: null, timer: null };
  const app = document.getElementById("app");

  function go(view, params) {
    S.view = view; S.params = params || {};
    if (S.timer) { clearInterval(S.timer); S.timer = null; }
    render();
    window.scrollTo(0, 0);
  }
  function render() {
    if (S.timer) { clearInterval(S.timer); S.timer = null; }
    const html = VIEWS[S.view](S.params);
    app.innerHTML = html;
    if (S.view === "quiz") afterQuizRender();
  }

  // ---------------- views ----------------
  const VIEWS = {};

  VIEWS.home = function () {
    const nBank = bankInRange().length;
    const nWords = L.filter(inR).length;
    const days = []; for (let d = 26; d <= 50; d++) days.push(d);
    const sel = (name, v) => `<select data-ch="${name}" aria-label="${name === "from" ? "시작 Day" : "끝 Day"}">${days.map(d => `<option ${d === v ? "selected" : ""}>${d}</option>`).join("")}</select>`;
    const nWrong = DB.wrong.length + DB.wrongAuto.length;
    const ts = Object.entries(DB.typeStats).filter(([k, v]) => v[0] + v[1] >= 3).map(([k, v]) => [k, v[0] / (v[0] + v[1]), v[0] + v[1]]).sort((a, b) => a[1] - b[1]).slice(0, 4);
    const acc = DB.total[0] + DB.total[1] ? Math.round(100 * DB.total[0] / (DB.total[0] + DB.total[1])) : null;
    return `
<header>
  <p class="paper-top">2026학년도 2학기 영어 단어 시험 대비</p>
  <h1 class="title">단어 변형 문제</h1>
  <p class="subtitle">EBS 수능 5개년 영단어 RESCUE, Day 26~50</p>
  <div class="infobox">
    <p class="paren">시험 범위: Day ( ${sel("from", DB.range[0])} ) ~ ( ${sel("to", DB.range[1])} )</p>
    <p>범위 안 단어: ( <span class="num">${nWords}</span> )개</p>
    <p>기출 변형 문항: ( <span class="num">${nBank}</span> )개</p>
    <p>자동 생성 문항: 범위 안 단어로 끝없이</p>
    <p class="note">문항 유형은 각 문항 뒤 [ ] 안에 있습니다.</p>
  </div>
</header>
<nav class="modes" aria-label="풀이 방식">
  <button class="mode" data-act="setup" data-src="bank"><span class="m-title">기출 변형 연습</span><span class="m-desc">세 번의 정기시험에 나온 어휘 유형과 신유형 17가지 중에서 골라 푼다. 한 문항씩 바로 채점한다.</span></button>
  <button class="mode" data-act="mock"><span class="m-title">실전 모의 20문항</span><span class="m-desc">여러 유형을 섞은 20문항을 시간을 재며 끝까지 풀고, 마지막에 한꺼번에 채점한다.</span></button>
  <button class="mode" data-act="setup" data-src="auto"><span class="m-title">자동 생성 문제</span><span class="m-desc">영영풀이, 유의어·반의어, 보기 O/X 조합, 크로스워드 등 14가지 유형이 범위 안 단어로 계속 만들어진다.</span></button>
  <button class="mode" data-act="notes"><span class="m-title">오답 노트${nWrong ? `<span class="count">${nWrong}</span>` : ""}</span><span class="m-desc">틀린 문제를 모아 다시 푼다. 다시 맞히면 노트에서 빠진다.</span></button>
  <button class="mode" data-act="words"><span class="m-title">단어장</span><span class="m-desc">Day별 뜻, 영영풀이, 유의어를 보고, 그 단어가 나오는 문제만 골라 푼다.</span></button>
</nav>
<section class="record">
  <h2>내 기록</h2>
  ${acc === null ? `<p>아직 푼 문항이 없다.</p>` : `<p>지금까지 ${DB.total[0] + DB.total[1]}문항을 풀었고 정답률은 ${acc}%이다.</p>`}
  ${ts.length ? `<p>정답률이 낮은 유형</p><ul class="weak">${ts.map(t => `<li><span>${esc(t[0])}</span><span>${Math.round(t[1] * 100)}% (${t[2]}문항)</span></li>`).join("")}</ul>` : ""}
</section>`;
  };

  VIEWS.setup = function (p) {
    if (p.src === "bank") {
      const saved = DB.setup.bankTypes || BANK_TYPES.map(t => t.type);
      const groups = [["기출", "정기시험에 나온 유형"], ["신유형", "아직 안 나왔지만 나올 수 있는 유형"]];
      const counts = {}; bankInRange().forEach(q => counts[q.type] = (counts[q.type] || 0) + 1);
      return `
<div class="bar"><h1>기출 변형 연습</h1><button class="link" data-act="home">처음으로</button></div>
<p class="lede">Day ${DB.range[0]}~${DB.range[1]} 범위의 단어가 들어간 문항만 나온다.</p>
${groups.map(([g, d]) => `<p class="group-h">${g}<span>${d}</span></p><div class="chips">${BANK_TYPES.filter(t => t.group === g).map(t => `<button class="chip" data-act="chip" data-v="${t.type}" aria-pressed="${saved.includes(t.type)}">${esc(t.name)}<small>${counts[t.type] || 0}</small></button>`).join("")}</div>`).join("")}
<div class="row"><button class="link" data-act="chipall" data-on="1">모두 선택</button><button class="link" data-act="chipall" data-on="0">모두 해제</button></div>
<p class="group-h">문항 수</p>
<div class="chips" data-radio="n">${[10, 20, 40, 0].map(n => `<button class="chip" data-act="radio" data-v="${n}" aria-pressed="${(DB.setup.bankN ?? 20) === n}">${n ? n + "문항" : "전부"}</button>`).join("")}</div>
<p class="group-h">순서</p>
<div class="chips" data-radio="ord">${[["rand", "무작위"], ["new", "안 푼 문항 먼저"], ["weak", "틀린 문항 먼저"]].map(([v, t]) => `<button class="chip" data-act="radio" data-v="${v}" aria-pressed="${(DB.setup.bankOrd || "rand") === v}">${t}</button>`).join("")}</div>
<div class="row" style="margin-top:22px"><button class="primary" data-act="startbank">풀기 시작</button></div>`;
    }
    const saved = DB.setup.autoTypes || AUTO.map(a => a[0]);
    return `
<div class="bar"><h1>자동 생성 문제</h1><button class="link" data-act="home">처음으로</button></div>
<p class="lede">Day ${DB.range[0]}~${DB.range[1]}의 단어 ${L.filter(inR).length}개로 매번 새 문항을 만든다. 오답 선택지는 철자가 비슷한 단어와 반의어로 채운다.</p>
<div class="chips">${AUTO.map(([k, n]) => `<button class="chip" data-act="chip" data-v="${k}" aria-pressed="${saved.includes(k)}">${n}</button>`).join("")}</div>
<div class="row"><button class="link" data-act="chipall" data-on="1">모두 선택</button><button class="link" data-act="chipall" data-on="0">모두 해제</button></div>
<p class="group-h">문항 수</p>
<div class="chips" data-radio="n">${[10, 20, 50, 0].map(n => `<button class="chip" data-act="radio" data-v="${n}" aria-pressed="${(DB.setup.autoN ?? 20) === n}">${n ? n + "문항" : "끝없이"}</button>`).join("")}</div>
<div class="row" style="margin-top:22px"><button class="primary" data-act="startauto">풀기 시작</button></div>`;
  };

  function optInner(q, i) {
    if (q.optRows) return `<span class="pairs">${q.optRows[i].map(p => `<span>${p[0]} : ${p[1]}</span>`).join("")}</span>`;
    if (q.optCols) return `<span class="otab" style="--cols:${q.optCols[i].length}">${q.optCols[i].map(c => `<span>${c}</span>`).join("")}</span>`;
    return q.options[i];
  }

  VIEWS.quiz = function () {
    const ss = S.sess, q = ss.items[ss.i], n = ss.items.length;
    const picked = ss.picks[ss.i];
    const graded = ss.graded[ss.i];
    const marks = ss.items.map((_, j) => {
      let c = "";
      if (j === ss.i) c = "cur";
      else if (ss.graded[j] && ss.mode !== "mock") c = ss.picks[j] === ss.items[j].answer ? "ok" : "ng";
      else if (ss.graded[j]) c = ss.picks[j] === ss.items[j].answer ? "ok" : "ng";
      else if (ss.picks[j] != null) c = "done";
      return `<button class="${c}" data-act="jump" data-i="${j}" aria-label="${j + 1}번 문항"></button>`;
    }).join("");
    const isLast = ss.i === n - 1 && !ss.infinite;
    const inWrong = q.type.startsWith("auto:") ? DB.wrongAuto.some(x => x.id === q.id) : DB.wrong.includes(q.id);
    const flagged = DB.flags.includes(q.id);
    let action;
    if (ss.mode === "mock" && !ss.finished) {
      action = `${ss.i > 0 ? `<button class="secondary" data-act="prev">이전</button>` : ""}${isLast ? `<button class="primary" data-act="submitmock">답안 제출</button>` : `<button class="primary" data-act="next">다음 문항</button>`}`;
    } else if (!graded) {
      action = `<button class="primary" data-act="grade" ${picked == null ? "disabled" : ""}>채점하기</button>`;
    } else {
      action = `${ss.mode === "review" && ss.i > 0 ? `<button class="secondary" data-act="prev">이전</button>` : ""}${isLast ? `<button class="primary" data-act="finish">${ss.mode === "review" ? "결과로 돌아가기" : "결과 보기"}</button>` : `<button class="primary" data-act="next">다음 문항</button>`}`;
    }
    const head = q.optRows ? `<p class="pos" style="margin:12px 0 0 2.4em">(Word : ${q.optHead[1]})</p>` : q.optCols ? `<div class="ohead" style="--cols:${q.optHead.length}">${q.optHead.map(h => `<span>${h}</span>`).join("")}</div>` : "";
    const ok = graded && picked === q.answer;
    return `
<div class="qtop">
  <div class="marks">${marks}</div>
  <div class="qmeta"><span>${ss.i + 1} / ${ss.infinite ? "∞" : n}${ss.mode === "mock" ? ` <span class="timer" id="timer"></span>` : ""}</span><button class="link" data-act="quit">${ss.mode === "review" ? "결과로" : "그만 풀기"}</button></div>
</div>
<article class="q" aria-live="polite">
  <div class="qhead"><span class="qno">${ss.i + 1}.${graded ? (ok ? penCircle(52, 52, ss.i + 3) : penSlash(52, 52)) : ""}</span><p class="stem">${q.stem} <span class="qtype">[${esc(q.typeName)}]</span></p></div>
  <div class="qbody">${q.body}</div>
  ${head}
  <ol class="opts">${q.options.map((_, i) => {
      const mine = picked === i;
      let ink = "";
      if (graded && i === q.answer) ink = `<span class="ink">${penCircle(44, 50, i + ss.i)}</span>`;
      else if (graded && mine) ink = `<span class="ink">${penSlash(44, 50)}</span>`;
      return `<li><button class="opt" data-act="pick" data-i="${i}" aria-pressed="${mine}" ${graded ? "disabled" : ""} aria-label="${i + 1}번 선택지"><span class="bubble">${i + 1}</span>${ink}<span class="otext">${optInner(q, i)}</span></button></li>`;
    }).join("")}</ol>
  ${graded ? `<section class="explain"><p class="verdict">${ok ? "정답" : picked == null ? "답 안 함, 정답 " + NUMS[q.answer] : "정답은 " + NUMS[q.answer]}</p>${q.explain}</section>` : ""}
  <div class="qtools">
    ${graded ? `<span class="pos">${inWrong ? "오답 노트에 있음" : ""}</span>` : ""}
    <button class="link" data-act="flag" aria-pressed="${flagged}">${flagged ? "이상해요 표시됨" : "문제가 이상해요"}</button>
  </div>
  <p class="src">${q.type.startsWith("auto:") ? "자동 생성 문항" : "문항 번호 " + q.id + ", Day " + q.days.join(", ")}</p>
</article>
<div class="actionbar"><div class="in">${action}</div></div>`;
  };

  function afterQuizRender() {
    const ss = S.sess;
    if (ss.mode === "mock" && !ss.finished) {
      const el = document.getElementById("timer");
      const tick = () => { if (!el) return; const s = Math.floor((Date.now() - ss.start) / 1000); el.textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
      tick(); S.timer = setInterval(tick, 1000);
    }
  }

  VIEWS.result = function () {
    const ss = S.sess;
    const idx = ss.items.map((_, i) => i).filter(i => ss.graded[i]);
    const right = idx.filter(i => ss.picks[i] === ss.items[i].answer).length;
    const total = idx.length;
    const score = ss.mode === "mock" ? Math.round(100 * right / ss.items.length) : null;
    const el = ss.end ? Math.floor((ss.end - ss.start) / 1000) : null;
    return `
<div class="bar"><h1>${ss.mode === "mock" ? "실전 모의 채점" : "채점 결과"}</h1><button class="link" data-act="home">처음으로</button></div>
<div class="score-wrap">${penCircle(190, 130, 5)}<div class="score">${score !== null ? score : right}<small>${score !== null ? "점" : "/" + total}</small></div></div>
<p class="score-cap">${total}문항 중 ${right}문항 정답${el !== null ? `, 걸린 시간 ${Math.floor(el / 60)}분 ${el % 60}초` : ""}</p>
<ol class="rlist">${ss.items.map((q, i) => {
      if (!ss.graded[i]) return "";
      const ok = ss.picks[i] === q.answer;
      return `<li><button data-act="review" data-i="${i}"><span>${i + 1}.</span><span><span class="t">[${esc(q.typeName)}]</span><span class="sn">${snip(q)}</span></span><span class="rmark">${ok ? "○" : "/"}</span></button></li>`;
    }).join("")}</ol>
<div class="row" style="margin-top:20px">
  ${idx.some(i => ss.picks[i] !== ss.items[i].answer) ? `<button class="primary" data-act="retrywrong">틀린 것만 다시 풀기</button>` : ""}
  <button class="secondary" data-act="again">같은 방식으로 새로 풀기</button>
</div>`;
  };

  VIEWS.notes = function () {
    const items = DB.wrong.map(id => byId[id]).filter(Boolean).concat(DB.wrongAuto);
    const flags = DB.flags;
    return `
<div class="bar"><h1>오답 노트</h1><button class="link" data-act="home">처음으로</button></div>
<p class="lede">틀린 문항이 쌓인다. 다시 풀어서 맞히면 노트에서 빠진다.</p>
${items.length ? `<div class="row"><button class="primary" data-act="retrynotes">${items.length}문항 다시 풀기</button></div>
<ol class="rlist">${items.map((q, i) => `<li><button data-act="noteone" data-id="${esc(q.id)}"><span>${i + 1}.</span><span><span class="t">[${esc(q.typeName)}]${q.days ? " Day " + q.days.join(", ") : ""}</span><span class="sn">${snip(q)}</span></span><span class="rmark">/</span></button></li>`).join("")}</ol>` : `<p class="empty">아직 틀린 문항이 없다. 기출 변형 연습이나 실전 모의에서 틀린 문항이 여기에 모인다.</p>`}
<p class="group-h" style="margin-top:28px">이상해요 표시한 문항<span>${flags.length}개</span></p>
${flags.length ? `<p class="lede" style="margin:4px 0 8px">번호를 복사해 두었다가 문항을 고칠 때 쓴다.</p><p>${flags.map(esc).join(", ")}</p><div class="row"><button class="secondary" data-act="copyflags">번호 복사</button><button class="link" data-act="clearflags">표시 모두 지우기</button></div>` : `<p class="empty">표시한 문항이 없다.</p>`}
<p class="group-h" style="margin-top:28px">기록</p>
<div class="row"><button class="link" data-act="reset" data-step="0">학습 기록 모두 지우기</button></div>`;
  };

  VIEWS.words = function (p) {
    const day = p.day || DB.range[0];
    const qtxt = (p.q || "").trim().toLowerCase();
    const days = []; for (let d = 26; d <= 50; d++) days.push(d);
    let list = qtxt ? L.filter(e => e.w.toLowerCase().includes(qtxt) || e.m.includes(qtxt) || e.s.some(s => s.toLowerCase().includes(qtxt))) : L.filter(e => e.d === day);
    const hl = s => qtxt ? esc(s).replace(new RegExp(qtxt.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), m => `<mark>${m}</mark>`) : esc(s);
    const open = p.open;
    return `
<div class="bar"><h1>단어장</h1><button class="link" data-act="home">처음으로</button></div>
<input class="search" type="search" placeholder="단어, 뜻, 유의어로 찾기" value="${esc(p.q || "")}" data-ch="wq" aria-label="단어 찾기">
${qtxt ? "" : `<div class="chips" style="margin-top:12px">${days.map(d => `<button class="chip" data-act="wday" data-v="${d}" aria-pressed="${d === day}">${d}</button>`).join("")}</div>`}
<div class="dayhead"><span>${qtxt ? `찾은 단어 ${list.length}개` : `Day ${day}`}</span>${qtxt ? "" : `<button class="link" data-act="dayquiz" data-v="${day}">Day ${day} 문제 풀기</button>`}</div>
<ul class="wlist">${list.map(e => {
      const nq = BANK.filter(q => q.words.includes(e.i)).length;
      return `<li><button class="wrow" data-act="wopen" data-i="${e.i}" aria-expanded="${open === e.i}"><span class="n">${qtxt ? e.d + "-" : ""}${e.n}</span><span class="w">${hl(e.w)}</span><span>${hl(e.m)}</span></button>${open === e.i ? `<div class="wdetail"><p><i>${esc(e.f)}</i></p>${e.s.length ? `<p>유의어: ${esc(e.s.join(", "))}</p>` : ""}${e.a.length ? `<p>반의어: ${esc(e.a.join(", "))}</p>` : ""}<p>철자가 비슷한 단어: ${esc((e.look || []).slice(0, 4).map(i => L[i].w).join(", "))}</p><div class="row"><button class="secondary" data-act="wordquiz" data-i="${e.i}">이 단어 문제 풀기 (기출 변형 ${nq}개 + 자동)</button></div></div>` : ""}</li>`;
    }).join("")}</ul>`;
  };

  // ---------------- sessions ----------------
  function startSession(items, mode, extra) {
    S.sess = Object.assign({ items, i: 0, picks: [], graded: [], mode, start: Date.now(), finished: false }, extra || {});
    go("quiz");
  }
  function orderBank(qs, ord) {
    if (ord === "new") return shuffle(qs).sort((a, b) => (DB.stats[a.id] ? 1 : 0) - (DB.stats[b.id] ? 1 : 0));
    if (ord === "weak") return shuffle(qs).sort((a, b) => wrongRate(b) - wrongRate(a));
    return shuffle(qs);
  }
  function wrongRate(q) { const s = DB.stats[q.id]; if (!s) return 0.5; return s[1] / (s[0] + s[1]); }
  function balanced(qs, n) {
    const by = {}; qs.forEach(q => (by[q.type] = by[q.type] || []).push(q));
    Object.keys(by).forEach(k => by[k] = shuffle(by[k]));
    const out = []; const keys = shuffle(Object.keys(by));
    while (out.length < n && keys.some(k => by[k].length)) for (const k of keys) { if (out.length >= n) break; if (by[k].length) out.push(by[k].shift()); }
    return out;
  }
  function startBank() {
    const types = DB.setup.bankTypes || BANK_TYPES.map(t => t.type);
    let qs = bankInRange(types);
    if (!qs.length) { toast("고른 유형과 범위에 맞는 문항이 없다."); return; }
    const n = DB.setup.bankN ?? 20;
    const ord = DB.setup.bankOrd || "rand";
    qs = ord === "rand" ? balanced(qs, n || qs.length) : orderBank(qs, ord).slice(0, n || qs.length);
    if (ord === "rand") qs = shuffle(qs);
    startSession(qs, "practice", { src: "bank" });
  }
  function startAuto() {
    const keys = DB.setup.autoTypes || AUTO.map(a => a[0]);
    if (!keys.length) { toast("유형을 하나 이상 고른다."); return; }
    const n = DB.setup.autoN ?? 20;
    const items = [];
    for (let i = 0; i < (n || 5); i++) { const q = genAuto(keys); if (q) items.push(q); }
    if (!items.length) { toast("이 범위로는 문항을 만들 수 없다. 범위를 넓힌다."); return; }
    startSession(items, "practice", { src: "auto", infinite: !n, autoKeys: keys });
  }
  function startMock() {
    const plan = [["judge", 2], ["unused", 2], ["usage", 2], ["context", 2], ["replace", 1], ["synrows", 1], ["groups", 1], ["cross", 1], ["common", 1], ["poly", 1], ["box", 1], ["syn1", 1], ["blank", 1], ["imean", 1]];
    const pool = bankInRange();
    const used = new Set(), items = [];
    for (const [t, k] of plan) for (const q of shuffle(pool.filter(q => q.type === t)).slice(0, k)) { items.push(q); used.add(q.id); }
    const rest = shuffle(pool.filter(q => !used.has(q.id) && ["prefix", "deriv", "spell"].includes(q.type)));
    if (rest.length) items.push(rest[0]);
    while (items.length < 20) { const q = genAuto(["ox", "synrows", "groups", "cross", "word2def", "syn"]); if (!q) break; items.push(q); }
    startSession(shuffle(items).slice(0, 20), "mock", { src: "mock" });
  }

  function record(q, ok) {
    DB.total[ok ? 0 : 1]++;
    const ts = DB.typeStats[q.typeName] = DB.typeStats[q.typeName] || [0, 0]; ts[ok ? 0 : 1]++;
    const isAuto = q.type.startsWith("auto:");
    if (!isAuto) { const s = DB.stats[q.id] = DB.stats[q.id] || [0, 0]; s[ok ? 0 : 1]++; }
    if (ok) {
      if (isAuto) DB.wrongAuto = DB.wrongAuto.filter(x => x.id !== q.id);
      else DB.wrong = DB.wrong.filter(x => x !== q.id);
    } else {
      if (isAuto) { if (!DB.wrongAuto.some(x => x.id === q.id)) { DB.wrongAuto.push(q); if (DB.wrongAuto.length > 300) DB.wrongAuto.shift(); } }
      else if (!DB.wrong.includes(q.id)) DB.wrong.push(q.id);
    }
    save();
  }
  function gradeCurrent() {
    const ss = S.sess, i = ss.i, q = ss.items[i];
    if (ss.graded[i] || ss.picks[i] == null) return;
    ss.graded[i] = true;
    record(q, ss.picks[i] === q.answer);
    render();
    const ex = document.querySelector(".explain"); if (ex) ex.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
  }
  function nextQ() {
    const ss = S.sess;
    if (ss.infinite && ss.i === ss.items.length - 1) { const q = genAuto(ss.autoKeys); if (q) ss.items.push(q); }
    if (ss.i < ss.items.length - 1) { ss.i++; render(); window.scrollTo(0, 0); }
  }
  function finish() {
    const ss = S.sess; ss.end = ss.end || Date.now();
    go("result");
  }

  // ---------------- events ----------------
  const ACT = {
    home: () => go("home"),
    setup: el => go("setup", { src: el.dataset.src }),
    mock: () => startMock(),
    notes: () => go("notes"),
    words: () => go("words", { day: DB.range[0] }),
    chip(el) {
      const on = el.getAttribute("aria-pressed") !== "true";
      el.setAttribute("aria-pressed", on);
      saveChips();
    },
    chipall(el) {
      document.querySelectorAll('.chip[data-act="chip"]').forEach(c => c.setAttribute("aria-pressed", el.dataset.on === "1"));
      saveChips();
    },
    radio(el) {
      const box = el.closest("[data-radio]");
      box.querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", c === el));
      const k = box.dataset.radio, v = el.dataset.v, src = S.params.src;
      if (k === "n") DB.setup[src === "bank" ? "bankN" : "autoN"] = +v;
      if (k === "ord") DB.setup.bankOrd = v;
      save();
    },
    startbank: () => startBank(),
    startauto: () => startAuto(),
    pick(el) {
      const ss = S.sess; if (ss.graded[ss.i]) return;
      const i = +el.dataset.i;
      ss.picks[ss.i] = ss.picks[ss.i] === i && ss.mode === "mock" ? null : i;
      render();
    },
    grade: () => gradeCurrent(),
    next() {
      const ss = S.sess;
      if (ss.mode !== "mock" && !ss.graded[ss.i]) return;
      nextQ();
    },
    prev() { const ss = S.sess; if (ss.i > 0) { ss.i--; render(); window.scrollTo(0, 0); } },
    jump(el) { const ss = S.sess; ss.i = +el.dataset.i; render(); window.scrollTo(0, 0); },
    submitmock() {
      const ss = S.sess;
      const blank = ss.items.filter((_, i) => ss.picks[i] == null).length;
      if (blank && !ss.confirmBlank) { ss.confirmBlank = true; toast(`${blank}문항이 비어 있다. 한 번 더 누르면 제출한다.`); return; }
      ss.items.forEach((q, i) => { ss.graded[i] = true; record(q, ss.picks[i] === q.answer); });
      ss.finished = true; ss.end = Date.now();
      go("result");
    },
    finish: () => finish(),
    quit() {
      const ss = S.sess;
      if (ss.mode === "review") { go("result"); return; }
      if (ss.graded.some(Boolean)) finish(); else go("home");
    },
    review(el) { const ss = S.sess; ss.mode = "review"; ss.i = +el.dataset.i; go("quiz"); },
    retrywrong() {
      const ss = S.sess;
      const items = ss.items.filter((q, i) => ss.graded[i] && ss.picks[i] !== q.answer);
      startSession(shuffle(items), "practice", { src: "retry" });
    },
    again() {
      const src = S.sess.src;
      if (src === "mock") startMock(); else if (src === "auto") startAuto(); else if (src === "bank") startBank(); else go("home");
    },
    retrynotes() {
      const items = DB.wrong.map(id => byId[id]).filter(Boolean).concat(DB.wrongAuto);
      startSession(shuffle(items), "practice", { src: "notes" });
    },
    noteone(el) {
      const id = el.dataset.id;
      const q = byId[id] || DB.wrongAuto.find(x => x.id === id);
      if (q) startSession([q], "practice", { src: "notes" });
    },
    flag() {
      const q = S.sess.items[S.sess.i];
      if (DB.flags.includes(q.id)) DB.flags = DB.flags.filter(x => x !== q.id); else DB.flags.push(q.id);
      save(); render();
    },
    copyflags() {
      const txt = DB.flags.join(", ");
      const done = () => toast("복사했다.");
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, () => toast(txt)); else toast(txt);
    },
    clearflags() { DB.flags = []; save(); render(); },
    reset(el) {
      if (el.dataset.step === "0") { el.dataset.step = "1"; el.textContent = "한 번 더 누르면 기록, 오답 노트, 표시가 모두 지워진다"; return; }
      DB.stats = {}; DB.wrong = []; DB.wrongAuto = []; DB.flags = []; DB.typeStats = {}; DB.total = [0, 0];
      save(); toast("기록을 지웠다."); go("home");
    },
    wday(el) { go("words", { day: +el.dataset.v }); },
    wopen(el) {
      const i = +el.dataset.i;
      S.params.open = S.params.open === i ? null : i;
      const y = window.scrollY; render(); window.scrollTo(0, y);
    },
    wordquiz(el) {
      const e = L[+el.dataset.i];
      const items = shuffle(BANK.filter(q => q.words.includes(e.i)));
      for (const k of ["word2def", "syn", "meaning", "def2word", "ant", "particle", "phrase"]) {
        if (items.length >= 10) break;
        const fn = GEN[k];
        if (e.p === "p" && !["particle", "phrase", "word2def", "def2word"].includes(k)) continue;
        if (e.p !== "p" && ["particle", "phrase"].includes(k)) continue;
        let q = null; try { q = fn(e); } catch (x) { q = null; }
        if (q && new Set(q.options).size === 5) items.push(q);
      }
      startSession(items, "practice", { src: "word" });
    },
    dayquiz(el) {
      const d = +el.dataset.v;
      const items = shuffle(BANK.filter(q => q.days.includes(d))).slice(0, 15);
      const saved = DB.range; DB.range = [d, d];
      for (let k = 0; k < 10; k++) { const q = genAuto(AUTO.map(a => a[0])); if (q) items.push(q); }
      DB.range = saved;
      startSession(shuffle(items), "practice", { src: "day" });
    },
  };
  function saveChips() {
    const v = [...document.querySelectorAll('.chip[data-act="chip"][aria-pressed="true"]')].map(c => c.dataset.v);
    DB.setup[S.params.src === "bank" ? "bankTypes" : "autoTypes"] = v;
    save();
  }

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]");
    if (!el || !app.contains(el)) return;
    const f = ACT[el.dataset.act];
    if (f) { e.preventDefault(); f(el, e); }
  });
  document.addEventListener("change", e => {
    const el = e.target.closest("[data-ch]");
    if (!el) return;
    if (el.dataset.ch === "from" || el.dataset.ch === "to") {
      let [a, b] = DB.range;
      if (el.dataset.ch === "from") a = +el.value; else b = +el.value;
      if (a > b) [a, b] = [b, a];
      DB.range = [a, b]; save(); render();
    }
  });
  let searchT = null;
  document.addEventListener("input", e => {
    const el = e.target.closest('[data-ch="wq"]');
    if (!el) return;
    clearTimeout(searchT);
    searchT = setTimeout(() => {
      S.params.q = el.value; S.params.open = null;
      const pos = el.selectionStart; render();
      const inp = document.querySelector('[data-ch="wq"]'); if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (x) { } }
    }, 180);
  });
  document.addEventListener("keydown", e => {
    if (S.view !== "quiz" || e.target.matches("input, select, textarea")) return;
    const ss = S.sess;
    if (/^[1-5]$/.test(e.key) && !ss.graded[ss.i]) { ss.picks[ss.i] = +e.key - 1; render(); }
    else if (e.key === "Enter") {
      if (ss.mode === "mock" && !ss.finished) { if (ss.i < ss.items.length - 1) nextQ(); }
      else if (!ss.graded[ss.i]) gradeCurrent();
      else if (ss.i < ss.items.length - 1 || ss.infinite) nextQ();
      else finish();
    }
    else if (e.key === "ArrowLeft" && ss.i > 0 && (ss.mode === "mock" || ss.mode === "review")) { ss.i--; render(); }
    else if (e.key === "ArrowRight" && (ss.mode === "mock" || ss.mode === "review" || ss.graded[ss.i])) nextQ();
  });

  if (/[?&#]test\b/.test(location.href)) window.__R = { GEN, genAuto, AUTO, DB, L, BANK };
  render();
})();
