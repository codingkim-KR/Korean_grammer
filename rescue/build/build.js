// Build: validate hand-made bank, compute answers/options, tag Days, export site data.
// usage: node build.js <workdir> <outdir>
"use strict";
const fs = require("fs");
const path = require("path");

const WORK = path.resolve(process.argv[2]);
const OUT = path.resolve(process.argv[3]);
const words = JSON.parse(fs.readFileSync(path.join(WORK, "src/words.json"), "utf8"));
const CONTENT = path.join(WORK, "content");
const extra = fs.existsSync(path.join(CONTENT, "extra.txt"))
  ? Object.fromEntries(fs.readFileSync(path.join(CONTENT, "extra.txt"), "utf8").split("\n")
      .filter(l => l.trim() && !l.startsWith("#")).map(l => { const i = l.indexOf("|"); return [l.slice(0, i).trim().toLowerCase(), l.slice(i + 1).trim()]; }))
  : {};

// ---------- lexicon ----------
const lex = {};
for (const f of fs.readdirSync(CONTENT).filter(f => /^lex_.*\.txt$/.test(f)).sort()) {
  for (const line of fs.readFileSync(path.join(CONTENT, f), "utf8").split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    const [w, p, def, syn, ant] = line.split("|");
    lex[w] = { p, def, syn: syn ? syn.split(";").map(s => s.trim()).filter(Boolean) : [], ant: ant ? ant.split(";").map(s => s.trim()).filter(Boolean) : [] };
  }
}
const byWord = {};
words.forEach((e, i) => { e.i = i; byWord[e.w.toLowerCase()] = e; });

