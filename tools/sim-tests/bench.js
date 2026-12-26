/* tools/sim-tests/bench.js: small pure pieces of the page's own code (src/app/), read out of the source and run here, plus
   slips a script check can't see. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const src = f => fs.readFileSync(path.join(__dirname, "..", "..", "src", f), "utf8");
/* the text from `from` up to and including `to` */
const cut = (s, from, to) => { const i = s.indexOf(from), j = s.indexOf(to, i); if (i < 0 || j < 0) throw new Error("not found: " + from); return s.slice(i, j + to.length); };
module.exports = ({ SIM, check }) => {
  check("bench: a slotted grain clamped to its limits can always be built, whatever the core", () => {
    const D = src("app/designer.js"), ctx = { BURN_SIM: SIM, Math };
    vm.runInNewContext(cut(D, "const r1=", "\n") + (D.includes("const f1=") ? cut(D, "const f1=", "\n") : "") + cut(D, "function clampDesign(d){", "\n  return d;}") + "\nthis.clamp=clampDesign;", ctx);
    let n = 0;
    for (const shape in SIM.GRAIN_SHAPES) { if (!SIM.GRAIN_SHAPES[shape].ls) continue;
      for (const linerThk of [1.5, 1.6]) for (const core of [8, 8.3, 8.5, 12.7]) {
        const d = JSON.parse(JSON.stringify(SIM.DEFAULT_DESIGN)); Object.assign(d.case, { id: 40, linerThk }); Object.assign(d.grain, { shape, coreD: core, ptLen: 99, offset: 99, ptW: 2, pts: 5, finLen: 10 });
        ctx.clamp(d); const m = SIM.motorFromDesign(d); n++;
        if (!m.ok) throw new Error(`${shape}, core ${core}, liner ${linerThk}: ${m.errors[0].text}`);
      } }
    return n + " motors";
  });

  check("bench: a number that misses its band never prints as one inside it, and an ordinary one keeps its usual places", () => {
    const ctx = { BURN_SIM: SIM }, G = src("app/game.js"); vm.runInNewContext(cut(G, "function fmtSpec(", "\n  return t;}") + "\nthis.fmt=fmtSpec;", ctx);
    const f = ctx.fmt, eq = (a, b) => { if (a !== b) throw new Error(`${a}, expected ${b}`); };
    eq(f("Fav", 54.3, { lo: 42, hi: 54 }), "54.3"); eq(f("massFrac", 61.74, { lo: 62 }), "61.7"); eq(f("massFrac", 61.98, { lo: 62 }), "61.98");
    eq(f("Fav", 53.6, { lo: 42, hi: 54 }), "54"); eq(f("Fav", 71.6, { lo: 42, hi: 54 }), "72"); eq(f("I", 141.4), "141"); eq(f("I", 41.44), "41.4"); eq(f("apogee", NaN, { lo: 5 }), "NaN");
    for (const k in SIM.SPEC_INFO) for (let v = 50; v < 70; v += 0.0137) { const s = +f(k, v, { lo: 55, hi: 62 }); if ((s >= 55 && s <= 62) !== (v >= 55 && v <= 62)) throw new Error(`${k} ${v} prints ${s}`); }
  });

  check("firing screen: the 3D stand is told a run is playing (its automatic step down to Lite counts only those frames)", () => {
    const F = src("app/firing.js").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    if (!cut(F, "function frameFiring(", "FR.phase===\"count\"").includes("playing3d(true)")) throw new Error("frameFiring never says so; is the call inside a comment?");
  });

  check("Daily Spec: a streak goes on past the days the history keeps, and an old history without the count still reads", () => {
    const D = src("app/daily.js"), S = { daily: null, dailyHist: {} }, ctx = { S, clone: o => JSON.parse(JSON.stringify(o)), String };
    let now = new Date(2026, 0, 1);
    ctx.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(now.getTime()); } };
    vm.runInNewContext(cut(D, "const DAILY_HIST_MAX", "\n") + cut(D, "function todayStr()", "\n") + cut(D, "function dailyState(c){", "\n  return S.daily;}") +
      cut(D, "const LETTER_RANK", "\n") + D.slice(D.indexOf("function dailyRecord("), D.indexOf("const KIT_NAMES")) + "\nthis.api={todayStr,dailyRecord,dailyStreak};", ctx);
    const A = ctx.api, go = (n, g) => { for (let i = 0; i < n; i++) { now = new Date(2026, now.getMonth(), now.getDate() + 1); A.dailyRecord({ daily: A.todayStr(), start: {} }, g); } }, ok = { pass: true, letter: "B" };
    go(75, ok); if (A.dailyStreak() !== 75) throw new Error("after 75 days: " + A.dailyStreak()); if (Object.keys(S.dailyHist).length > 60) throw new Error("the history grew");
    A.dailyRecord({ daily: A.todayStr(), start: {} }, ok); if (A.dailyStreak() !== 75) throw new Error("a second firing counted twice");
    go(1, { pass: false }); if (A.dailyStreak() !== 75) throw new Error("today isn't over: " + A.dailyStreak()); go(1, ok); if (A.dailyStreak() !== 1) throw new Error("a missed day: " + A.dailyStreak());
    for (const k in S.dailyHist) delete S.dailyHist[k].s; go(4, ok); if (A.dailyStreak() !== 5) throw new Error("an old history: " + A.dailyStreak());
  });
};
