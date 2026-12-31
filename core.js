/* Hifz core: the plan, the review calendar and the text helpers. No screen code here, so it can be tested alone. */
(function (root) {
"use strict";
const IV = [1, 3, 7, 14, 30, 30];            // days until the next review, by box
const MARKS = new Set(["ۖ","ۗ","ۚ","ۛ","ۙ","ۘ","ۜ","۩"]);
const DAY = 864e5;

/* A day starts at 3 am, so a session after midnight still counts for the evening before. */
function dayNum(ms) { const d = new Date(ms - 3 * 36e5); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); }

let D = null, BY = {};
function load(data) {
  D = data; BY = {};
  D.s.forEach(s => {
    BY[s.n] = s;
    s.a.forEach(a => {
      const w = [];
      a.t.split(" ").forEach(tok => {
        if (tok === "۞") return;                          // section sign, not a word
        if (MARKS.has(tok)) { if (w.length) w[w.length - 1].p = (w[w.length - 1].p || "") + tok; }
        else w.push({ t: tok });
      });
      a.w = w;
    });
  });
}
const surah = n => BY[n];
const len = n => BY[n].a.length;
const words = (s, a) => BY[s].a[a - 1].w;
const meaning = (s, a) => { const x = BY[s].a[a - 1]; return x.mr ? { from: x.mr, t: BY[s].a[x.mr - 1].m } : { from: a, t: x.m }; };
const effort = (s, a) => { const n = words(s, a).length; return n > 18 ? 3 : n > 11 ? 2 : 1; };   // a long ayah counts as two or three
const sum = (s, a, b) => { let t = 0; for (let i = a; i <= b; i++) t += effort(s, i); return t; };

function fresh() {
  return { v: 1, set: { size: 5, order: "short", rec: "muallim", rep: 3, turn: true, mean: "words", font: 30, voice: true, sound: false, strict: true, ready: false, theme: "auto", rate: 1 },
    ch: [], whole: {}, weak: {}, days: {}, next: null, adj: null, cur: null, asked: {}, setup: false, sim: { n: 0, ok: 0 }, id: 1, at: 0 };
}
/* Anything read from storage or a backup goes through here. */
function clean(x) {
  const f = fresh(); if (!x || typeof x !== "object") return f;
  const int = (v, lo, hi, d) => Number.isInteger(v) && v >= lo && v <= hi ? v : d;
  const st = x.set || {}, o = f.set;
  o.size = [3, 5, 8].includes(st.size) ? st.size : 5;
  o.order = st.order === "long" ? "long" : "short";
  o.rec = ["muallim", "husary", "minshawi", "alafasy"].includes(st.rec) ? st.rec : "muallim";
  o.rep = int(st.rep, 1, 7, 3); o.turn = st.turn !== false; o.mean = ["words", "full", "off"].includes(st.mean) ? st.mean : "words";
  o.font = int(st.font, 22, 46, 30); o.voice = st.voice !== false; o.sound = st.sound === true; o.strict = st.strict !== false; o.ready = st.ready === true; o.theme = ["auto", "light", "dark"].includes(st.theme) ? st.theme : "auto";
  o.rate = st.rate === 0.8 ? 0.8 : 1;
  const seen = {}, ids = new Set();                 // a portion keeps its number: a saved session refers to it
  (Array.isArray(x.ch) ? x.ch : []).forEach(c => {
    if (!c || !BY[c.s] || !Number.isInteger(c.a) || !Number.isInteger(c.b) || c.a < 1 || c.b > len(c.s) || c.a > c.b) return;
    for (let i = c.a; i <= c.b; i++) if (seen[c.s + ":" + i]) return;
    for (let i = c.a; i <= c.b; i++) seen[c.s + ":" + i] = 1;
    let id = c.id; if (!Number.isInteger(id) || id < 1 || id > 1e9 || ids.has(id)) id = 0; if (id) ids.add(id);
    f.ch.push({ id, s: c.s, a: c.a, b: c.b, box: int(c.box, 0, 5, 0), due: int(c.due, 1, 1e6, 1), last: int(c.last, 0, 1e6, 0), born: int(c.born, 0, 1e6, 0), src: c.src === "known" ? "known" : "new", n: int(c.n, 0, 1e6, 0) });
  });
  f.id = Math.max(1, ...ids.size ? [Math.max(...ids) + 1] : []); f.ch.forEach(c => { if (!c.id) c.id = f.id++; });
  Object.entries(x.whole || {}).forEach(([k, w]) => { if (BY[k] && w) f.whole[k] = { box: int(w.box, 0, 5, 0), due: int(w.due, 1, 1e6, 1), last: int(w.last, 0, 1e6, 0) }; });
  Object.entries(x.weak || {}).forEach(([k, v]) => { const [s, a] = k.split(":").map(Number); if (BY[s] && a >= 1 && a <= len(s) && v > 0) f.weak[k] = Math.min(9, Math.round(v)) || 1; });
  Object.entries(x.days || {}).forEach(([k, v]) => { if (/^\d+$/.test(k) && v && typeof v === "object") f.days[k] = { n: int(v.n, 0, 999, 0), r: int(v.r, 0, 9999, 0), p: Array.isArray(v.p) ? v.p.filter(z => typeof z === "string").slice(0, 9) : [] }; });
  Object.keys(x.asked || {}).forEach(k => { if (BY[k]) f.asked[k] = 1; });
  f.next = BY[x.next] ? +x.next : null;
  if (x.adj && BY[x.adj.s]) f.adj = { d: x.adj.d | 0, s: x.adj.s, a: x.adj.a | 0, b: x.adj.b | 0 };
  if (x.cur && Array.isArray(x.cur.steps) && x.cur.s && BY[x.cur.s]) { f.cur = x.cur;     // point the saved recitations at the portions they cover
    x.cur.steps.forEach(z => { const it = z && z.it; if (it) it.ids = f.ch.filter(c => c.s === it.s && c.a >= it.a && c.b <= it.b).map(c => c.id); }); }
  f.setup = !!x.setup; f.sim = { n: int(x.sim && x.sim.n, 0, 1e6, 0), ok: int(x.sim && x.sim.ok, 0, 1e6, 0) }; f.at = +x.at || 0;
  return f;
}

/* ---- what is known ---- */
function knownSet(S, s) { const k = new Array(len(s) + 1).fill(false); S.ch.forEach(c => { if (c.s === s) for (let i = c.a; i <= c.b; i++) k[i] = true; }); return k; }
const count = (S, s) => S.ch.reduce((t, c) => t + (!s || c.s === s ? c.b - c.a + 1 : 0), 0);
const done = (S, s) => count(S, s) === len(s);
const chunkOf = (S, s, a) => S.ch.find(c => c.s === s && c.a <= a && a <= c.b);

/* Cut a run of ayat into portions near the wanted size, preferring to cut where the meaning changes. */
function split(s, a, b, size) {
  if (sum(s, a, b) <= size + 3) return [[a, b]];
  const best = { [a - 1]: { c: 0, p: null } };
  for (let j = a; j <= b; j++) {
    let m = null;
    for (let i = j; i >= a; i--) {
      const e = sum(s, i, j); if (e > size + 3 && i < j) break;
      const prev = best[i - 1]; if (!prev) continue;
      let c = prev.c + (e - size) * (e - size) * (e > size ? 1.4 : 1);
      if (j < b && meaning(s, j + 1).from !== j + 1) c += size * 0.9;     // cuts inside one thought
      if (!m || c < m.c) m = { c, p: i - 1 };
    }
    best[j] = m;
  }
  const out = []; let j = b; while (j >= a) { const i = best[j].p + 1; out.unshift([i, j]); j = i - 1; }
  return out;
}
const order = S => { const l = D.s.map(x => x.n); return S.set.order === "short" ? l.reverse() : l; };
function nextSurah(S) {
  if (S.next && !done(S, S.next)) return S.next;
  const part = S.ch.filter(c => c.src === "new" && !done(S, c.s)).sort((x, y) => y.born - x.born || y.id - x.id)[0];
  if (part) return part.s;
  return order(S).find(n => !done(S, n)) || null;
}
function firstRun(S, s) {
  const k = knownSet(S, s); let a = 1; while (a <= len(s) && k[a]) a++;
  if (a > len(s)) return null; let b = a; while (b < len(s) && !k[b + 1]) b++; return [a, b];
}
function nextPortion(S, today) {
  const s = nextSurah(S); if (!s) return null;
  const r = firstRun(S, s); let [a, b] = split(s, r[0], r[1], S.set.size)[0];
  if (S.adj && S.adj.d === today && S.adj.s === s && S.adj.a === a) b = Math.max(a, Math.min(r[1], S.adj.b));
  return { s, a, b, max: r[1] };
}
function portionsLeft(S) {
  let n = 0; D.s.forEach(x => { const k = knownSet(S, x.n); let a = 1; while (a <= len(x.n)) { if (k[a]) { a++; continue; } let b = a; while (b < len(x.n) && !k[b + 1]) b++; n += split(x.n, a, b, S.set.size).length; a = b + 1; } });
  return n;
}

/* ---- reviews ---- */
function dueList(S, today) {
  const l = [];
  S.ch.forEach(c => { if (c.due <= today) l.push({ s: c.s, a: c.a, b: c.b, ids: [c.id], whole: false, morning: c.src === "new" && c.n === 0, due: c.due, late: (today - c.due + 1) / IV[c.box] }); });
  Object.entries(S.whole).forEach(([k, w]) => { const s = +k; if (w.due <= today && done(S, s)) l.push({ s, a: 1, b: len(s), ids: S.ch.filter(c => c.s === s).map(c => c.id), whole: true, morning: false, due: w.due, late: (today - w.due + 1) / IV[w.box] }); });
  /* a whole-surah recitation covers its portions due the same day, unless one is last night's */
  const w = new Set(l.filter(x => x.whole).map(x => x.s));
  return l.filter(x => x.whole || x.morning || !w.has(x.s)).sort((x, y) => (y.morning - x.morning) || (y.late - x.late) || (x.due - y.due) || (y.s - x.s) || (x.a - y.a));
}
/* What to recite today when a lot is due: the most urgent first, about DAILY ayat, the rest waits. */
const DAILY = 45;
function queue(S, today, more) {
  const l = dueList(S, today), d = S.days[today], room = more ? DAILY : DAILY - (d ? d.r : 0), out = []; let n = 0;
  for (const x of l) { const k = x.b - x.a + 1; if (!x.morning && n + k > room + 5 && (n || !more && d && d.r > 0)) continue; out.push(x); n += k; }
  return out;
}
/* Ayat already planned for a day, and the quietest day close to the wanted interval. */
function loadOn(S, day) { let t = 0; Object.entries(S.whole).forEach(([k, w]) => { if (w.due === day) t += len(+k); }); S.ch.forEach(c => { if (c.due === day && !(S.whole[c.s] && S.whole[c.s].due === day)) t += c.b - c.a + 1; }); return t; }
function place(S, today, iv) {
  if (iv < 7) return today + iv; let best = 1e9, at = iv;
  for (let x = iv - Math.round(iv * 0.2); x <= iv + Math.round(iv * 0.15); x++) { const c = loadOn(S, today + x) + Math.abs(x - iv); if (c < best) { best = c; at = x; } }
  return today + at;
}
const ayat = l => l.reduce((t, x) => t + x.b - x.a + 1, 0);

function addChunk(S, s, a, b, today, src, box, due) {
  const c = { id: S.id++, s, a, b, box, due, last: today, born: today, src, n: 0 }; S.ch.push(c); return c;
}
function learned(S, s, a, b, today) {
  const k = knownSet(S, s); for (let i = a; i <= b; i++) if (k[i]) return null;
  const c = addChunk(S, s, a, b, today, "new", 0, today + 1);
  const d = S.days[today] = S.days[today] || { n: 0, r: 0, p: [] }; d.n += b - a + 1;
  if (S.adj) S.adj = null; if (done(S, s) && S.next === s) S.next = null;
  startWhole(S, s, today + 2);
  return c;
}
function startWhole(S, s, due) { if (done(S, s) && !S.whole[s] && S.ch.filter(c => c.s === s).length > 1) { for (const end = due + 90; due < end && loadOn(S, due) > 0 && loadOn(S, due) + len(s) > DAILY;) due++; S.whole[s] = { box: 1, due, last: 0 }; } }
function step(box, waited) { let b = Math.min(IV.length - 1, box + 1); while (b < IV.length - 1 && IV[b] < waited) b++; return b; }   // remembered after a long wait counts for the wait
/* missed = list of ayah numbers. Returns the updated calendar for the item. */
function grade(S, it, missed, today) {
  const miss = new Set(missed);
  S.ch.forEach(c => {
    if (!it.ids.includes(c.id)) return;
    const bad = [...miss].filter(x => x >= c.a && x <= c.b);
    for (let i = c.a; i <= c.b; i++) { const k = c.s + ":" + i; if (miss.has(i)) S.weak[k] = Math.min(9, (S.weak[k] || 0) + 2); else if (S.weak[k]) { S.weak[k]--; if (!S.weak[k]) delete S.weak[k]; } }
    const early = c.due > today, waited = today - c.last;
    if (bad.length) { c.box = bad.length * 2 > c.b - c.a + 1 ? 0 : Math.max(0, c.box - (bad.length * 4 > c.b - c.a + 1 ? 2 : 1)); c.due = today + 1; }
    else if (!early) { c.box = c.n === 0 && c.src === "new" ? 1 : step(c.box, waited); c.due = 0; c.due = place(S, today, IV[c.box]); }
    else if (waited * 2 >= IV[c.box]) { const was = c.due; c.due = 0; c.due = Math.max(was, place(S, today, IV[c.box])); }   // recited a little early: count from today, so it is not asked again tomorrow
    c.last = today; c.n++;
  });
  if (it.whole && S.whole[it.s]) { const w = S.whole[it.s]; if (miss.size) { w.box = Math.max(1, w.box - 1); w.due = 0; w.due = place(S, today, 7); } else { w.box = w.last ? step(w.box, today - w.last) : 2; w.due = 0; w.due = place(S, today, IV[w.box]);
      S.ch.forEach(c => { if (c.s === it.s && IV[c.box] * 2 >= IV[w.box] && c.due < w.due) c.due = w.due; }); }      // the next whole recitation covers these portions
    w.last = today; }
  const d = S.days[today] = S.days[today] || { n: 0, r: 0, p: [] }; d.r += it.b - it.a + 1;
}

/* ---- already memorized ---- */
function markKnown(S, s, a, b, rusty, today) {
  const k = knownSet(S, s); let i = a, n = 0;
  const load = d => S.ch.reduce((t, c) => t + (c.due === d ? c.b - c.a + 1 : 0), 0);
  while (i <= b) {
    if (k[i]) { i++; continue; }
    let j = i; while (j < b && !k[j + 1]) j++;
    split(s, i, j, 10).forEach(([x, y]) => {
      let d = today + (rusty ? 0 : 2); while (load(d) >= 25 && d < today + 45) d++;       // spread them out, about 25 ayat a day
      addChunk(S, s, x, y, today, "known", rusty ? 0 : 3, d); n += y - x + 1;
    });
    i = j + 1;
  }
  if (done(S, s)) { if (S.next === s) S.next = null; startWhole(S, s, today + (rusty ? 7 : 14)); }
  S.adj = null; return n;
}
function forget(S, s, a, b) {
  const keep = [];
  S.ch.forEach(c => {
    if (c.s !== s || c.b < a || c.a > b) { keep.push(c); return; }
    if (c.a < a) keep.push(Object.assign({}, c, { id: S.id++, b: a - 1 }));
    if (c.b > b) keep.push(Object.assign({}, c, { id: S.id++, a: b + 1 }));
  });
  S.ch = keep; for (let i = a; i <= b; i++) delete S.weak[s + ":" + i];
  if (!done(S, s)) delete S.whole[s]; S.adj = null;
}

/* ---- similar verses: ayat in the juz that open with the same words ---- */
let GROUPS = null;
function groups() {
  if (GROUPS) return GROUPS;
  const mk = n => { const g = {}; D.s.forEach(s => s.a.forEach((a, i) => { const w = a.w.map(x => x.t); const k = w.slice(0, n).join(" "); if (w.length >= n || n === 3) (g[k] = g[k] || []).push([s.n, i + 1]); })); return g; };
  const out = [], used = new Set(), key = x => x.join(":");
  Object.entries(mk(3)).forEach(([p, l]) => { if (l.length > 1) { out.push({ p, l }); l.forEach(x => used.add(key(x))); } });
  Object.entries(mk(2)).forEach(([p, l]) => { if (l.length > 1 && l.length < 7 && l.some(x => !used.has(key(x)))) { const m = out.findIndex(g => g.l.every(x => l.some(y => key(x) === key(y)))); if (m >= 0) out.splice(m, 1); out.push({ p, l }); } });
  return GROUPS = out;
}
const text = (s, a) => words(s, a).map(x => x.t).join(" ");
/* One question: you are in this surah, the verse opens like this, how does it go on? */
function question(g, pick, rnd) {
  const [s, a] = g.l[pick], me = text(s, a), n = g.p.split(" ").length;
  const rest = ([x, y]) => words(x, y).slice(n).map(z => z.t).join(" ");
  const same = g.l.filter(x => text(x[0], x[1]) === me);
  let mode = "rest", right = rest([s, a]), opts;
  if (same.length > 1 || !right) {                                   // the same ayah twice: ask what follows it
    if (a >= len(s)) return null;
    mode = "after"; right = text(s, a + 1); opts = g.l.filter(x => x[1] < len(x[0])).map(x => text(x[0], x[1] + 1));
  } else opts = g.l.map(rest);
  opts = [...new Set(opts)].filter(x => x && x !== right); if (!opts.length) return null;
  opts = shuffle(opts, rnd).slice(0, 3); opts.splice(Math.floor(rnd() * (opts.length + 1)), 0, right);
  return { s, a, mode, open: mode === "rest" ? g.p : me, opts, right: opts.indexOf(right) };
}
function shuffle(l, rnd) { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }

root.H = { IV, dayNum, load, surah, len, words, meaning, effort, sum, fresh, clean, knownSet, count, done, chunkOf, split, order, nextSurah, nextPortion, portionsLeft, dueList, queue, loadOn, ayat, learned, grade, markKnown, forget, groups, question, shuffle, text, all: () => D.s, basmala: () => D.basmala };
})(typeof window !== "undefined" ? window : globalThis);
