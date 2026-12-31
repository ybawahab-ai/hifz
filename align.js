/* Compares what was heard (sounds from the voice engine) with what the passage should sound like.
   The passage is known, so this finds the cheapest way to explain the recitation: words said, words changed,
   words left out, going back to repeat, and extra words. */
(function (root) {
"use strict";
const FOLD = { "ɫ": "ل", "ʀ": "ر", "ŋ": "ن", "ɱ": "م", Q: "ق", T: "ط", B: "ب", J: "ج", D: "د" };
const VOW = { a: "a", i: "i", u: "u", "ā": "a", "ī": "i", "ū": "u" };
const NEAR = new Set("هح ءع صس ضد طت قك ذز ذظ زظ ثس غخ ضظ ذد".split(" ").flatMap(p => [p, p[1] + p[0]]));
const fold = l => { const o = []; for (const c of l) { if (c === "§") continue; const x = FOLD[c] || c; if (o[o.length - 1] !== x) o.push(x); } return o; };
const isV = c => VOW[c] !== undefined;
const gap = c => isV(c) ? 0.35 : 0.9;
function sub(a, b) { if (a === b) return 0; const p = isV(a), q = isV(b); if (p && q) return VOW[a] === VOW[b] ? 0.1 : 0.5; if (p !== q) return 1.3; return NEAR.has(a + b) ? 0.45 : 1; }
const SKIP = 2.0, SKIPW = 0.12, BACK = 1.8, JUNK = 2.4, JUNKP = 0.35, EARLY = 0.5;

/* exp = [[form, form, ...] per word], heard = [[sound, frame, confidence], ...] */
const PRE = [["ءaعūذu"], ["بiلɫāهi"], ["مiنa"], ["ششaيطāنi"], ["ررaجīم"], ["بiسمi"], ["لɫāهi"], ["ررaحمāنi"], ["ررaحīم", "ررaحīمi"]], PB = 5;
function align(exp0, heard, live, starts) {
  const P0 = PRE.length, exp = PRE.concat(exp0);                                        // isti'adha and basmala may come first; leaving them out is free
  const hs = []; heard.forEach(([p, f, c]) => { if (p === "§") return; const x = FOLD[p] || p; const l = hs[hs.length - 1]; if (l && l.p === x) { l.c = Math.max(l.c, c); return; } hs.push({ p: x, f, c }); });
  const AY = new Set((starts || []).map(x => x + P0));
  const W = exp.length, N = hs.length, st = [], B = [], G = [], F = [];                // st: state table
  for (let w = 0; w <= W; w++) { B.push(st.length); st.push({ t: "b", w }); G.push(st.length); st.push({ t: "g", w });
    if (w < W) F.push(exp[w].map(f => { const c = fold(f), s = st.length; c.forEach((p, k) => st.push({ t: "p", w, k, p })); return { c, s }; }).filter(f => f.c.length)); }
  const M = st.length, INF = 1e9; let cur = new Float32Array(M).fill(INF), prev; const ptr = new Int32Array((N + 1) * M).fill(-1);
  const relax = (i, s, v, from, used) => { if (v < cur[s] - 1e-6) { cur[s] = v; ptr[i * M + s] = from * 2 + (used ? 1 : 0); return true; } return false; };
  const settle = i => {                                                                  // moves that use no sound
    const pass = () => { let far = INF, farS = -1; for (let w = 0; w <= W; w++) { const b = B[w];
      if (cur[G[w]] < cur[b]) relax(i, b, cur[G[w]], G[w], 0);
      if (farS >= 0) relax(i, b, far + SKIP, farS, 0);
      const here = cur[b] - (AY.has(w) ? 0.15 : 0); if (here < far) { far = here; farS = b; } far += SKIPW;
      if (w < W) for (const f of F[w]) { const g = f.c; for (let k = 0; k < g.length; k++) { const from = k ? f.s + k - 1 : b; relax(i, f.s + k, cur[from] + gap(g[k]), from, 0); } relax(i, B[w + 1], cur[f.s + g.length - 1], f.s + g.length - 1, 0); } } };
    pass();
    let best = INF, bs = -1, any = false; for (let w = W; w >= 0; w--) { if (w >= P0 && bs >= 0 && best + BACK < cur[B[w]]) any = relax(i, B[w], best + BACK, bs, 0) || any; if (cur[B[w]] < best) { best = cur[B[w]]; bs = B[w]; } }
    if (any) pass();
  };
  cur[B[0]] = 0; ptr[B[PB]] = ptr[B[P0]] = B[0] * 2; cur[B[PB]] = cur[B[P0]] = 0; settle(0);
  for (let i = 1; i <= N; i++) {
    const h = hs[i - 1].p, ins = gap(h) * 0.9; prev = cur; cur = new Float32Array(M).fill(INF);
    for (const b of [B[0], B[PB], B[P0]]) relax(i, b, prev[b] + 0.7, b, 1);                 // a few stray sounds at the edges
    for (let w = 0; w <= W; w++) { const b = B[w], g = G[w]; relax(i, g, prev[b] + (w === W ? 0.7 : JUNK), b, 1); relax(i, g, prev[g] + (w === W ? 0.7 : JUNKP), g, 1);
      if (w < W) for (const f of F[w]) for (let k = 0; k < f.c.length; k++) { const s = f.s + k, from = k ? s - 1 : b; relax(i, s, prev[from] + sub(f.c[k], h), from, 1); relax(i, s, prev[s] + ins, s, 1); } }
    settle(i);
  }
  /* best end: after the last word, or earlier when the recitation stopped */
  let end = B[W], bv = cur[B[W]]; for (let w = P0; w < W; w++) { const v = cur[B[w]] + EARLY; if (v < bv) { bv = v; end = B[w]; } }
  if (live) for (let w = P0; w < W; w++) for (const f of F[w]) for (let k = 0; k < f.c.length; k++) if (cur[f.s + k] + EARLY < bv) { bv = cur[f.s + k] + EARLY; end = f.s + k; }
  const vis = exp.map(() => []); let i = N, s = end, open = null, last = -1, junk = [];
  const path = []; let guard = 0; while (guard++ < 1e6) { const p = ptr[i * M + s]; path.push([i, s]); if (p < 0) break; if (p & 1) i--; s = p >> 1; }
  path.reverse();
  let jn = 0, jw = 0; const flushJ = () => { if (jn >= 5 && jw < W && jw >= P0) junk.push({ w: jw - P0, n: jn }); jn = 0; };
  for (let z = 0; z < path.length; z++) { const [pi, ps] = path[z], x = st[ps], used = z > 0 && path[z - 1][0] < pi;
    if (x.t === "g") { if (used) { jn++; jw = x.w; } } else if (x.t === "b") { flushJ(); open = null; }
    if (x.t === "p") { flushJ(); if (!open || open.w !== x.w || x.k <= open.k && !(used && path[z - 1][1] === ps)) { open = { w: x.w, k: -1, cost: 0, use: 0, len: 0, vow: [] }; vis[x.w].push(open); last = Math.max(last, x.w); }
      const same = z > 0 && path[z - 1][1] === ps, h = used ? hs[pi - 1] : null; if (same) { open.cost += gap(h.p); if (isV(h.p) && h.c >= 0.9 && !isV(x.p)) open.tail = [x.k, h.p]; }
      else if (used) { const c = sub(x.p, h.p); open.cost += c; if (c < 0.6) open.use += gap(x.p); if (c === 0.5 && x.k > 0) open.vow.push([x.k, x.p, h.p, h.c]); } else open.cost += gap(x.p);
      open.k = x.k; if (!same) open.len += gap(x.p); } }
  flushJ();
  const word = exp.map((f, w) => { const v = vis[w]; if (!v.length) return { s: "skip", r: 1 }; const b = v.reduce((m, x) => x.cost / x.len < m.cost / m.len ? x : m); const full = Math.max(...F[w].map(q => q.c.reduce((t, c) => t + gap(c), 0))); const r = b.cost / Math.max(b.len, 0.5);
    const n = F[w].find(q => q.c.length - 1 >= b.k), ends = f.map(q => q[q.length - 1]).filter(isV).map(c => VOW[c]);
    /* said with an ending vowel that the word cannot have here */
    const end = b.tail && b.tail[0] === b.k && ends.length && !ends.includes(VOW[b.tail[1]]); return { s: b.use < 0.25 * b.len ? "skip" : r > 0.42 ? "bad" : "ok", r, vow: b.vow.filter(q => q[3] >= 0.9 && n && (q[0] < n.c.length - 1 || w + 1 < W && !AY.has(w + 1))).concat(end ? [b.tail] : []) }; });
  return { word: word.slice(P0), last: last - P0, junk, cost: bv, heard: N };
}
root.ALIGN = align;
})(typeof window !== "undefined" ? window : globalThis);