// ---------- seeded RNG ----------
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------- inflection + tagging ----------
const IRR = { lose: ["lost"], take: ["took", "taken"], lay: ["laid"], run: ["ran"], strike: ["struck"], stick: ["stuck"], hold: ["held"], blow: ["blew", "blown"], give: ["gave", "given"], come: ["came"], beat: ["beaten"], break: ["broke", "broken"], hang: ["hung"], drive: ["drove", "driven"], get: ["got", "gotten"], make: ["made"], fall: ["fell", "fallen"], go: ["went", "gone"], tear: ["tore", "torn"], sneak: ["snuck"], become: ["became"], have: ["had", "has", "having"], strive: ["strove", "striven"], stand: ["stood"], withstand: ["withstood"], mistake: ["mistook", "mistaken"], stride: ["strode"], weave: ["wove", "woven"], sow: ["sown"], forgo: ["forwent", "forgone"], overtake: ["overtook", "overtaken"], seek: ["sought"], be: ["is", "are", "was", "were", "been", "being", "am"], keep: ["kept"], leave: ["left"], set: [], put: [], cut: [], spill: ["spilt"], split: [], shred: [], thrust: [], undercut: [], outgrow: ["outgrew", "outgrown"], overrule: [], date: [], dip: ["dipped", "dipping"], wag: [], shut: [], deal: ["dealt"], swell: ["swollen"], wear: ["wore", "worn"], rid: [], light: ["lit"] };
function forms(w) {
  const s = new Set([w, w + "s", w + "es", w + "d", w + "ed", w + "ing"]);
  if (w.endsWith("e")) { s.add(w.slice(0, -1) + "ing"); }
  if (w.endsWith("y")) { s.add(w.slice(0, -1) + "ies"); s.add(w.slice(0, -1) + "ied"); }
  const last = w[w.length - 1];
  if (/[bdgklmnprt]/.test(last)) { s.add(w + last + "ed"); s.add(w + last + "ing"); }
  if (w.endsWith("ic")) { s.add(w + "ked"); s.add(w + "king"); }
  (IRR[w] || []).forEach(x => s.add(x));
  return [...s];
}
const formIndex = {}; // form -> entry index list (single words)
const phraseRes = []; // [regex, entryIndex]
const FUNC = new Set(["a", "an", "the", "of", "to", "in", "on", "at", "for", "with", "by", "from", "up", "out", "off", "down", "over", "into", "and", "as", "no", "but", "it", "not", "much", "back", "away", "behind", "about", "apart", "nothing", "choice", "point", "way", "new", "ground", "whole", "sight", "first", "place", "second", "large", "measure", "light", "wake", "contrast", "proportion", "compliance", "favor", "control", "degree", "nail", "tooth", "pride", "claim", "sense", "fuss", "alert", "edge", "loss", "whim", "reflection", "account", "behalf", "regard", "check", "temper", "mind", "end", "pass", "if", "anywhere", "ones", "goods", "services", "so", "forth", "when", "comes", "given", "that", "regardless", "apart", "upon", "upside", "life-and-death", "trial-and-error"]);
function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
words.forEach((e, i) => {
  const w = e.w.toLowerCase();
  if (!/\s/.test(w) && !/[~()]/.test(w)) {
    for (const f of forms(w)) (formIndex[f] = formIndex[f] || []).push(i);
    return;
  }
  // phrase regex
  const toks = w.replace(/(\w)\(([^)]+)\)/g, "$1 <$2>").replace(/\(([^)]+)\)/g, " <$1> ").split(/\s+/).filter(Boolean);
  const ANY = "(?:[\\w'-]+(?:\\s+[\\w'-]+){0,3})";
  const parts = toks.map((t, k) => {
    if (t === "one's") return { re: "(?:\\w+'s|my|your|his|her|its|our|their|one's)" };
    if (t === "oneself") return { re: "(?:myself|yourself|himself|herself|itself|ourselves|themselves|oneself)" };
    if (t === "a" && /\bA\b/.test(e.w)) return { re: ANY };
    if (t === "b" && /\bB\b/.test(e.w)) return { re: ANY, opt: true };
    if (t === "~") return { re: ANY };
    if (t === "do" && k === toks.length - 1) return { re: "\\w+", opt: true };
    if (t === "be") return { re: "(?:be|is|are|was|were|been|being|am|'re|'s)", opt: true };
    if (/^<.*>$/.test(t)) return { re: escRe(t.slice(1, -1)), opt: true, glue: true };
    const alts = FUNC.has(t) ? [t] : forms(t);
    return { re: "(?:" + alts.map(escRe).join("|") + ")" };
  });
  let src = "", needSep = false;
  const PARTICLES = new Set(["out", "up", "off", "down", "over", "in", "away", "back", "apart", "on"]);
  if (toks.length === 2 && PARTICLES.has(toks[1])) {
    phraseRes.push([new RegExp("\\b" + parts[0].re + "(?:\\s+[\\w'-]+){0,3}\\s+" + parts[1].re + "\\b", "i"), i]);
    return;
  }
  parts.forEach((p, k) => {
    const last = k === parts.length - 1;
    if (p.glue) { src += "(?:\\s*" + p.re + ")?"; return; }
    if (p.opt) {
      if (last) src += "(?:\\s+" + p.re + ")?";
      else { src += (needSep ? "\\s+" : "") + "(?:" + p.re + "\\s+)?"; needSep = false; }
      return;
    }
    if (needSep) src += "\\s+";
    src += p.re; needSep = true;
  });
  src = "\\b" + src + "\\b";
  phraseRes.push([new RegExp(src, "i"), i]);
});
function tagText(text) {
  const hits = new Set();
  const t = text.replace(/[’]/g, "'");
  for (const [re, i] of phraseRes) if (re.test(t)) hits.add(i);
  for (const tok of t.toLowerCase().match(/[a-z][a-z'-]*/g) || []) {
    (formIndex[tok] || []).forEach(i => hits.add(i));
  }
  return hits;
}
function underlined(s) { const m = s.match(/\*[^*]+\*/g) || []; if (!m.length) return ""; const a = s.indexOf("*"), b = s.lastIndexOf("*"); return s.slice(a, b + 1).replace(/\*/g, ""); }
function quoted(s) { return (s.match(/[“‘]([^”’]+)[”’]/g) || []).map(x => x.slice(1, -1)).join(" | "); }

// ---------- markup ----------
function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function md(s) { return esc(s).replace(/\*([^*]+)\*/g, "<u>$1</u>").replace(/_{4,}/g, '<span class="blank"></span>'); }
const KO_LET = "ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊ";
const EN_LET = "abcdefghij";
const CIRC = ["ⓐ", "ⓑ", "ⓒ", "ⓓ", "ⓔ", "ⓕ", "ⓖ", "ⓗ"];

function gloss(w) {
  const k = String(w).toLowerCase().trim();
  const e = byWord[k];
  if (e) return { base: e.w, m: e.m, list: true };
  if (extra[k]) return { base: w, m: extra[k], list: false };
  const hits = [...tagText(k)].map(i => words[i]);
  if (hits.length) {
    const best = hits.sort((a, b) => b.w.length - a.w.length)[0];
    return { base: best.w, m: best.m, list: true };
  }
  return null;
}
const missingGloss = new Set();
function glossLine(w) {
  const g = gloss(w);
  if (!g) { missingGloss.add(w); return `<b>${esc(w)}</b>`; }
  const head = g.base.toLowerCase() === String(w).toLowerCase() ? esc(w) : `${esc(w)} <span class="base">(${esc(g.base)})</span>`;
  return `<b>${head}</b> ${esc(g.m)}${g.list ? "" : ' <span class="nl">단어장 밖</span>'}`;
}

// subsets as option combos
function comboOptions(n, correct, r, opts = {}) {
  const c = correct.slice().sort((a, b) => a - b);
  const key = s => s.join(",");
  const all = [];
  for (let mask = 1; mask < (1 << n); mask++) {
    const s = []; for (let i = 0; i < n; i++) if (mask & (1 << i)) s.push(i);
    if (opts.sameSize && s.length !== c.length) continue;
    if (!opts.sameSize && (s.length < Math.max(1, c.length - 1) || s.length > Math.min(n, c.length + 1))) continue;
    if (key(s) === key(c)) continue;
    const d = s.filter(x => !c.includes(x)).length + c.filter(x => !s.includes(x)).length;
    all.push({ s, d });
  }
  const near = shuffle(all.filter(o => o.d <= 2), r);
  const far = shuffle(all.filter(o => o.d > 2), r);
  const pick = near.slice(0, 3).concat(far.slice(0, 1));
  for (const o of near.slice(3).concat(far.slice(1))) { if (pick.length >= 4) break; if (!pick.includes(o)) pick.push(o); }
  if (pick.length < 4) throw new Error("not enough combos");
  const list = [c].concat(pick.slice(0, 4).map(o => o.s));
  list.sort((a, b) => a.length - b.length || a.join(",").localeCompare(b.join(","), "en", { numeric: true }));
  return { list, answer: list.findIndex(s => key(s) === key(c)) };
}

const TYPE = {
  judge: ["보기 판단형", "기출"],
  unused: ["빈칸 미사용 단어", "기출"],
  synrows: ["유의어·반의어 연결", "기출"],
  groups: ["같은 뜻 묶음", "기출"],
  usage: ["숙어·어휘 쓰임 판단", "기출"],
  replace: ["대체 불가 단어", "기출"],
  context: ["문맥상 낱말 쓰임", "기출"],
  cross: ["영영풀이 크로스워드", "기출"],
  common: ["공통 빈칸(다의어)", "신유형"],
  poly: ["다의어 의미 판별", "신유형"],
  syn1: ["밑줄 어휘 의미", "신유형"],
  blank: ["빈칸 어휘(형태 함정)", "신유형"],
  imean: ["숙어 의미", "신유형"],
  box: ["네모 혼동어", "신유형"],
  prefix: ["접두사·어원", "신유형"],
  deriv: ["파생어 형태", "신유형"],
  spell: ["철자", "신유형"],
};

const errors = [];
const out = [];
const counters = {};
function fail(id, msg) { errors.push(id + ": " + msg); }

function finish(q, id, tagSrc) {
  const hits = new Set();
  if (q._tags) q._tags.forEach(w => tagText(w).forEach(i => hits.add(i)));
  delete q._tags;
  tagSrc.forEach(t => tagText(t).forEach(i => hits.add(i)));
  q.words = [...hits].sort((a, b) => a - b);
  q.days = [...new Set(q.words.map(i => words[i].day))].sort((a, b) => a - b);
  if (!q.days.length) fail(id, "no day tags");
  if (q.options.length !== 5) fail(id, "needs 5 options, got " + q.options.length);
  if (!(q.answer >= 0 && q.answer < 5)) fail(id, "bad answer");
  if (new Set(q.options).size !== 5) fail(id, "duplicate options");
  out.push(q);
}

const files = fs.readdirSync(CONTENT).filter(f => /^bank_.*\.js$/.test(f)).sort();
for (const f of files) {
  const items = require(path.join(CONTENT, f));
  for (const it of items) {
    if (it.skip) continue;
    counters[it.t] = (counters[it.t] || 0) + 1;
    const id = it.t + "-" + String(counters[it.t]).padStart(2, "0");
    const r = rng(hash(id + JSON.stringify(it).length));
    const q = { id, type: it.t, typeName: TYPE[it.t][0], group: TYPE[it.t][1], _tags: it.tags };
    try {
      if (it.t === "judge") {
        const st = shuffle(it.b, r);
        const correct = st.map((x, i) => x[1] ? i : -1).filter(i => i >= 0);
        if (!correct.length || correct.length === st.length) fail(id, "judge needs mix of true/false");
        const { list, answer } = comboOptions(st.length, correct, r);
        const sentLbl = EN_LET.slice(0, it.s.length);
        q.stem = `주어진 문장 ${sentLbl[0]}~${sentLbl[sentLbl.length - 1]}에 대한 설명으로 옳은 것만을 &lt;보기&gt;에서 있는 대로 고른 것은?`;
        q.body = `<div class="sents">${it.s.map((s, i) => `<p class="li"><span class="lb">${sentLbl[i]}.</span> ${md(s)}</p>`).join("")}</div>` +
          `<div class="bogi"><div class="bogi-h">&lt;보 기&gt;</div>${st.map((x, i) => `<p class="li"><span class="lb">${KO_LET[i]}.</span> ${md(x[0])}</p>`).join("")}</div>`;
        q.options = list.map(s => s.map(i => KO_LET[i]).join(", "));
        q.answer = answer;
        q.explain = st.map((x, i) => `<p><b>${KO_LET[i]} (${x[1] ? "O" : "X"})</b> ${esc(x[2])}</p>`).join("");
        finish(q, id, it.s.map(underlined).concat(st.map(x => quoted(x[0]))));
      } else if (it.t === "unused") {
        if (it.s.length !== 4) fail(id, "unused needs 4 sentences");
        const ans = it.s.map(x => x[1]);
        if (ans.includes(it.x) || new Set(ans).size !== 4) fail(id, "unused answers clash");
        const opts = shuffle(ans.concat([it.x]), r);
        q.stem = "&lt;보기&gt;의 문장에 빈칸을 채워 가장 자연스러운 문장으로 만들 때, 어느 문장에서도 사용되지 <u>않는</u> 단어는? (필요하면 어형을 바꿀 것)";
        q.body = `<div class="bogi"><div class="bogi-h">&lt;보 기&gt;</div>${it.s.map((x, i) => `<p class="li"><span class="lb">•</span> ${md(x[0])}</p>`).join("")}</div>`;
        q.options = opts.map(esc);
        q.answer = opts.indexOf(it.x);
        q.explain = it.s.map((x, i) => `<p>${i + 1}번째 문장: ${glossLine(x[1])}</p>`).join("") + `<p class="key">사용되지 않는 단어: ${glossLine(it.x)}</p>`;
        finish(q, id, ans.concat([it.x]));
      } else if (it.t === "common") {
        if (it.d.length !== 4 || it.d.includes(it.a)) fail(id, "common distractors");
        const opts = shuffle([it.a].concat(it.d), r);
        q.stem = "다음 빈칸에 공통으로 들어갈 말로 가장 적절한 것은? (필요하면 어형을 바꿀 것)";
        q.body = `<div class="sents">${it.s.map(s => `<p class="li"><span class="lb">•</span> ${md(s)}</p>`).join("")}</div>`;
        q.options = opts.map(esc); q.answer = opts.indexOf(it.a);
        q.explain = `<p>${esc(it.e)}</p>` + opts.filter(o => o !== it.a).map(o => `<p class="sub">${glossLine(o)}</p>`).join("");
        finish(q, id, [it.a]);
      } else if (it.t === "poly") {
        const n1 = it.o.filter(x => x[1]).length;
        if (n1 !== 1 || it.o.length !== 5) fail(id, "poly needs exactly one same");
        const opts = shuffle(it.o, r);
        q.stem = "&lt;보기&gt;의 밑줄 친 단어와 같은 의미로 쓰인 것은?";
        q.body = `<div class="bogi"><div class="bogi-h">&lt;보 기&gt;</div><p>${md(it.r)}</p></div>`;
        q.options = opts.map(x => md(x[0])); q.answer = opts.findIndex(x => x[1]);
        q.explain = `<p>${esc(it.e)}</p>`;
        finish(q, id, [it.w]);
      } else if (it.t === "syn1" || it.t === "blank" || it.t === "imean") {
        if (it.d.length !== 4 || it.d.includes(it.a)) fail(id, "distractors");
        const opts = shuffle([it.a].concat(it.d), r);
        q.stem = it.t === "syn1" ? (it.m === "ant" ? "밑줄 친 단어와 의미가 <u>반대인</u> 것은?" : "밑줄 친 단어와 의미가 가장 가까운 것은?")
          : it.t === "blank" ? "다음 빈칸에 들어갈 말로 가장 적절한 것은?" : "밑줄 친 표현의 의미로 가장 적절한 것은?";
        q.body = `<div class="sents"><p>${md(it.s)}</p></div>`;
        q.options = opts.map(esc); q.answer = opts.indexOf(it.a);
        const target = it.t === "blank" ? it.a : underlined(it.s);
        q.explain = (it.e ? `<p>${esc(it.e)}</p>` : "") +
          (it.t === "imean" ? `<p class="sub">${glossLine(target.replace(/[.,]$/, ""))}</p>` :
            it.t === "syn1" ? `<p class="sub">${glossLine(target)}</p>` : "") +
          (it.t === "blank" ? opts.map(o => `<p class="sub">${o === it.a ? "✔ " : ""}${glossLine(o)}</p>`).join("") : "");
        finish(q, id, it.t === "blank" ? [it.a].concat(it.d) : [underlined(it.s)]);
      } else if (it.t === "context") {
        const marks = it.p.match(/\[[^\]]+\]/g) || [];
        if (marks.length !== 5) fail(id, "context needs 5 marks, got " + marks.length);
        let k = 0;
        const body = esc(it.p).replace(/\[([^\]]+)\]/g, (m, w) => `<u>${"①②③④⑤"[k++]}${w}</u>`);
        q.stem = "다음 글의 밑줄 친 부분 중, 문맥상 낱말의 쓰임이 적절하지 <u>않은</u> 것은?";
        q.body = `<div class="passage"><p>${body}</p></div>`;
        q.options = marks.map(m => esc(m.slice(1, -1)));
        q.answer = it.k - 1;
        q.explain = `<p>${esc(it.e)}</p><p class="key">${"①②③④⑤"[it.k - 1]} ${esc(marks[it.k - 1].slice(1, -1))} → <b>${esc(it.f)}</b></p>`;
        finish(q, id, marks.map(m => m.slice(1, -1)).concat([it.f]));
      } else if (it.t === "usage") {
        const st = shuffle(it.s, r);
        const wrong = st.map((x, i) => x[1] ? -1 : i).filter(i => i >= 0);
        if (!wrong.length) fail(id, "usage needs a wrong one");
        const { list, answer } = comboOptions(st.length, wrong, r, { sameSize: true });
        q.stem = `&lt;보기&gt;의 각 문장에서 밑줄 친 ${it.q === "idiom" ? "숙어(idiom)" : "단어"}의 사용이 맥락상 적절하지 <u>않은</u> 문장만을 모두 고른 것은?`;
        q.body = `<div class="bogi"><div class="bogi-h">&lt;보 기&gt;</div>${st.map((x, i) => `<p class="li"><span class="lb">${EN_LET[i]}.</span> ${md(x[0])}</p>`).join("")}</div>`;
        q.options = list.map(s => s.map(i => EN_LET[i]).join(", "));
        q.answer = answer;
        q.explain = st.map((x, i) => `<p><b>${EN_LET[i]} (${x[1] ? "적절" : "부적절"})</b> ${esc(x[2])}</p>`).join("");
        finish(q, id, st.map(x => underlined(x[0])));
      } else if (it.t === "replace") {
        const rows = shuffle(it.r, r);
        const bad = rows.map((x, i) => x[2] ? -1 : i).filter(i => i >= 0);
        const { list, answer } = comboOptions(rows.length, bad, r, { sameSize: true });
        q.stem = "밑줄 친 단어를 가장 적절하게 대체할 수 <u>없는</u> 것으로만 고른 것은?";
        q.body = `<table class="rtab"><thead><tr><th></th><th>Sentence</th><th>Replacement</th></tr></thead><tbody>${rows.map((x, i) => `<tr><td>${CIRC[i]}</td><td>${md(x[0])}</td><td>${esc(x[1])}</td></tr>`).join("")}</tbody></table>`;
        q.options = list.map(s => s.map(i => CIRC[i]).join(", "));
        q.answer = answer;
        q.explain = rows.map((x, i) => `<p><b>${CIRC[i]} (${x[2] ? "대체 가능" : "대체 불가"})</b> ${esc(x[3])}</p>`).join("");
        finish(q, id, rows.map(x => underlined(x[0])).concat(rows.map(x => x[1])));
      } else if (it.t === "box") {
        const boxes = it.s.match(/\{[^}]+\}/g) || [];
        if (boxes.length !== it.a.length) fail(id, "box count");
        const pairs = boxes.map(b => b.slice(1, -1).split("|"));
        pairs.forEach((p, i) => { if (!p.includes(it.a[i])) fail(id, "box answer not in pair " + i); });
        const L = "ABC";
        let k = 0;
        const body = esc(it.s).replace(/\{([^}]+)\}/g, (m, inner) => { const p = inner.split("|"); return `<span class="nemo">(${L[k++]}) <b>${p[0]}</b> / <b>${p[1]}</b></span>`; });
        const combos = [];
        const n = pairs.length;
        for (let mask = 0; mask < (1 << n); mask++) combos.push(pairs.map((p, i) => p[(mask >> i) & 1]));
        const key = c => c.join("|");
        const correct = it.a;
        const others = shuffle(combos.filter(c => key(c) !== key(correct)), r).slice(0, 4);
        let list = [correct].concat(others);
        list.sort((a, b) => key(a).localeCompare(key(b)));
        q.stem = "(A), (B), (C)의 각 네모 안에서 문맥에 맞는 낱말로 가장 적절한 것은?";
        q.body = `<div class="passage"><p>${body}</p></div>`;
        q.optHead = ["(A)", "(B)", "(C)"].slice(0, n);
        q.options = list.map(c => c.map(esc).join(" — "));
        q.optCols = list.map(c => c.map(esc));
        q.answer = list.findIndex(c => key(c) === key(correct));
        q.explain = `<p>${esc(it.e)}</p>`;
        finish(q, id, pairs.flat());
      } else if (it.t === "groups") {
        const gs = shuffle(it.g, r);
        const bad = gs.map((x, i) => x[1] ? -1 : i).filter(i => i >= 0);
        const { list, answer } = comboOptions(gs.length, bad, r, { sameSize: true });
        q.stem = "주어진 단어의 묶음 중 같은 뜻을 가진 단어로만 구성되지 <u>않은</u> 것을 모두 고른 것은?";
        q.body = `<div class="bogi"><div class="bogi-h">&lt;보 기&gt;</div>${gs.map((x, i) => `<p class="li"><span class="lb">${EN_LET[i]}.</span> ${esc(x[0])}</p>`).join("")}</div>`;
        q.options = list.map(s => s.map(i => EN_LET[i]).join(", "));
        q.answer = answer;
        q.explain = gs.map((x, i) => x[1] ? "" : `<p><b>${EN_LET[i]}</b> ${esc(x[0])} — ${esc(x[2])}</p>`).join("") + `<p class="sub">나머지 묶음은 모두 같은 뜻이다.</p>`;
        finish(q, id, gs.map(x => x[0].split(",")[0]));
      } else if (it.t === "synrows") {
        const rows = shuffle(it.rows, r);
        const ok = rows.map(row => row.every(p => p[2]));
        if (ok.filter(Boolean).length !== 1) fail(id, "synrows needs exactly one all-correct row");
        q.stem = it.m === "ant" ? "다음 중 단어와 그 반의어가 모두 올바르게 연결된 것은?" : "다음 중 단어와 그 유의어가 모두 올바르게 연결된 것은?";
        q.body = "";
        q.optHead = it.m === "ant" ? ["Word", "Antonym"] : ["Word", "Synonym"];
        q.optRows = rows.map(row => row.map(p => [esc(p[0]), esc(p[1])]));
        q.options = rows.map(row => row.map(p => `${p[0]} : ${p[1]}`).join(" / "));
        q.answer = ok.indexOf(true);
        q.explain = rows.map((row, i) => row.filter(p => !p[2]).map(p => `<p><b>${"①②③④⑤"[i]}</b> ${esc(p[0])} : ${esc(p[1])} ✗ — ${esc(p[3] || "")}</p>`).join("")).join("");
        finish(q, id, rows.flat().map(p => p[0]));
      } else if (it.t === "prefix") {
        it.o.forEach(([w, p]) => { if (!w.toLowerCase().startsWith(p.toLowerCase()) && !w.toLowerCase().endsWith(p.toLowerCase())) fail(id, "prefix not in word " + w); });
        const idx = shuffle([0, 1, 2, 3, 4], r);
        const opts = idx.map(i => it.o[i]);
        q.stem = it.q;
        q.body = "";
        q.options = opts.map(([w, p]) => {
          const lw = w.toLowerCase(), lp = p.toLowerCase();
          if (lw.startsWith(lp)) return `<u>${esc(w.slice(0, p.length))}</u>${esc(w.slice(p.length))}`;
          return `${esc(w.slice(0, w.length - p.length))}<u>${esc(w.slice(w.length - p.length))}</u>`;
        });
        q.answer = idx.indexOf(it.k - 1);
        q.explain = `<p>${esc(it.e)}</p>`;
        finish(q, id, it.o.map(x => x[0]));
      } else if (it.t === "deriv") {
        if (it.o.filter(x => !x[2]).length !== 1) fail(id, "deriv needs one wrong");
        const opts = shuffle(it.o, r);
        q.stem = it.q; q.body = "";
        q.options = opts.map(x => `${esc(x[0])} – ${esc(x[1])}`);
        q.answer = opts.findIndex(x => !x[2]);
        q.explain = `<p>${esc(it.e)}</p><p class="key">바른 형태: <b>${esc(it.f)}</b></p>`;
        finish(q, id, it.o.map(x => x[0]).concat(it.o.map(x => x[1])));
      } else if (it.t === "spell") {
        const idx = shuffle([0, 1, 2, 3, 4], r);
        const opts = idx.map(i => it.o[i]);
        q.stem = "다음 중 철자가 옳지 <u>않은</u> 것은?"; q.body = "";
        q.options = opts.map(esc);
        q.answer = idx.indexOf(it.k - 1);
        q.explain = `<p>${esc(it.e)}</p><p class="key">${esc(it.o[it.k - 1])} → <b>${esc(it.f)}</b></p>`;
        finish(q, id, it.o.filter((_, i) => i !== it.k - 1).concat([it.f]));
      } else if (it.t === "cross") {
        const letters = it.c.map(([def, ex, w, pos]) => w[pos - 1]);
        if (letters.join("") !== it.a) fail(id, `cross letters ${letters.join("")} != ${it.a}`);
        if (it.d.includes(it.a) || it.d.length !== 4) fail(id, "cross distractors");
        it.c.forEach(([def, ex, w]) => { if (!byWord[w]) fail(id, "cross word not in list " + w); });
        const opts = shuffle([it.a].concat(it.d), r);
        const ord = n => ["첫째", "둘째", "셋째", "넷째", "다섯째"][n - 1] || n + "번째";
        q.stem = "영영풀이와 예문을 참고하여 ⓐ~ⓔ에 해당하는 단어를 찾은 뒤, 각 단어에서 지정된 순서의 글자를 차례로 이으면 만들어지는 단어는?";
        q.body = `<div class="bogi"><div class="bogi-h">&lt;힌 트&gt;</div>${it.c.map(([def, ex, w, pos], i) => `<p class="li"><span class="lb">${CIRC[i]}</span> ${esc(def)}<br><i>e.g.</i> ${md(ex)} <span class="pos">[${ord(pos)} 글자]</span></p>`).join("")}</div>`;
        q.options = opts.map(esc); q.answer = opts.indexOf(it.a);
        q.explain = it.c.map(([def, ex, w, pos], i) => `<p><b>${CIRC[i]}</b> ${esc(w)} → ${ord(pos)} 글자 <b>${w[pos - 1]}</b> <span class="sub">(${esc(byWord[w] ? byWord[w].m : "")})</span></p>`).join("") + `<p class="key">${letters.join(" + ")} = <b>${esc(it.a)}</b></p>`;
        finish(q, id, it.c.map(x => x[2]));
      } else {
        fail(id, "unknown type " + it.t);
      }
    } catch (e) { fail(id, e.message); }
  }
}

