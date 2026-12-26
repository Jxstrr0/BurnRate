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
      for (const linerThk of [1.5, 1.6, 1.7]) for (let core = 8; core <= 24; core = +(core + 0.5).toFixed(1)) {
        const d = JSON.parse(JSON.stringify(SIM.DEFAULT_DESIGN)); Object.assign(d.case, { id: 40, linerThk }); Object.assign(d.grain, { shape, coreD: core, ptLen: 99, offset: 99, ptW: 2, pts: 5, finLen: 10 });
        ctx.clamp(d); const m = SIM.motorFromDesign(d); n++;
        if (!m.ok) throw new Error(`${shape}, core ${core}, liner ${linerThk}: ${m.errors[0].text}`);
      } }
    return n + " motors";
  });
};
