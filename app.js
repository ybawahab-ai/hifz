(() => {
"use strict";
const KEY = "hifz.v1", APP = "hifz", VER = "20261231-1154";
const $ = s => document.querySelector(s), app = $("#app"), nav = $("#nav");
const RECS = {
  muallim: { name: "Al-Husary, teaching pace", dir: "Husary_Muallim_128kbps" },
  husary: { name: "Al-Husary", dir: "Husary_128kbps" },
  minshawi: { name: "Al-Minshawi", dir: "Minshawy_Murattal_128kbps" },
  alafasy: { name: "Mishary Alafasy", dir: "Alafasy_128kbps" }
};
const AUDIO = "https://everyayah.com/data/";
let S, tab = "today", view = null, today = H.dayNum(Date.now());

/* ================= saving ================= */
let dbp = null;
const db = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open(APP, 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const idb = (mode, f) => db().then(d => new Promise((ok, no) => { const t = d.transaction("kv", mode), q = f(t.objectStore("kv")); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); }));
let saveBad = false;
let seenAt = 0;
function save() {
  S.at = seenAt = Math.max(Date.now(), seenAt + 1); const j = JSON.stringify(S);
  try { localStorage.setItem(KEY, j); localStorage.setItem(KEY + ".at", S.at); saveBad = false; } catch (e) { if (!saveBad) toast("Could not save on this phone. Free some space, or save a backup."); saveBad = true; }
  idb("readwrite", s => { s.put(j, "state"); return s.put(j, "snap-" + today % 14); }).catch(() => {});
}
/* The app can be open twice, in Chrome and from the home screen. The older window takes over what the newer one saved, so it can never overwrite it. */
function other() {
  let x = null; try { if (+localStorage.getItem(KEY + ".at") > seenAt) x = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!x || !S || !((x.at || 0) > seenAt)) return false;
  hush(); micStop(); awake(false); REC = null; document.querySelectorAll("dialog").forEach(d => d.remove()); S = H.clean(x); seenAt = x.at;
  if (view) { view = null; if (history.state && history.state.v) { skipPop = true; history.back(); } }
  draw(); toast("Updated with what you did in the other window."); return true;
}
async function read() {
  let a = null, b = null;
  try { a = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  try { b = JSON.parse(await Promise.race([idb("readonly", s => s.get("state")), new Promise(r => setTimeout(r, 1500))])); } catch (e) {}
  return H.clean(!a ? b : !b ? a : (b.at || 0) > (a.at || 0) ? b : a);
}

/* ================= helpers ================= */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pl = (n, w, p) => n + " " + (n === 1 ? w : p || w + "s");
const ayt = n => n + " " + (n === 1 ? "ayah" : "ayat");
const arNum = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const range = (s, a, b) => a === 1 && b === H.len(s) ? "whole surah" : a === b ? "ayah " + a : `ayat ${a} to ${b}`;
const name = s => H.surah(s).en;
const when = d => { const n = d - today; return n <= 0 ? "due now" : n === 1 ? "tomorrow" : `in ${n} days`; };
let toastT; function toast(m) { const t = $("#toast"); t.textContent = m; t.className = "on"; clearTimeout(toastT); toastT = setTimeout(() => t.className = "", 3800); }
const IC = {
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z"/></svg>', stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  mic: '<svg viewBox="0 0 24 24" class="ln"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
  go: '<svg viewBox="0 0 24 24" class="ln"><path d="M9 5l7 7-7 7"/></svg>', ok: '<svg viewBox="0 0 24 24" class="ln"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>', back: '<svg viewBox="0 0 24 24" class="ln"><path d="M15 5l-7 7 7 7"/></svg>', x: '<svg viewBox="0 0 24 24" class="ln"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  today: '<svg viewBox="0 0 24 24" class="ln"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
  surahs: '<svg viewBox="0 0 24 24" class="ln"><path d="M12 6.5C10 5 7 4.500 3.500 4.500v14C7 18.500 10 19 12 20.500c2-1.500 5-2 8.500-2v-14C17 4.500 14 5 12 6.500zM12 6.500v14"/></svg>',
  practice: '<svg viewBox="0 0 24 24" class="ln"><path d="M4 8h12l-3-3M20 16H8l3 3"/></svg>', more: '<svg viewBox="0 0 24 24" class="ln"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>'
};
/* One ayah as words. mode(i) gives a class for word i. */
function verse(s, a, o) {
  o = o || {}; const w = H.words(s, a);
  return `<span class="ay" data-ay="${a}">` + w.map((x, i) => { const c = o.cls ? o.cls(i) : ""; return `<span class="w ${c}" data-w="${i}"${o.tap ? ` data-act="${o.tap}" data-a="${a}"` : ""}>${x.t}</span>${x.p ? `<span class="pm ${c}">${x.p}</span>` : ""}`; }).join(" ") + (o.num === false ? "" : ` <span class="num"${o.ntap ? ` data-act="${o.ntap}" data-a="${a}"` : ""}>۝${arNum(a)}</span>`) + "</span>";
}
function mean(s, a, always) {
  if (S.set.mean === "off" && !always) return "";
  const g = H.surah(s).a[a - 1].g, m = H.meaning(s, a);
  if (S.set.mean === "words" && g && !always) return `<p class="mean" dir="rtl" lang="ar">${esc(g)}</p>`;
  if (S.set.mean === "words" && !always) return `<p class="mean" dir="rtl" lang="ar">${esc(m.t)}</p>`;
  return `<p class="mean" dir="rtl" lang="ar">${m.from !== a ? `<i>(من الآية ${arNum(m.from)})</i> ` : ""}${esc(m.t)}</p>`;
}
const quran = (html, cls) => `<div class="q ${cls || ""}" dir="rtl" lang="ar">${html}</div>`;

/* ================= sound ================= */
const el = new Audio(); el.preload = "auto"; let tok = 0, raf = 0, TM = {}, blobs = new Map();
const url = (s, a, r) => AUDIO + RECS[r || S.set.rec].dir + "/" + String(s).padStart(3, "0") + String(a).padStart(3, "0") + ".mp3";
const times = r => TM[r] || (TM[r] = fetch("data/t-" + r + ".json?v=" + VER).then(x => x.ok ? x.json() : {}).catch(() => { delete TM[r]; return {}; }));
/* Sound that was heard once is kept on the phone when the audio site allows it. */
async function src(u) {
  if (blobs.has(u)) return blobs.get(u);
  let r = null;
  try {
    const c = await caches.open("hifz-audio"); r = await c.match(u);
    if (!r) { const f = await fetch(u, { mode: "cors" }); if (f.ok) { c.put(u, f.clone()).catch(() => {}); r = f; } }
    if (r) { const b = URL.createObjectURL(await r.blob()); if (blobs.size > 60) { const k = blobs.keys().next().value; URL.revokeObjectURL(blobs.get(k)); blobs.delete(k); } blobs.set(u, b); return b; }
  } catch (e) {}
  return u;
}
const warm = l => l.forEach(([s, a]) => src(url(s, a)));
function hush() { tok++; cancelAnimationFrame(raf); el.pause(); el.onended = el.onerror = el.onplaying = null; document.querySelectorAll(".w.now").forEach(x => x.classList.remove("now")); }
/* Resolves "end", "stop" or "fail". */
async function say(s, a, box) {
  hush(); const me = tok, T = (await times(S.set.rec))[s + ":" + a] || [], u = await src(url(s, a)); if (me !== tok) return "stop";
  return new Promise(ok => {
    const stopWatch = setInterval(() => { if (me !== tok) fin("stop"); }, 120);
    let slow = setTimeout(() => fin("fail"), 12000);
    const fin = r => { clearInterval(stopWatch); clearTimeout(slow); if (me === tok) { cancelAnimationFrame(raf); paint(-1); el.onended = el.onerror = null; } ok(r); };
    let last = -2;
    const paint = i => { if (i === last) return; last = i; const p = box && document.querySelector(box); if (!p) return; p.querySelectorAll(".w.now").forEach(x => x.classList.remove("now")); if (i >= 0) { const w = p.querySelector(`[data-ay="${a}"] [data-w="${i}"]`); if (w) w.classList.add("now"); } };
    const tick = () => { if (me !== tok) return; const t = el.currentTime * 1000; let i = -1; for (let z = 0; z < T.length && T[z + 2] <= t; z += 4) i = T[z]; paint(i); raf = requestAnimationFrame(tick); };
    el.src = u; el.playbackRate = S.set.rate; el.preservesPitch = true;
    el.onplaying = () => { clearTimeout(slow); cancelAnimationFrame(raf); tick(); }; el.onended = () => fin("end"); el.onerror = () => fin("fail");
    el.play().catch(e => fin(e && e.name === "NotAllowedError" ? "stop" : "fail"));
  });
}
const wait = ms => { const me = tok; return new Promise(ok => { const t0 = Date.now(), f = () => me !== tok ? ok(false) : Date.now() - t0 >= ms ? ok(true) : setTimeout(f, 60); f(); }); };
async function sayRun(s, a, b, box, on) {
  for (let i = a; i <= b; i++) { if (on) on(i); if (i < b) warm([[s, i + 1]]); const r = await say(s, i, box); if (r !== "end") { if (r === "fail") noSound(); return r; } }
  return "end";
}
const noSound = () => toast("The reciter's sound did not load. Check your internet; you can go on without it.");
let lock = null; async function awake(on) { try { if (on && !lock) { lock = await navigator.wakeLock.request("screen"); lock.onrelease = () => lock = null; } else if (!on && lock) { lock.release(); lock = null; } } catch (e) {} }

/* ================= frame ================= */
function draw() { today = H.dayNum(Date.now()); document.documentElement.dataset.theme = S.set.theme; document.documentElement.style.setProperty("--qs", S.set.font + "px"); if (!S.setup) return setup(); if (view) return view.draw(); nav.hidden = false; app.className = "";
  app.innerHTML = { today: tToday, surahs: tSurahs, practice: tPractice, more: tMore }[tab]();
  nav.innerHTML = [["today", "Today"], ["surahs", "Surahs"], ["practice", "Practice"], ["more", "Settings"]].map(([k, l]) => `<button data-act="tab" data-k="${k}"${tab === k ? ' aria-current="page"' : ""}>${IC[k]}<span>${l}</span></button>`).join(""); }
function open(v) { hush(); $("#toast").className = ""; if (!view) history.pushState({ v: 1 }, ""); view = v; nav.hidden = true; draw(); scrollTo(0, 0); }
function close(fromPop) { if (!view) return; const v = view; hush(); micStop(); awake(false); view = null; if (v.leave) v.leave(); if (!fromPop && history.state && history.state.v) { skipPop = true; history.back(); } draw(); scrollTo(0, 0); }
let skipPop = false;
addEventListener("popstate", () => { if (skipPop) { skipPop = false; return; } if (view) close(true); });
const top_ = (title, sub, prog, back) => `<header class="bar"><button class="ib" data-act="close" aria-label="${back ? "Back" : "Close"}">${back ? IC.back : IC.x}</button><div><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</div></header>${prog == null ? "" : `<div class="prog"><i style="width:${Math.round(prog * 100)}%"></i></div>`}`;

/* ================= first day ================= */
function setup() {
  nav.hidden = true; app.className = "setup";
  app.innerHTML = `<h1>Juz 30, by heart</h1><p class="lead">Read a few ayat at night, then say them from memory. Tap the hidden words one by one to check, or recite aloud and let the app mark wrong words and skips.</p>
    <h2>How much each night?</h2>${sizes()}
    <h2>Start from</h2><div class="opts">${[["short", "The short surahs", "An-Nas, then back toward An-Naba"], ["long", "An-Naba", "In the order of the mushaf"]].map(([k, t, d]) => `<button class="opt" data-act="set" data-k="order" data-v="${k}" aria-pressed="${S.set.order === k}"><b>${t}</b><small>${d}</small></button>`).join("")}</div>
    <button class="big" data-act="su-done">Start</button>
    <p class="fine">Already know some surahs? Open any surah, look at it, and decide there.</p>
    <p class="fine">Coming from another phone? <button class="link" data-act="restore">Restore a backup</button></p>`;
}
const sizes = () => `<div class="opts three">${[[3, "Light", "about 3 ayat"], [5, "Steady", "about 5 ayat"], [8, "Strong", "about 8 ayat"]].map(([k, t, d]) => `<button class="opt" data-act="set" data-k="size" data-v="${k}" aria-pressed="${S.set.size === k}"><b>${t}</b><small>${d}</small></button>`).join("")}</div><p class="fine">A short surah stays in one piece, and a very long ayah counts as two or three.</p>`;

/* ================= Today ================= */
/* Home holds one plan with one main button. Everything else opens from a row. */
const goRow = (act, t, d, x) => `<button class="gor" data-act="${act}"${x && x.at || ""}><span class="gr"><b>${t}</b>${d ? `<small>${d}</small>` : ""}</span>${x && x.end || ""}${IC.go}</button>`;
const bar = (n, t) => `<div class="prog"><i style="width:${(n / t * 100).toFixed(1)}%"></i></div>`;
const nextDue = () => S.ch.map(c => c.due).concat(Object.values(S.whole).map(w => w.due)).sort((a, b) => a - b)[0];
const resting = l => H.ayat(H.dueList(S, today)) - H.ayat(l);              // due, but more than fits in today
let over_ = 0;
function tToday() {
  const l = H.queue(S, today), rest = resting(l), p = H.nextPortion(S, today), d = S.days[today] || { n: 0, r: 0, p: [] }, total = H.count(S), hr = new Date().getHours(), cur = S.cur, wait_ = rest > 45 && over_ !== today && !d.n;
  const step = (state, t, sub, act, end) => `<li class="${state}"><i class="dot">${state === "did" ? IC.ok : ""}</i>${act ? goRow(act, t, sub, { end }) : `<span class="gr"><b>${t}</b>${sub ? `<small>${sub}</small>` : ""}</span>`}</li>`;
  const st = [];
  if (l.length) st.push(step("now", `Review ${ayt(H.ayat(l))}`, `${l.slice(0, 3).map(x => name(x.s)).filter((x, i, a) => a.indexOf(x) === i).join(", ")}${l.length > 3 ? ` and ${l.length - 3} more` : ""}. About ${pl(Math.max(1, Math.round(H.ayat(l) * 11 / 60)), "minute")}.${rest ? ` ${ayt(rest)} more can wait.` : ""}`));
  else if (total) st.push(step("did", d.r ? `Reviewed ${ayt(d.r)}` : "No reviews today", rest ? `Enough for today. ${ayt(rest)} more can wait.` : `Next review ${when(nextDue())}`));
  if (d.n) st.push(step("did", `Learned ${ayt(d.n)}`, "They come back tomorrow morning"));
  else if (p && wait_) st.push(step("later", "New ayat can wait", "First catch up on your reviews, a little each day."));
  else if (p) st.push(step(l.length ? "later" : "now", `Learn ${name(p.s)}`, `New, ${range(p.s, p.a, p.b)}${p.a === 1 && p.b === H.len(p.s) ? `, ${ayt(p.b)}` : ""}`, "portion", `<span class="arn">${H.surah(p.s).ar}</span>`));
  const done = !l.length && (d.n || !p || wait_);
  const main = cur ? `<button class="big" data-act="resume">Continue ${name(cur.s)}</button><p class="mid"><button class="link" data-act="dropcur">Discard the unfinished session</button></p>`
    : l.length ? `<button class="big" data-act="rev">Start review</button>${wait_ && p ? `<p class="mid"><button class="link" data-act="over">Learn new ayat anyway</button></p>` : ""}`
    : wait_ && p ? `<p class="mid"><button class="link" data-act="over">Learn new ayat anyway</button></p>` : p && !d.n ? `<button class="big" data-act="learn">Start learning</button>` : p ? `<button class="ghost wide" data-act="portion">Learn one more portion</button>` : "";
  const extra = !cur && !l.length && rest ? `<p class="mid"><button class="link" data-act="rev" data-more="1">Review more now</button></p>` : "";
  const pr = prayers(), k = pr.filter(x => (d.p || []).includes(x.s + ":" + x.a + "-" + x.b)).length;
  return `<header class="home"><h1>${hr >= 3 && hr < 12 ? "Good morning" : hr < 17 && hr >= 12 ? "Good afternoon" : "Good evening"}</h1><p>${total ? `${total} of 564 ayat by heart` : "Your first portion is ready"}</p>${total ? bar(total, 564) : ""}</header>
    <section class="card plan"><h2>${!p && !l.length ? "Juz 30 is complete" : cur ? "Pick up where you stopped" : done ? "Done for today" : "Today's plan"}</h2><ol>${st.join("")}</ol>${main}${extra}</section>
    ${pr.length ? `<section class="card rows">${goRow("prayers", "Recite in your prayers", k ? `${k} of ${pr.length} done today` : `${pl(pr.length, "portion")} to use today`)}</section>` : ""}`;
}
function portionView() {
  open({ draw() { const p = H.nextPortion(S, today); app.className = "ses"; if (!p) return close(); const t = H.len(p.s);
    app.innerHTML = top_("New portion", title(p), null, 1) + `<span class="arn xl">${H.surah(p.s).ar}</span><div class="card">${p.a === 1 ? quran(H.basmala(), "bas") : ""}${quran(seq(p.a, p.b).map(i => verse(p.s, i)).join(" "), "read")}</div>
      ${t > 1 ? `<div class="row adj"><button class="ghost sm" data-act="adj" data-d="-1" ${p.b <= p.a ? "disabled" : ""}>One ayah less</button><button class="ghost sm" data-act="adj" data-d="1" ${p.b >= p.max ? "disabled" : ""}>One ayah more</button></div>` : ""}
      <p class="mid"><button class="link" data-act="surah" data-s="${p.s}">${H.count(S, p.s) ? "Open the whole surah" : "I may already know this surah"}</button></p><p class="fine mid">To learn a different surah, open it in Surahs and tap "Learn this next".</p><div class="stick"><button class="big" data-act="learn">Start learning</button></div>`; } });
}
function prayersView() {
  open({ draw() { const d = S.days[today] || { p: [] }; app.className = "surah"; app.innerHTML = top_("In your prayers", "New and weak portions come first", null, 1) + `<section class="card"><p>Recite these in your prayers today. Tick them as you go.</p><ul class="ticks">${prayers().map(x => { const k = x.s + ":" + x.a + "-" + x.b, on = d.p && d.p.includes(k); return `<li><button data-act="pray" data-k="${k}" aria-pressed="${!!on}"><i></i><span>${name(x.s)}, ${range(x.s, x.a, x.b)}</span><span class="arn">${H.surah(x.s).ar}</span></button></li>`; }).join("")}</ul></section>`; } });
}
const title = x => `${name(x.s)}, ${range(x.s, x.a, x.b)}`;
function left() { const n = H.portionsLeft(S), f = H.all().filter(x => H.done(S, x.n)).length; return `${f} of 37 surahs complete. ${n ? `About ${pl(n, "portion")} left at this pace.` : ""}`; }
function week() { let h = ""; for (let i = 6; i >= 0; i--) { const d = S.days[today - i], n = new Date((today - i) * 864e5).getUTCDay(); h += `<i class="${d && (d.n || d.r) ? "on" : ""}${i ? "" : " t"}">${"SMTWTFS"[n]}</i>`; } return `<div class="week" role="img" aria-label="Days practised in the last week">${h}</div>`; }
function prayers() {
  const l = S.ch.slice().sort((x, y) => (y.born === today || y.born === today - 1 ? 1 : 0) * (y.src === "new" ? 1 : 0) - (x.born === today || x.born === today - 1 ? 1 : 0) * (x.src === "new" ? 1 : 0) || weakOf(y) - weakOf(x) || x.due - y.due || x.id - y.id);
  const d = S.days[today]; if (d && d.p.length) { const keep = d.p.map(k => { const [s, r] = k.split(":"), [a, b] = r.split("-"); return { s: +s, a: +a, b: +b }; }).filter(x => H.surah(x.s)); const ks = new Set(d.p); return keep.concat(l.filter(c => !ks.has(c.s + ":" + c.a + "-" + c.b))).slice(0, 5).sort((x, y) => y.s - x.s || x.a - y.a); }
  return l.slice(0, 5).sort((x, y) => y.s - x.s || x.a - y.a);
}
const weakOf = c => { let t = 0; for (let i = c.a; i <= c.b; i++) t += S.weak[c.s + ":" + i] || 0; return t; };
function map() { return `<div class="map" dir="rtl">${H.all().map(x => { const n = H.count(S, x.n), t = x.a.length, cs = S.ch.filter(c => c.s === x.n), late = cs.some(c => c.due <= today); return `<button data-act="surah" data-s="${x.n}" class="${n === t ? "full" : ""}${late ? " late" : ""}" style="--f:${Math.round(n / t * 100)}%" aria-label="${x.en}: ${n} of ${t} ayat${late ? ", review due" : ""}"><span class="arn">${x.ar}</span></button>`; }).join("")}</div>`; }

/* ================= Surahs ================= */
let segS = "list";
function tSurahs() {
  const n = H.count(S), late = x => S.ch.some(c => c.s === x && c.due <= today) || S.whole[x] && S.whole[x].due <= today;
  return `<header class="hd"><div><h1>Surahs</h1></div></header>
  <section class="card"><div class="pgh"><b>${n} of 564 ayat</b>${week()}</div>${bar(n, 564)}<p class="fine">${left()}</p></section>
  <div class="seg" role="group" aria-label="Show as">${[["list", "List"], ["map", "Map"]].map(([k, t]) => `<button data-act="seg" data-k="${k}" aria-pressed="${segS === k}">${t}</button>`).join("")}</div>
  ${segS === "map" ? `${map()}<p class="fine">Filled means known. A dot means a review is due.</p>` : `<ul class="list">${H.all().slice().reverse().map(x => { const n = H.count(S, x.n), t = x.a.length; return `<li><button data-act="surah" data-s="${x.n}"><i class="dot ${n === t ? "full" : n ? "part" : ""}">${n === t ? IC.ok : ""}</i><span class="gr"><b>${x.en}</b><small>${n === t ? "Known" : n ? `${n} of ${t} ayat known` : ayt(t)}${late(x.n) ? ` <em>Review due</em>` : ""}</small></span><span class="arn">${x.ar}</span></button></li>`; }).join("")}</ul>`}`;
}
const stale = s => { const c = S.cur; if (c && (c.s === s || c.steps.some(x => x.it && x.it.s === s))) S.cur = null; };
function surahView(s) {
  let sel = null, playing = 0, mark = false, test = null, asking = !S.asked[s] && !H.count(S, s);
  const v = { draw() {
    const x = H.surah(s), t = x.a.length, k = H.knownSet(S, s), n = H.count(S, s), full = n === t, nx = H.nextSurah(S) === s; app.className = "surah";
    if (test) { app.className = "ses"; app.innerHTML = top_("Test yourself", x.en) + `<p class="how">Recite it from memory. This does not change your plan.</p>` + test.html() + `<div class="stick">${test.foot()}</div>`; return; }
    app.innerHTML = top_(x.en, `${ayt(t)}${full ? ", known" : n ? `, ${n} known` : ""}${n ? `. Next review ${when(Math.min(...S.ch.filter(c => c.s === s).map(c => c.due), S.whole[s] ? S.whole[s].due : 1e9)).replace("due now", "today")}` : ""}`, null, 1) + `<div class="acts">
      ${S.set.sound ? `<button class="ghost" data-act="sv-play">${playing ? IC.stop + "Stop" : IC.play + "Listen"}</button>` : ""}${full ? "" : `<button class="ghost" data-act="sv-next" ${nx ? "disabled" : ""}>${nx ? "Next to learn" : "Learn this next"}</button>`}<button class="ghost" data-act="${n ? "sv-recite" : "sv-test"}">${n ? "Recite it" : "Test myself"}</button></div>
      ${full || asking ? "" : `${mark ? `<section class="card known">` + `<h2>How far do you know it?</h2><label class="num2">Up to ayah <select id="kto">${x.a.map((_, i) => `<option ${i + 1 === t ? "selected" : ""}>${i + 1}</option>`).join("")}</select></label><div class="row"><button class="big" data-act="sv-know" data-r="0">I know it well</button><button class="ghost" data-act="sv-know" data-r="1">It is rusty</button></div><p class="fine">Known well: first review in a few days. Rusty: review starts today.</p>`  + "</section>" : `<p class="mid"><button class="link" data-act="sv-mark">${n ? "I know more of it" : "I already know this surah, or part of it"}</button></p>`}`}
      <p class="fine mid">Tap an ayah for its meaning${S.set.sound ? " and to hear it" : ""}.</p>
      ${quran(`<p class="bas">${H.basmala()}</p>` + x.a.map((_, i) => `<button class="line${k[i + 1] ? " kn" : ""}${sel === i + 1 ? " sel" : ""}${S.weak[s + ":" + (i + 1)] ? " wk" : ""}" data-act="sv-a" data-a="${i + 1}">${verse(s, i + 1)}</button>${sel === i + 1 ? `<div class="under" dir="ltr">${H.surah(s).a[i].g ? `<p class="mean" dir="rtl" lang="ar">${esc(H.surah(s).a[i].g)}</p>` : ""}${mean(s, i + 1, true)}${S.set.sound ? `<div class="row"><button class="ghost sm" data-act="sv-hear" data-a="${i + 1}">${IC.play}Hear it</button><button class="ghost sm" data-act="sv-from" data-a="${i + 1}">Play from here</button></div>` : ""}</div>` : ""}`).join(""), "read")}
      ${n && (S.ch.filter(c => c.s === s).length > 1 || S.whole[s]) ? `<section class="card"><h2>Review dates</h2><ul class="mini">${S.ch.filter(c => c.s === s).sort((a, b) => a.a - b.a).map(c => `<li>${range(s, c.a, c.b).replace(/^./, z => z.toUpperCase())}: ${when(c.due)}</li>`).join("")}${S.whole[s] ? `<li>All together: ${when(S.whole[s].due)}</li>` : ""}</ul></section>` : ""}${n ? `<p class="mid"><button class="link" data-act="sv-forget">Mark as not memorized</button></p>` : ""}${asking ? `<div class="stick askbar"><p>Do you know ${x.en} by heart?</p><div><button data-act="sv-ans" data-r="no">Not yet</button><button data-act="sv-ans" data-r="part">Part of it</button><button data-act="sv-ans" data-r="1">Rusty</button><button data-act="sv-ans" data-r="0" class="yes">Yes, well</button></div></div>` : ""}`;
  }, act: {
    close: () => { if (!test) return close(); micStop(); test = null; v.draw(); scrollTo(0, 0); },
    "sv-play": async () => { if (playing) { hush(); playing = 0; return v.draw(); } from(1); },
    "sv-from": e => from(+e.dataset.a),
    "sv-hear": async e => { const r = await say(s, +e.dataset.a, ".read"); if (r === "fail") noSound(); },
    "sv-a": e => { const a = +e.dataset.a; if (playing) { hush(); playing = 0; } sel = sel === a ? null : a; const y = scrollY; v.draw(); scrollTo(0, y); },
    "sv-next": () => { S.next = s; S.adj = null; save(); toast(`${name(s)} is next to learn.`); v.draw(); },
    "sv-ans": e => { const r = e.dataset.r; S.asked[s] = 1; asking = false; if (r === "0" || r === "1") { stale(s); H.markKnown(S, s, 1, H.len(s), r === "1", today); toast(r === "1" ? `${name(s)} is in your reviews from today.` : `${name(s)} is marked as known. First review in a few days.`); } else if (r === "part") mark = true; else toast("It stays in your list to learn."); save(); v.draw(); if (mark) scrollTo(0, 0); },
    "sv-test": () => { test = recall({ s, a: 1, b: H.len(s) }); v.draw(); scrollTo(0, 0); },
    "r-save": () => { const m = test.missed(); test = null; v.draw(); scrollTo(0, 0); toast(m.length ? `${ayt(m.length)} to fix. Say how well you know it.` : "No slips. Say how well you know it."); if (!S.asked[s]) asking = true; v.draw(); },
    "sv-mark": () => { mark = true; v.draw(); },
    "sv-know": e => { const to = +$("#kto").value, r = e.dataset.r === "1", n = (stale(s), H.markKnown(S, s, 1, to, r, today)); save(); S.asked[s] = 1; save(); mark = false; v.draw(); toast(`${ayt(n)} added to your reviews.`); },
    "sv-recite": () => { const k = H.knownSet(S, s); let a = 1; while (!k[a]) a++; let b = a; while (k[b + 1]) b++; const ids = S.ch.filter(c => c.s === s && c.a >= a && c.b <= b).map(c => c.id); const f = () => startReview([{ s, a, b, ids, whole: b - a + 1 === H.len(s) }]); S.cur ? ask("Leave the unfinished session?", title(S.cur) + " is not finished.", "Recite this one", f) : f(); },
    "sv-forget": () => ask(`Mark ${name(s)} as not memorized?`, "Its review dates are removed, and it goes back to the list to learn.", "Mark as not memorized", () => { stale(s); H.forget(S, s, 1, H.len(s)); save(); v.draw(); })
  }, leave() { playing = 0; } };
  async function from(a) { sel = null; playing = 1; v.draw(); awake(true); const r = await sayRun(s, a, H.len(s), ".read", i => { const l = document.querySelector(`.read [data-ay="${i}"]`); if (l) l.scrollIntoView({ block: "center", behavior: "smooth" }); }); if (view === v && r !== "stop") { playing = 0; const y = scrollY; v.draw(); scrollTo(0, y); awake(false); } }
  open(v);
}
function ask(t, d, yes, f) { const b = document.createElement("dialog"); b.innerHTML = `<h2>${t}</h2><p>${d}</p><div class="row"><button class="big" value="1">${yes}</button><button class="ghost" value="0">Cancel</button></div>`; document.body.append(b); b.onclick = e => { if (e.target.value === "1") { b.close(); f(); } else if (e.target.value === "0" || e.target === b) b.close(); }; b.onclose = () => b.remove(); b.showModal(); }

/* ================= session: learn, review, repair ================= */
/* steps: listen | echo(i) | hide(i) | join(i) | full | recite(item) | done */
function learnSteps(p) {
  const st = [{ t: "listen" }];
  for (let i = p.a; i <= p.b; i++) { st.push({ t: "echo", i }, { t: "hide", i }); if (i > p.a || H.knownSet(S, p.s)[i - 1]) st.push({ t: "join", i }); }
  if (p.b > p.a) st.push({ t: "full" }); st.push({ t: "done" }); return st;
}
function startLearn() { const p = H.nextPortion(S, today); if (!p) return; S.cur = { kind: "learn", s: p.s, a: p.a, b: p.b, i: 0, steps: learnSteps(p) }; save(); session(); }
function startReview(q) { S.cur = { kind: "rev", s: q[0].s, a: q[0].a, b: q[0].b, i: 0, tot: q.length, ok: 0, steps: q.map(it => ({ t: "recite", it })).concat({ t: "done" }) }; save(); session(); }
function session() {
  const C = S.cur; let L = {};                       // L = state of the step on screen
  const st = () => C.steps[C.i], at = () => { const x = st(); return x && x.it ? x.it : { s: x && x.s || C.s, a: C.a, b: C.b }; };
  const enter = () => { hush(); micStop(); L = {}; const x = st(); if (x.t === "echo") { L.r = 0; } if (x.t === "hide") { const n = H.words(x.s || C.s, x.i).length; veil(n < 4 || x.lv > 1 ? 3 : 1); }; if (x.t === "full" || x.t === "recite" || x.t === "join") L.R = recall(rangeOf(x)); };
  /* hide words: level 1 every other word, level 3 all of them. L.up = hidden words */
  const veil = lv => { const x = st(), s = x.s || C.s; L = { lv, up: new Set(H.words(s, x.i).map((_, i) => i).filter(i => hid(s, x.i, i, lv))), was: {} }; };
  const rangeOf = x => x.t === "recite" ? x.it : x.t === "join" ? { s: x.s || C.s, a: x.i - 1, b: x.i } : { s: C.s, a: C.a, b: C.b };
  const go = () => { C.i++; const x = st(); if (x && x.t === "done") finish(); if (x && x.t === "recite") { C.s = x.it.s; C.a = x.it.a; C.b = x.it.b; } save(); enter(); v.draw(); scrollTo(0, 0); auto(); };
  const auto = () => { const x = st(); if (x.t === "listen") return; if (x.t === "echo" && S.set.sound) A["echo"](); };
  function finish() { if (C.kind === "learn" && !C.saved) { H.learned(S, C.s, C.a, C.b, today); C.saved = true; } }
  const v = { draw() {
    const x = st(), n = C.steps.length; app.className = "ses"; const s = x.s || C.s;
    const head = (h, sub) => C.kind !== "learn" ? top_(h, sub, C.i / Math.max(1, n - 1)) : top_(h, sub) + stages();
    const stages = () => { const g = z => z.t === "listen" ? 0 : z.t === "full" ? 2 : 1, me = g(x), all = C.steps.filter(z => z.t !== "done"), at = C.steps.slice(0, C.i).filter(z => z.t !== "done"); let two = all.some(z => z.t === "full"); return `<ol class="stg" aria-label="Stages">${["Read", C.b > C.a ? "Ayah by ayah" : "By heart", "All together"].slice(0, two ? 3 : 2).map((t, k) => { const N = all.filter(z => g(z) === k).length, d = at.filter(z => g(z) === k).length; return `<li class="${k === me ? "on" : ""}"${k === me ? ' aria-current="step"' : ""}><i><b style="width:${k < me ? 100 : k > me ? 0 : Math.round(d / N * 100)}%"></b></i>${t}</li>`; }).join("")}</ol>`; };
    const foot = h => `<div class="stick">${h}</div>`;
    if (x.t === "listen" && !S.set.sound) app.innerHTML = head("Read first", title(C)) + `<p class="how">Read it slowly once or twice, with the meaning.</p><div class="lis">${C.a === 1 ? quran(H.basmala(), "bas") : ""}${seq(C.a, C.b).map(i => `<div class="vb">${quran(verse(C.s, i))}${mean(C.s, i)}</div>`).join("")}</div>` + foot(`<button class="big" data-act="go">I read it</button>`);
    else if (x.t === "echo" && !S.set.sound) { const N = x.n || S.set.rep; app.innerHTML = head("Read aloud", `${name(s)}, ayah ${x.i}`) + `<p class="how">Read it aloud ${N === 1 ? "once" : N + " times"}, looking at the words. Tap after each one.</p><div class="one">${quran(verse(s, x.i), "lg")}${mean(s, x.i)}</div><div class="turn"><span class="dots">${seq(1, N).map(k => `<i class="${k <= L.r ? "on" : ""}"></i>`).join("")}</span></div>` + foot(`<button class="ghost" data-act="go">Skip</button><button class="big" data-act="read1">I read it${N > 1 ? ` (${Math.min(N, L.r + 1)} of ${N})` : ""}</button>`); }
    else if (x.t === "listen") app.innerHTML = head("Listen first", title(C)) + `<p class="how">Follow the words with your eyes, and read what they mean.</p>` +
      `<div class="lis">${C.a === 1 ? quran(H.basmala(), "bas") : ""}${seq(C.a, C.b).map(i => `<div class="vb">${quran(verse(C.s, i))}${mean(C.s, i)}</div>`).join("")}</div>` + foot(`<button class="ghost" data-act="listen">${L.on ? IC.stop + "Stop" : IC.play + (L.did ? "Again" : "Listen")}</button><button class="big" data-act="go">Next</button>`);
    else if (x.t === "echo") { const N = x.n || S.set.rep; app.innerHTML = head("Repeat aloud", `${name(s)}, ayah ${x.i}`) + `<p class="how">Listen, then say it yourself, ${N} times.</p><div class="one">${quran(verse(s, x.i), "lg")}${mean(s, x.i)}</div><div class="turn ${L.st || ""}"><b>${L.st === "me" ? "Your turn, aloud" : L.st === "he" ? "Listen" : L.fin ? "Well done" : "Ready"}</b><span class="dots">${seq(1, N).map(k => `<i class="${k <= L.r ? "on" : ""}"></i>`).join("")}</span><div class="tb"><i id="tb"></i></div></div>` + foot(`<button class="ghost" data-act="echo">${L.on ? IC.stop + "Stop" : IC.play + (L.fin ? "Again" : "Play")}</button><button class="big" data-act="go">${L.fin ? "Next: from memory" : "Next"}</button>`); }
    else if (x.t === "hide") { const V = L.V, on = V && V.on, open_ = !L.up.size;
      app.innerHTML = head("From memory", `${name(s)}, ayah ${x.i}`) + `<p class="how">${on ? "Recite the whole ayah." : open_ ? "Did you have every word?" : L.lv < 3 ? "Some words are hidden. Say each one, then tap it to check." : "All the words are hidden. Say each one, then tap it to check."}</p><div class="lv">${[1, 3].map(k => `<i class="${k <= L.lv ? "on" : ""}"></i>`).join("")}</div><div class="one">${quran(verse(s, x.i, { cls: i => { const k = x.i + ":" + i; if (V && V.bad[k]) return V.bad[k]; if (!L.up.has(i)) return L.was[i] ? "pk" : ""; return V && V.seen[k] ? "" : "hid"; }, tap: on ? "" : "h-tap", ntap: on ? "" : "h-show" }), "lg")}${on || open_ ? "" : `<p class="fine mid">Tap a word again to hide it.</p>`}</div>${V ? V.note() : ""}${on || open_ ? "" : `<p class="mid"><button class="link" data-act="h-show">Show the whole ayah</button>${S.set.sound ? ` <button class="link" data-act="h-hear">${IC.play}Hear it</button>` : ""}</p>`}` +
      foot(on ? `<button class="big" data-act="h-micstop">${IC.stop}I finished</button>` : open_ ? `<button class="ghost" data-act="h-miss">Try again</button><button class="big" data-act="h-ok">I had it</button>` : `${S.set.voice ? `<button class="ghost" data-act="h-mic">${IC.mic}Recite</button>` : ""}<button class="big" data-act="h-next">Next word</button>`); }
    else if (x.t === "join" || x.t === "full" || x.t === "recite") {
      const R = L.R, h = x.t === "join" ? ["Join them", `Ayah ${x.i - 1} into ayah ${x.i}, without stopping.`] : x.t === "full" ? ["The whole portion", "Recite it all from memory, once."] : [x.it.morning ? "Morning check" : x.it.whole ? "Whole surah" : "Review", "Recite aloud from memory, then check."];
      app.innerHTML = head(h[0], `${title(at().ids ? at() : { s: R.s, a: R.a, b: R.b })}${C.tot ? `, ${Math.min(C.tot, C.steps.slice(0, C.i + 1).filter(z => z.t === "recite").length)} of ${C.tot}` : ""}`) + `<p class="how">${h[1]}</p>` + R.html() + foot(R.foot());
    } else if (x.t === "done") {
      if (C.kind === "learn") { const full = H.done(S, C.s); app.innerHTML = `<div class="end"><span class="arn xl">${H.surah(C.s).ar}</span><h1>${full ? `${name(C.s)} is complete` : `${ayt(C.b - C.a + 1)} learned`}</h1><p>Recite ${C.b > C.a ? "them" : "it"} once more before you sleep. The app asks you again in the morning, before you see the text.</p>${quran(seq(C.a, C.b).map(i => verse(C.s, i)).join(" "), "read")}<button class="big" data-act="fin">Finish</button>${S.set.sound ? `<button class="ghost wide" data-act="hearall">${IC.play}Hear it all once</button>` : ""}</div>`; }
      else { const w = (C.missed || []); app.innerHTML = `<div class="end"><h1>Review done</h1><p>${pl(C.tot, "portion")} recited${w.length ? `, ${ayt(w.length)} to repeat tomorrow` : " without a miss"}.</p>${w.length ? `<ul class="mini">${w.map(([s, a]) => `<li>${name(s)}, ayah ${a}</li>`).join("")}</ul>` : ""}<button class="big" data-act="fin">Finish</button></div>`; }
    }
  }, leave() { if (S.cur && st().t === "done") S.cur = null; save(); }, act: null };
  const A = v.act = {
    go, fin: () => close(),
    hearall: () => sayRun(C.s, C.a, C.b, ".read"),
    listen: async () => { if (L.on) { hush(); L.on = false; return v.draw(); } const me = L; L.on = true; v.draw(); const y = i => { const e = document.querySelector(`.lis [data-ay="${i}"]`); if (e && i > C.a) e.closest(".vb").scrollIntoView({ block: "center", behavior: "smooth" }); };
      let r = "end"; if (C.a === 1) { r = await say(1, 1, null); } if (r === "end") r = await sayRun(C.s, C.a, C.b, ".lis", y); else if (r === "fail") noSound(); if (me !== L || view !== v) return; if (r !== "stop") { L.on = false; L.did = true; const z = scrollY; v.draw(); scrollTo(0, z); } },
    echo: async () => { const x = st(), s = x.s || C.s, N = x.n || S.set.rep; if (L.on) { hush(); L.on = false; L.st = ""; return v.draw(); } const me = L; L.on = true; L.fin = false; L.r = 0; awake(true); const alive = () => me === L && view === v && L.on;
      const nx = C.steps[C.i + 3]; if (nx && nx.i) warm([[nx.s || C.s, nx.i]]);
      for (let k = 1; k <= N; k++) { L.st = "he"; v.draw(); const r = await say(s, x.i, ".one"); if (!alive()) return; if (r !== "end") { if (r === "fail") noSound(); L.on = false; L.st = ""; return v.draw(); }
        if (S.set.turn) { L.st = "me"; v.draw(); const ms = Math.max(2200, (el.duration || 3) * 1000 / S.set.rate * 1.15 + 600), b = $("#tb"); if (b) { b.style.transition = `width ${ms}ms linear`; b.getBoundingClientRect(); b.style.width = "100%"; } if (!await wait(ms) || !alive()) return; } else if (!await wait(500) || !alive()) return;
        L.r = k; }
      L.on = false; L.st = ""; L.fin = true; v.draw(); },
    read1: () => { const x = st(); L.r++; if (L.r >= (x.n || S.set.rep)) return go(); v.draw(); },
    "h-mic": () => { const x = st(), s = x.s || C.s, me = L; const V = L.V = voice(s, x.i, x.i, () => { if (me === L && view === v) { const y = scrollY; v.draw(); scrollTo(0, y); } }, () => { if (me !== L || view !== v) return; if (!V.used) return; if (!V.list.length && V.heard) { L.right = true; toast(L.lv < 3 ? "Right. Now with less help." : "Right."); return A["h-ok"](); } L.up.clear(); }); V.start(); },
    "h-micstop": () => L.V && L.V.stop(),
    "h-tap": e => { const i = +e.dataset.w; if (L.up.has(i)) { L.up.delete(i); L.was[i] = 1; } else L.up.add(i); if (L.V && !L.V.on) L.V = null; v.draw(); },
    "h-next": () => { const i = Math.min(...L.up); L.up.delete(i); L.was[i] = 1; if (L.V && !L.V.on) L.V = null; v.draw(); },
    "h-show": () => { hush(); [...L.up].forEach(i => L.was[i] = 1); L.up.clear(); v.draw(); },
    "h-hear": async () => { const x = st(); const r = await say(x.s || C.s, x.i, ".one"); if (r === "fail") noSound(); },
    "h-ok": () => { hush(); if (L.lv >= 3) return go(); veil(3); v.draw(); },
    "h-miss": async () => { const x = st(); veil(L.lv); v.draw(); if (!S.set.sound) return; const r = await say(x.s || C.s, x.i, ".one"); if (r === "fail") noSound(); },
    "r-save": () => {
      const x = st(), R = L.R, miss = R.missed(); hush();
      if (x.t === "join") { if (miss.length) { if (!S.set.sound) { C.steps.splice(C.i, 0, { t: "echo", i: x.i - 1, s: R.s, n: 1 }, { t: "echo", i: x.i, s: R.s, n: 1 }); enter(); save(); toast("Read both ayat once, then try again."); return v.draw(); } L.R = recall(rangeOf(x)); toast("Listen to the join once, then try again."); v.draw(); sayRun(R.s, R.a, R.b, ".rec"); return; } return go(); }
      if (x.t === "full") { if (miss.length) C.steps.splice(C.i + 1, 0, ...fix(R.s, miss, C.a), { t: "full" }); return go(); }
      H.grade(S, x.it, miss, today); if (miss.length) { C.missed = (C.missed || []).concat(miss.map(a => [R.s, a])); C.steps.splice(C.i + 1, 0, ...fix(R.s, miss, R.a)); } go();
    }
  };
  /* what to do with a missed ayah right away: hear it, recite it hidden, join it to the one before */
  const fix = (s, miss, a0) => miss.flatMap(i => [{ t: "echo", i, s, n: 2 }, { t: "hide", i, s, lv: 3 }].concat(i > a0 ? [{ t: "join", i, s }] : []));
  enter(); open(v); awake(true); if (st().t === "echo" && S.set.sound) A.echo(); if (S.set.voice && S.set.ready) loadVoice(() => {}).catch(() => {});
}
const seq = (a, b) => { const l = []; for (let i = a; i <= b; i++) l.push(i); return l; };
const hid = (s, a, i, lv) => lv >= 3 || i % 2 === 1;

/* ================= reciting from memory, with self check or voice check ================= */
let REC = null;
function recall({ s, a, b, cue }) {
  const n = b - a + 1, words = seq(a, b).flatMap(i => H.words(s, i).map((_, k) => i + ":" + k)); let up = new Set(words), miss = new Set(), V = null, tapT = 0;   // up = words still hidden
  const full = i => !H.words(s, i).some((_, k) => up.has(i + ":" + k));
  const show = l => { l.forEach(q => up.delete(q)); tapT = Date.now(); redraw(); };
  const R = REC = { s, a, b, missed: () => [...miss].sort((x, y) => x - y),
    html() {
      const on = V && V.on;
      return `<div class="rec">${a === 1 && !cue ? quran(H.basmala(), "bas") : ""}${seq(a, b).map(i => { const o = full(i); return `<div class="rl${o ? " o" : ""}${miss.has(i) ? " miss" : ""}" ${o ? `role="button" tabindex="0" data-act="r-mark" data-a="${i}" aria-pressed="${miss.has(i)}"` : ""} aria-label="Ayah ${i}${o ? (miss.has(i) ? ", missed" : ", tap if you missed it") : ", hidden"}">${quran(verse(s, i, { cls: k => { const q = i + ":" + k; if (V && V.bad[q]) return V.bad[q]; return !up.has(q) || V && V.seen[q] ? "" : "hid"; }, tap: o || on ? "" : "r-tap", ntap: o || on ? "" : "r-ayah" }))}</div>`; }).join("")}</div>` + (V ? V.note() : "") +
        (!up.size ? `<p class="fine mid">${V && V.used ? "Tap an ayah to change its mark. The check can miss mistakes, so trust your own ear too." : "Tap every ayah where you slipped or got stuck."}</p>` : on ? "" : `<p class="fine mid">Say a word, then tap it to check. Tap an ayah's number to show all of it.</p><p class="mid"><button class="link" data-act="r-all">${n > 1 ? "Show everything" : "Show the whole ayah"}</button></p>`);
    },
    foot() {
      if (V && V.on) return `<button class="big" data-act="r-micstop">${IC.stop}I finished</button>`;
      if (!up.size) return `${V && V.used || !S.set.sound ? `<button class="ghost" data-act="r-again">Again</button>` : `<button class="ghost" data-act="r-hear">${IC.play}Compare</button>`}<button class="big" data-act="r-save">${miss.size ? `Save, ${miss.size} missed` : "All correct"}</button>`;
      return `${S.set.voice ? `<button class="ghost" data-act="r-mic">${IC.mic}Recite</button>` : ""}<button class="big" data-act="r-next">Next word</button>`;
    },
    act: {
      "r-tap": e => { const q = e.dataset.a + ":" + e.dataset.w; if (up.has(q)) show([q]); else { up.add(q); redraw(); } },
      "r-next": () => { show([words.find(q => up.has(q))]); const e = document.querySelector(".rec .w.hid"); if (e) { const y = e.getBoundingClientRect(); if (y.bottom > innerHeight - 110 || y.top < 60) e.scrollIntoView({ block: "center", behavior: "smooth" }); } },
      "r-ayah": e => show(H.words(s, +e.dataset.a).map((_, k) => e.dataset.a + ":" + k)),
      "r-all": () => show(words),
      "r-mark": e => { if (Date.now() - tapT < 400) return; const i = +e.dataset.a; miss.has(i) ? miss.delete(i) : miss.add(i); redraw(); },   // a double tap on the last word is not a miss
      "r-hear": () => sayRun(s, a, b, ".rec"),
      "r-again": () => { V = null; up = new Set(words); miss = new Set(); redraw(); },
      "r-mic": () => { V = voice(s, a, b, redraw, () => { if (REC !== R || !V.used) return; if (V.heard) { V.list.forEach(m => m.c !== "vow" && miss.add(m.a)); up.clear(); } }); V.start(); },
      "r-micstop": () => V && V.stop()
    } };
  const redraw = () => { if (REC !== R || !view) return; const y = scrollY; view.draw(); scrollTo(0, y); };
  return R;
}

/* ================= voice check (Tilawa, runs on the phone) ================= */
/* One recitation of ayat a..b. seen = words heard, bad = marks per word ("bad" wrong, "skip" left out), list = mistakes in plain words. */
let TL = null, TLp = null, MIC = null, micTok = 0;
let PH = null;                                       // the sounds of every word (from the voice engine's own reference)
function loadVoice(msg) {
  if (TL) return Promise.resolve(TL);
  if (!TLp) TLp = Promise.all([import("./vendor/tilawa.js?v=" + VER), PH || fetch("data/ph.json?v=" + VER).then(r => { if (!r.ok) throw 0; return r.json(); })]).then(([m, ph]) => { PH = ph; return m.createTilawa({ telemetry: false, recordEvidence: true, onProgress: p => loadVoice.msg && loadVoice.msg(p.fraction || 0) }); }).then(t => { TL = t; if (!S.set.ready) { S.set.ready = true; save(); } return t; }).finally(() => { TLp = null; });
  loadVoice.msg = msg; return TLp;
}
function voice(s, a, b, redraw, end) {
  const V = { on: false, used: false, seen: {}, bad: {}, list: [], heard: 0, msg: "" };
  let hit = new Set(), last = null, autoT = 0, me = 0, stopping = false, lostT = 0;
  const idx = (y, k) => { let t = k; for (let i = a; i < y; i++) t += H.words(s, i).length; return t; }, flat = []; for (let i = a; i <= b; i++) H.words(s, i).forEach((_, k) => flat.push([i, k]));
  const w = m => H.words(s, m.a)[m.k].t;
  const say_ = m => m.c === "skip" ? (m.whole ? `Ayah ${m.a}: skipped` : `Ayah ${m.a}: skipped <span class="arn">${m.ks.map(k => H.words(s, m.a)[k].t).join(" ")}</span>`) : m.c === "stop" ? `Ayah ${m.a}: not recited to the end` : m.c === "vow" ? `Ayah ${m.a}: check the vowels of <span class="arn">${w(m)}</span>` : `Ayah ${m.a}: wrong word at <span class="arn">${w(m)}</span>`;
  V.note = () => V.on ? `<p class="mic on"><i></i><span>${V.msg}</span></p>` : V.msg ? `<p class="mic">${V.msg}</p>${V.list.length ? `<ul class="mini slips">${V.list.slice(0, 12).map(m => `<li>${say_(m)}</li>`).join("")}</ul>` : ""}` : "";
  const tell = m => { V.msg = m; const e = document.querySelector(".mic span"); if (e) e.textContent = m; };
  /* second opinion: every sound that was heard is lined up with the sounds this passage should have (align.js) */
  let exp = null; const starts = flat.map(([, k], i) => k ? -1 : i).filter(i => i >= 0);
  let R = null;
  function marks(ses, fin) {
    const h = ses.evidence().flatMap(e => e.phonemes.map(p => [p.p, p.start, p.conf])); if (!fin && h.length < 8) return; exp = exp || flat.map(([y, k]) => PH[s + ":" + y][k]); R = ALIGN(exp, h, !fin, starts);
    V.bad = {}; const out = [], skips = {}, upto = fin ? R.last : R.last - 3;                                   // while reciting, judge a word only when three more have followed
    for (let i = 0; i <= upto; i++) { const x = R.word[i], [y, k] = flat[i], c = x.s === "ok" ? (S.set.strict && x.vow.length ? "vow" : "") : x.s; if (!c) continue; V.bad[y + ":" + k] = c; if (c === "skip") (skips[y] = skips[y] || []).push(k); else out.push({ a: y, k, c }); }
    Object.keys(skips).forEach(y => out.push({ a: +y, k: skips[y][0], ks: skips[y], c: "skip", whole: skips[y].length === H.words(s, +y).length }));
    V.list = out.sort((p, q) => p.a - q.a || p.k - q.k);
  }
  V.start = async () => {
    hush(); me = ++micTok; const gone = () => me !== micTok; V.on = true; V.msg = "Getting ready…"; redraw(); awake(true);
    const fail = m => { if (gone()) return; V.on = false; V.used = false; V.msg = m; redraw(); };
    try {
      if (!navigator.mediaDevices) return fail("This browser has no microphone access.");
      if (!TL) { tell(S.set.ready ? "Opening the voice check…" : "First use: downloading about 50 MB…"); let top = 0; await loadVoice(f => { f = top = Math.max(top, Math.min(f, 0.99)); if (!gone() && V.on) tell(`${S.set.ready ? "Opening" : "Downloading"} the voice check: ${Math.round(f * 100)}%`); }); }
      if (gone()) return;
      const ses = TL.startMemorization({ surah: s, fromAyah: a, toAyah: b }, { confirm: { after: "next-word" }, pronunciation: false });
      ses.subscribe(e => {
        if (gone() || stopping) return;
        if (e.type === "position") {
          clearTimeout(lostT); if (e.state === "lost" && last) lostT = setTimeout(() => { if (!gone() && !stopping) tell("I lost you. Go back to the start of the ayah."); }, 2500);
          const o = e.state === "locked" && e.observed && e.observed[0]; if (!o || o.word.surah !== s || o.word.ayah < a || o.word.ayah > b) return;
          const y = o.word.ayah, k = o.word.word - 1; if (!H.words(s, y)[k]) return; const q = y + ":" + k; clearTimeout(lostT); if (/lost/.test(V.msg)) tell("Listening…");
          hit.add(q); if (!last || idx(y, k) > idx(...last)) last = [y, k]; const n = idx(...last); let ch = false; for (let i = 0; i <= n; i++) { const f = flat[i].join(":"); if (!V.seen[f]) { V.seen[f] = 1; ch = true; } }
          clearTimeout(autoT); if (n === flat.length - 1) autoT = setTimeout(() => { if (!gone()) V.stop(); }, 1900);      // reached the end: finish by itself
          if (ch) { const w0 = V.list.length; marks(ses); redraw(); if (V.list.length > w0 && navigator.vibrate) navigator.vibrate(60); }
        }
      });
      const mic = await TL.listen(ses); if (gone()) { mic.stop(); return; }
      MIC = { mic, ses, stop: V.stop }; V.msg = "Listening. Recite now."; redraw();
    } catch (e) { console.warn(e); fail(e && e.reason === "denied" ? "The microphone is blocked. Allow it for this site in Chrome's settings. You can still check yourself by tapping the words." : "The voice check could not start. Check your internet, or check yourself by tapping the words."); }
  };
  V.stop = async () => {
    if (stopping || !V.on) return; clearTimeout(autoT); clearTimeout(lostT);
    if (!MIC) { micTok++; V.on = false; V.msg = ""; return redraw(); }                                  // stopped while loading
    stopping = true; const m = MIC; MIC = null; tell("Checking…");
    try { await m.mic.stop(); marks(m.ses, true); m.ses.dispose(); } catch (e) { console.warn(e); }
    if (me !== micTok) return; V.on = false; V.used = true; const okN = R ? R.word.filter(x => x.s === "ok").length : 0; V.heard = R && okN >= Math.max(1, 0.4 * (R.last + 1)) ? okN : 0;
    if (!V.heard) { V.used = false; V.bad = {}; V.seen = {}; V.list = []; V.msg = "I could not follow your voice. Try again closer to the phone, or tap the words instead."; }
    else {
      const n = R.last, last = flat[n]; if (flat.length - 1 - n >= (flat.length > 4 ? 2 : 1)) { for (let y = last[1] < H.words(s, last[0]).length - 2 ? last[0] : last[0] + 1; y <= b; y++) if (!V.list.some(q => q.a === y && q.whole)) V.list.push({ a: y, k: 0, c: "stop" }); for (let i = n + 1; i < flat.length; i++) V.bad[flat[i].join(":")] = "skip"; }
      const sl = V.list.filter(q => q.c !== "vow").length, vo = V.list.length - sl; V.msg = sl ? `${pl(sl, "slip")} found${vo ? ", and vowels to check" : ""}` : vo ? "No wrong words. Check these vowels." : "No slips heard.";
    }
    end(); redraw();
  };
  return V;
}
async function micStop() { micTok++; const m = MIC; MIC = null; if (m) try { await m.mic.stop(); m.ses.dispose(); } catch (e) {} }

/* ================= Practice ================= */
function tPractice() {
  const n = H.count(S), wk = Object.keys(S.weak).length;
  return `<header class="hd"><div><h1>Practice</h1><p>Short extras for what you already know.</p></div></header>
  <section class="card rows">${goRow("weak", "Weak spots", wk ? `${ayt(wk)} you missed lately` : "Empty. Ayat you miss in a review collect here.", { at: wk ? "" : " disabled" })}${goRow("any", "Start anywhere", n < 2 ? "Learn or mark some ayat first" : "One ayah from the middle, and you carry on", { at: n < 2 ? " disabled" : "" })}</section>
  <h2 class="gh2">Similar verses</h2><section class="card rows">${goRow("sim", "Quiz me", "Pick how the ayah goes on in its own surah")}${goRow("simlist", "See them side by side", "Ayat in this juz that open with the same words")}</section>`;
}
function anywhere() {
  const pool = []; S.ch.forEach(c => { for (let i = c.a; i <= c.b; i++) if (i < H.len(c.s) && H.chunkOf(S, c.s, i + 1)) pool.push([c.s, i]); });
  if (!pool.length) return toast("Mark or learn two ayat in a row first.");
  let q, R, n = 0, ok = 0; const next = () => { hush(); micStop(); let k, t = 0; do { k = pool[Math.floor(Math.random() * pool.length)]; } while (q && pool.length > 1 && k[0] === q.s && k[1] === q.i && t++ < 9); const [s, i] = k; let e = i + 1; while (e < i + 3 && e < H.len(s) && H.chunkOf(S, s, e + 1)) e++; q = { s, i, e }; R = recall({ s, a: i + 1, b: e, cue: true }); };
  const v = { draw() { app.className = "ses"; app.innerHTML = top_("Start anywhere", n ? `${ok} of ${n} right` : "Carry on from this ayah") + `<div class="one">${quran(verse(q.s, q.i), "lg")}${S.set.sound ? `<p class="mid"><button class="link" data-act="a-hear">${IC.play}Hear it</button></p>` : ""}</div><p class="how">Now recite the next ${q.e - q.i > 1 ? `${q.e - q.i} ayat` : "ayah"}.</p>` + R.html() + `<div class="stick">${R.foot()}</div>`; },
    act: { "a-hear": async () => { if (S.set.sound && await say(q.s, q.i, ".one") === "fail") noSound(); }, "r-save": () => { const m = R.missed(); n++; if (!m.length) ok++; m.forEach(a => { const k = q.s + ":" + a; S.weak[k] = Math.min(9, (S.weak[k] || 0) + 1); }); const d = S.days[today] = S.days[today] || { n: 0, r: 0, p: [] }; d.r += q.e - q.i; save(); if (m.length) toast(`From ${name(q.s)}. Added to your weak spots.`); else toast(`Right. ${name(q.s)}, ayah ${q.i + 1}.`); next(); v.draw(); scrollTo(0, 0); v.act["a-hear"](); } } };
  next(); open(v); v.act["a-hear"]();
}
function similar() {
  const G = H.groups(), kn = ([s, a]) => !!H.chunkOf(S, s, a); let pool = []; G.forEach(g => g.l.forEach((x, i) => { if (kn(x)) pool.push([g, i]); })); const mine = pool.length >= 3; if (!mine) { pool = []; G.forEach(g => g.l.forEach((x, i) => pool.push([g, i]))); }
  let bag = [], q, pick = -1, n = 0, ok = 0; const next = () => { do { if (!bag.length) bag = H.shuffle(pool, Math.random); const [g, i] = bag.pop(); q = H.question(g, i, Math.random); } while (!q); pick = -1; };
  const v = { draw() { app.className = "ses"; const x = H.surah(q.s); app.innerHTML = top_("Similar verses", n ? `${ok} of ${n} right` : mine ? "From the ayat you know" : "From the whole juz") + `<p class="how">In <b>${x.en}</b> <span class="arn">${x.ar}</span>, ${q.mode === "after" ? `what comes after ayah ${q.a}?` : `how does ayah ${q.a} go on?`}</p>${q.a > 1 && q.mode === "rest" ? quran(verse(q.s, q.a - 1), "before") : ""}${quran(q.open + (q.mode === "rest" ? " …" : ""), "lg")}<div class="choices">${q.opts.map((o, i) => `<button data-act="s-pick" data-i="${i}" ${pick >= 0 ? "disabled" : ""} class="${pick >= 0 ? (i === q.right ? "yes" : i === pick ? "no" : "") : ""}">${quran(o)}</button>`).join("")}</div><div class="stick">${pick >= 0 ? `${S.set.sound ? `<button class="ghost" data-act="s-hear">${IC.play}Hear it</button>` : ""}<button class="big" data-act="s-next">Next</button>` : `<button class="ghost wide" data-act="close">Finish</button>`}</div>`; },
    act: { "s-pick": e => { pick = +e.dataset.i; n++; S.sim.n++; if (pick === q.right) { ok++; S.sim.ok++; } save(); v.draw(); }, "s-next": () => { hush(); next(); v.draw(); scrollTo(0, 0); }, "s-hear": () => sayRun(q.s, q.a, Math.min(H.len(q.s), q.mode === "after" ? q.a + 1 : q.a), null) } };
  next(); open(v);
}
function simList() {
  const v = { draw() { app.className = "surah"; app.innerHTML = top_("Side by side", "Ayat that open the same way", null, 1) + H.groups().map(g => `<section class="card grp">${quran(g.p + " …", "gh")}${g.l.map(([s, a]) => { const k = g.p.split(" ").length; return `<button class="gl" data-act="g-hear" data-s="${s}" data-a="${a}"><small>${name(s)} ${a}</small>${quran(verse(s, a, { cls: i => i < k ? "same" : "" }))}</button>`; }).join("")}</section>`).join(""); }, act: { "g-hear": async e => { if (S.set.sound && await say(+e.dataset.s, +e.dataset.a, null) === "fail") noSound(); } } }; open(v);
}
function weakRun() {
  const l = Object.keys(S.weak).map(k => k.split(":").map(Number)).filter(([s, a]) => H.chunkOf(S, s, a)).sort((x, y) => S.weak[y.join(":")] - S.weak[x.join(":")]).slice(0, 6); if (!l.length) { S.weak = {}; save(); return draw(); }
  const steps = l.flatMap(([s, i]) => [{ t: "echo", i, s, n: 1 }, { t: "hide", i, s, lv: 3 }].concat(i > 1 ? [{ t: "join", i, s }] : []));
  S.cur = null; const keep = l.slice(); const C = { kind: "weak", s: l[0][0], a: l[0][1], b: l[0][1], i: 0, tot: 0, steps: steps.concat({ t: "done" }) }; S.cur = C; session();
  view.leave = (f => () => { const fin = C.steps[C.i].t === "done"; if (fin) keep.forEach(([s, a]) => { const k = s + ":" + a; if (S.weak[k]) { S.weak[k]--; if (!S.weak[k]) delete S.weak[k]; } }); S.cur = null; f(); })(view.leave);
}

/* ================= Settings ================= */
/* a short list of subjects; each opens its own page */
function tMore() {
  const o = S.set, r = (g, t, d) => goRow("group", t, d, { at: ` data-g="${g}"` });
  return `<header class="hd"><div><h1>Settings</h1></div></header>
  <section class="card rows">${r("plan", "Learning plan", `${{ 3: "Light", 5: "Steady", 8: "Strong" }[o.size]}, about ${o.size} ayat a night`)}${r("voice", "Reciting and sound", `Recite button ${o.voice ? "on" : "off"}, reciter ${o.sound ? "on" : "off"}`)}${r("text", "Text and colors", "Meanings, text size, dark mode")}</section>
  <section class="card rows">${r("data", "Your progress", "Save a backup, restore, start over")}${r("about", "About the app", "How it works, tips and sources")}</section>
  <p class="fine">Version ${VER}</p>`;
}
function settingsView(g) {
  open({ draw() {
  const o = S.set, sel = (k, l) => `<select data-set="${k}" id="s-${k}">${l.map(([v, t]) => `<option value="${v}" ${String(o[k]) === String(v) ? "selected" : ""}>${t}</option>`).join("")}</select>`, row = (k, t, l) => `<div class="set"><label for="s-${k}">${t}</label>${sel(k, l)}</div>`, sw = (k, t, d) => `<button class="set sw" data-act="toggle" data-k="${k}" role="switch" aria-checked="${o[k]}"><span>${t}${d ? `<small>${d}</small>` : ""}</span><i></i></button>`;
    const P = {
      plan: ["Learning plan", `<section class="card"><h2>Each night</h2>${sizes()}${row("order", "Start from", [["short", "The short surahs"], ["long", "An-Naba"]])}${row("rep", "Read aloud, times per ayah", [1, 2, 3, 4, 5, 7].map(n => [n, n]))}</section>`],
      voice: ["Reciting and sound", `<section class="card"><h2>Recite to the microphone</h2>${sw("voice", "Show the Recite button", "Optional. It follows your voice and marks slips")}${o.voice ? sw("strict", "Check vowels too", "Shown as a hint, not counted as a miss") : ""}<details><summary>What it can and cannot catch</summary><p><b>Usually catches:</b> a skipped ayah, a skipped word, a wrong word, and stopping early. A very short word such as min can slip by.</p><p><b>Catches as a hint:</b> a wrong vowel, most of all at the end of a word. If you stop on the word, its last vowel is not checked.</p><p><b>Does not check:</b> tajweed, such as ghunna, madd and qalqala, or two letters that sound close, such as seen and sad.</p><p>Tested on recordings of three reciters with mistakes cut into them, it found all 30 skipped ayat, all 30 skipped words and 29 of 30 changed words, and wrongly marked 1 of 90 correct recitations. Those are clear, professional voices. Expect it to do less well with a quiet voice, a noisy room or fast recitation, and do not take a clean result as proof.</p></details><p class="fine">It runs on your phone and never saves or sends your voice. The first use downloads about 50 MB.</p></section><section class="card"><h2>Reciter</h2>${sw("sound", "Play the reciter", "Adds listening to the sessions")}${o.sound ? row("rec", "Reciter", Object.entries(RECS).map(([k, r]) => [k, r.name])) + row("rate", "Speed", [[1, "Normal"], [0.8, "Slower"]]) + sw("turn", "Pause for my turn", "Leaves time to say the ayah after the reciter") + `<button class="ghost wide" data-act="keep">Keep the next portions' sound on this phone</button>` : ""}</section>`],
      text: ["Text and colors", `<section class="card">${row("mean", "Under each ayah", [["words", "Hard words"], ["full", "Tafsir al-Muyassar"], ["off", "Nothing"]])}<div class="set"><label for="s-font">Quran text size</label><input id="s-font" type="range" min="22" max="46" value="${o.font}" data-set="font"></div>${quran(verse(97, 1), "sample")}${row("theme", "Colors", [["auto", "Same as phone"], ["light", "Light"], ["dark", "Dark"]])}</section>`],
      data: ["Your progress", `<section class="card"><h2>Backup</h2><p>Progress lives on this phone only. Save a file now and then, or to move to another phone.</p><div class="row"><button class="ghost" data-act="backup">Save a backup</button><button class="ghost" data-act="restore">Restore</button></div></section><section class="card"><h2>Start over</h2><p>Deletes all progress on this phone.</p><button class="link danger" data-act="reset">Erase everything and start over</button></section>`],
      about: ["About the app", `<section class="card"><h2>How it works</h2><details><summary>The daily rhythm</summary><p>In the evening you learn one portion: read it, read it aloud, say it with the words hidden, tapping them one by one or reciting to the microphone, then join each ayah to the one before. In the morning you recite it before seeing it. After that it comes back after about 3, 7, 14 and 30 days, then every month, and a day holds about 45 ayat at most: the most urgent come first and the rest waits. A missed ayah is practised right away and comes back the next day.</p></details><details><summary>Why it is built this way</summary><p>Recalling from memory, spacing the reviews, and saying the words aloud each helped memory in studies. The sources are in the research document you received with the app.</p></details><details><summary>Tips</summary><p>Recite to a teacher when you can: the app cannot correct your tajweed. Use your new ayat in prayer the same day.</p></details></section><section class="card"><h2>Sources</h2><p class="fine">Quran text: <a href="https://tanzil.net">Tanzil Project</a>, Uthmani, copied without changes and compared with a second published copy. Hard words: As-Siraj fi Bayan Gharib al-Quran, from <a href="https://quranenc.com">QuranEnc</a>. Tafsir al-Muyassar: King Fahd Complex, from <a href="https://github.com/spa5k/tafsir_api">tafsir_api</a>. Recitations: <a href="https://everyayah.com">EveryAyah</a>. Word timings: <a href="https://github.com/muslimappuz/quran-word-timings">Quran Word Timings</a>, CC BY 4.0, matched to the Uthmani words. Voice check: <a href="https://github.com/yazinsai/tilawa">Tilawa</a>. Reading: Hafs from Asim.</p></section>`]
    }[g];
    app.className = "surah"; app.innerHTML = top_(P[0], "", null, 1) + `<div class="sub">${P[1]}</div>`;
  } });
}
function backup() { const b = new Blob([JSON.stringify({ app: APP, v: 1, state: S })], { type: "application/json" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `hifz-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast("Backup saved to your downloads."); }
function restore() { const f = document.createElement("input"); f.type = "file"; f.accept = ".json,application/json"; f.id = "rfile"; f.hidden = true; document.body.append(f); f.onchange = async () => { try { const j = JSON.parse(await f.files[0].text()); if (j.app !== APP || !j.state) throw 0; const n = H.clean(j.state); const put = () => { S = n; S.setup = true; save(); tab = "today"; if (view) close(); else draw(); toast("Backup restored."); }; if (H.count(S)) ask("Replace your progress?", `This phone has ${H.count(S)} ayat. The backup has ${H.count(n)}.`, "Use the backup", put); else put(); } catch (e) { toast("That is not a backup from this app."); } f.remove(); }; f.click(); }
async function keep() {
  const l = []; const T = JSON.parse(JSON.stringify(S)); T.adj = null; for (let i = 0; i < 5; i++) { const p = H.nextPortion(T, today); if (!p) break; seq(p.a, p.b).forEach(a => l.push([p.s, a])); H.learned(T, p.s, p.a, p.b, today); }
  l.unshift([1, 1]); let ok = 0; toast("Saving sound…"); const c = await caches.open("hifz-audio"); for (const [s, a] of l) { const u = url(s, a); await src(u); if (await c.match(u)) ok++; }
  toast(ok === l.length ? "Sound for the next portions is on this phone." : ok ? `Saved ${ok} of ${l.length}. Try again with better internet.` : "The sound could not be saved. It still plays online.");
}

/* ================= actions ================= */
const ACT = {
  tab: e => { tab = e.dataset.k; hush(); draw(); scrollTo(0, 0); }, close: () => close(),
  set: e => { const k = e.dataset.k, v = e.dataset.v; S.set[k] = k === "size" ? +v : v; S.adj = null; save(); draw(); },
  toggle: e => { S.set[e.dataset.k] = !S.set[e.dataset.k]; save(); const y = scrollY; draw(); scrollTo(0, y); },
  "su-done": () => { S.setup = true; tab = "today"; save(); draw(); scrollTo(0, 0); try { navigator.storage.persist(); } catch (e) {} },
  learn: () => S.cur ? ask("Leave the unfinished session?", title(S.cur) + " is not finished.", "Start the new one", startLearn) : startLearn(),
  resume: () => session(), dropcur: () => { S.cur = null; save(); draw(); },
  portion: portionView, prayers: prayersView, seg: e => { segS = e.dataset.k; draw(); }, group: e => settingsView(e.dataset.g),
  rev: e => { const l = H.queue(S, today, !!e.dataset.more), f = () => startReview(l); S.cur ? ask("Leave the unfinished session?", title(S.cur) + " is not finished.", "Start the review", f) : f(); },
  adj: e => { const p = H.nextPortion(S, today); S.adj = { d: today, s: p.s, a: p.a, b: p.b + +e.dataset.d }; save(); const y = scrollY; draw(); scrollTo(0, y); },
  over: () => { over_ = today; draw(); }, pray: e => { const d = S.days[today] = S.days[today] || { n: 0, r: 0, p: [] }, k = e.dataset.k, i = d.p.indexOf(k); i < 0 ? d.p.push(k) : d.p.splice(i, 1); save(); const y = scrollY; draw(); scrollTo(0, y); },
  surah: e => surahView(+e.dataset.s), any: () => S.cur ? toast("Finish or discard your open session first.") : anywhere(), sim: similar, simlist: simList, weak: () => S.cur ? toast("Finish or discard your open session first.") : weakRun(),
  backup, restore, keep, reset: () => ask("Erase everything?", "All progress on this phone is deleted. Save a backup first if you may want it back.", "Erase", () => { S = H.fresh(); save(); if (view) close(); else draw(); scrollTo(0, 0); })
};
addEventListener("storage", e => { if (e.key === KEY + ".at") other(); });
document.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (!b || b.disabled || !b.dataset.act || other()) return; today = H.dayNum(Date.now()); const k = b.dataset.act; const f = view && view.act && view.act[k] || REC && view && REC.act[k] || ACT[k]; if (f) f(b); });
document.addEventListener("input", e => { if (e.target.dataset.set === "font") { S.set.font = +e.target.value; document.documentElement.style.setProperty("--qs", S.set.font + "px"); } });
document.addEventListener("change", e => { const k = e.target.dataset.set; if (!k || other()) return; const v = e.target.value; S.set[k] = ["rate", "rep", "font"].includes(k) ? +v : v; if (k === "order") S.adj = null; save(); if (k === "theme") draw(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) { if (MIC) MIC.stop(); } else if (S && !other()) { lock = null; const t = H.dayNum(Date.now()), n = t !== today; today = t; if (n && !view) draw(); } });

/* ================= start ================= */
(async () => {
  try {
    const d = await fetch("data/juz30.json?v=" + VER).then(r => { if (!r.ok) throw 0; return r.json(); });
    H.load(d); S = await read(); seenAt = S.at; if (S.cur && (S.cur.kind === "weak" || !S.cur.steps[S.cur.i])) S.cur = null; draw();
  } catch (e) { app.innerHTML = `<p class="boot">The app could not open. Check your internet, then <a href="./">try again</a>.</p>`; console.error(e); return; }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
})();