// ---------- coverage & answer distribution ----------
const covered = new Set(); out.forEach(q => q.words.forEach(i => covered.add(i)));
const perDay = {};
words.forEach((e, i) => { perDay[e.day] = perDay[e.day] || [0, 0]; perDay[e.day][1]++; if (covered.has(i)) perDay[e.day][0]++; });
const dist = [0, 0, 0, 0, 0]; out.forEach(q => dist[q.answer]++);

// ---------- look-alikes for the auto generator ----------
function lev(a, b) { const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
function sim(a, b) {
  let p = 0; while (p < a.length && p < b.length && a[p] === b[p]) p++;
  let s = 0; while (s < a.length && s < b.length && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  const L = lev(a, b) / Math.max(a.length, b.length);
  return (1 - L) * 3 + Math.min(p, 5) * 0.45 + Math.min(s, 4) * 0.2;
}
const lexOut = words.map((e, i) => {
  const L = lex[e.w] || {};
  return { i, d: e.day, n: e.no, w: e.w, m: e.m, p: L.p || "", f: L.def || "", s: L.syn || [], a: L.ant || [] };
});
const singles = lexOut.filter(x => x.p !== "p");
for (const x of lexOut) {
  if (x.p === "p") {
    const t0 = x.w.split(" ")[0];
    x.look = lexOut.filter(y => y !== x && y.p === "p" && (y.w.split(" ")[0] === t0 || y.w.split(" ").some(t => !FUNC.has(t) && x.w.split(" ").includes(t)))).map(y => y.i).slice(0, 8);
    continue;
  }
  const sc = singles.filter(y => y !== x).map(y => [sim(x.w.toLowerCase(), y.w.toLowerCase()), y.i]).sort((a, b) => b[0] - a[0]);
  x.look = sc.slice(0, 10).map(s => s[1]);
}

// ---------- write ----------
fs.mkdirSync(path.join(OUT, "data"), { recursive: true });
fs.writeFileSync(path.join(OUT, "data/bank.js"), "window.RESCUE_BANK=" + JSON.stringify(out) + ";\n");
fs.writeFileSync(path.join(OUT, "data/lex.js"), "window.RESCUE_LEX=" + JSON.stringify(lexOut) + ";\n");

console.log("items:", out.length, JSON.stringify(counters));
console.log("answer distribution:", dist.join(" "));
console.log("covered words:", covered.size, "/ 1000");
console.log("per day covered:", Object.entries(perDay).map(([d, v]) => d + ":" + v[0]).join(" "));
if (missingGloss.size) console.log("MISSING GLOSS:", [...missingGloss].join(", "));
if (errors.length) { console.log("ERRORS:\n" + errors.join("\n")); process.exitCode = 1; } else console.log("no errors");

if (process.env.UNCOVERED) {
  const byDay = {};
  words.forEach((e, i) => { if (!covered.has(i)) (byDay[e.day] = byDay[e.day] || []).push(e.w); });
  for (const d of Object.keys(byDay)) console.log(d + ": " + byDay[d].join(", "));
}
