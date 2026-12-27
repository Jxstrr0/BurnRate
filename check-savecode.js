#!/usr/bin/env node
// Adapted from Scrapline check-savecode.js (12 November 2026).
/* Burn Rate: checks for the saves and the Back up / Restore save codes (src/app/save.js, src/app/savecode.js).
 *
 *   node check-savecode.js        run every check, print one line each, exit 1 if any fail
 *
 * It loads src/app/save.js and src/app/savecode.js together with a pretend localStorage and small stand-ins for the page
 * (toast, document), so it runs in plain node with no browser and tests the real hydrate(). The careers in it are made
 * by the real sim (the BURN_SIM block cut out of index.html), played for a few firings. It also makes sure index.html was
 * rebuilt with the current files. Keys: brn-save, brn-slot1 .. brn-slot3 (backed up), brn-library (backed up, and merged
 * into the phone's on a restore, 1.7) and brn-settings (this phone only, never in a backup). A new localStorage key goes into KEYS here as well as buMake / buWrite.
 * Zero dependencies (node >= 16).
 */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const ROOT = __dirname, FILES = ["save.js", "savecode.js"].map(f => path.join(ROOT, "src", "app", f));
const KEYS = ["brn-save", "brn-slot1", "brn-slot2", "brn-slot3", "brn-library"], PHONE_ONLY = ["brn-settings", "brn-passport", "brn-cloud", "brn-analytics"];   // brn-passport: the Longlight Passport stamp (app/passport.js), rebuilt from the save on every save, never backed up; brn-cloud: this phone's cloud backup code and switch (app/cloud.js), never backed up or sent; brn-analytics: this phone's Play counts switch ("off" only, app/analytics.js), never backed up

/* ---- the real sim, to make realistic careers ---- */
function loadSim() {
  const h = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), i = h.indexOf("Burn Rate: motor sim core");
  const mod = { exports: {} };
  vm.runInNewContext(h.slice(h.lastIndexOf("<script>", i) + 8, h.indexOf("</script>", i)), { module: mod, console });
  return mod.exports;
}
const SIM = loadSim();

/* ---- a pretend browser: localStorage in a Map, plus the page bits the two files touch ---- */
function fakeStorage() {
  const m = new Map();
  return {
    quota: Infinity,   // like a real browser's storage limit: a setItem that would go over it throws
    used: () => [...m].reduce((n, [k, v]) => n + k.length + v.length, 0),
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem(k, v) { v = String(v); const was = m.has(k) ? k.length + m.get(k).length : 0;
      if (this.used() - was + k.length + v.length > this.quota) throw new Error("QuotaExceededError"); m.set(k, v); },
    removeItem: k => { m.delete(k); },
    clear: () => m.clear(),
    dump: () => Object.fromEntries([...m].sort())
  };
}
function load(on) {   // on(event, handler): what the page's own window listeners are, for a check that needs to fire one
  const code = FILES.map(f => fs.readFileSync(f, "utf8")).join("\n") +
    "\n;globalThis.freshSave=freshSave;globalThis.__get=()=>S;globalThis.__set=v=>{S=v;};globalThis.__lib=()=>LIB;";
  const ctx = {
    localStorage: fakeStorage(), TextEncoder, TextDecoder, Uint8Array, JSON, Math, Date,
    VERSION: "test", BURN_SIM: SIM, toasts: [], toast(m) { ctx.toasts.push(m); },
    document: { addEventListener() {}, hidden: false, querySelectorAll: () => [] }, addEventListener: on || (() => {}),
    setTimeout: () => 1, clearTimeout() {}, navigator: {}, globalThis: null
  };
  ctx.globalThis = ctx; ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename: "save+savecode.js" });
  return ctx;
}

/* ---- realistic saves: a career a few firings in, made by the real sim ---- */
function career(seed, firings) {
  const car = SIM.newCareer(seed, "Saltpan Propulsion"); car.designs = {};
  for (let i = 0; i < firings; i++) {
    for (const id in SIM.FACILITIES) if (!SIM.canBuy(car, id)) SIM.buy(car, id);
    if (SIM.isBroke(car)) SIM.restartTier(car);
    const c = SIM.board(car).find(c => car.jobs[c.id] || !SIM.canTake(car, c.id)) || null;   // nothing left on offer: a free design firing
    if (c && !car.jobs[c.id]) SIM.takeJob(car, c.id);
    const d = JSON.parse(JSON.stringify(c ? c.solution : SIM.DEFAULT_DESIGN)), key = c ? c.id : "free"; if (c) car.designs[c.id] = d;
    const m = SIM.motorFromDesign(d), bill = SIM.firingCost(c ? c.stand : "s3", m, d), n = (c ? car.jobs[c.id].n : i) + 1, seedS = SIM.fireSeed(car, key, n);
    const f = SIM.fire(d, { tGrain: 14, logRate: 120 }, seedS), g = c ? SIM.grade(c, f) : { pass: false, why: "free" }, out = SIM.settle(car, c, g, bill.total);
    SIM.logFiring(car, { day: out.day, key, n, slot: "dusk", seed: seedS, rate: 120, design: d, letter: g.pass ? g.letter : null, why: g.pass ? null : g.why, fee: bill.fee, cost: bill.total, paid: out.paid, late: out.late });
  }
  return JSON.parse(JSON.stringify(car));
}
const game = over => Object.assign({ v: 1, career: career("chk", 4), free: JSON.parse(JSON.stringify(SIM.DEFAULT_DESIGN)), freeN: 3, lastBackup: 0 }, over || {});
/* a motor library: n saved motors named name 1 .. name n, and a best on one job */
const lib = (name, n, best) => ({ v: 1, motors: Array.from({ length: n }, (_, i) => ({ name: name + " " + (i + 1),
  d: Object.assign(JSON.parse(JSON.stringify(SIM.DEFAULT_DESIGN)), { igniter: i % 2 ? "m" : "s" }), des: "G55", at: 1760000000000 + i })),
  bests: { "kumtal-first": best || { l: "B", n: 3, at: 1760000000000 } } });
const seed = st => {
  st.clear();
  st.setItem("brn-save", JSON.stringify(game()));
  st.setItem("brn-slot1", JSON.stringify(Object.assign(game({ career: null }), { savedAt: 1760000000000 })));
  st.setItem("brn-slot3", JSON.stringify(Object.assign(game({ career: career("other", 2) }), { savedAt: 1760100000000 })));
  st.setItem("brn-library", JSON.stringify(lib("Here", 2)));
  st.setItem("brn-settings", JSON.stringify({ theme: "dark" }));
};
const plain = o => JSON.parse(JSON.stringify(o));   // objects made inside the vm have their own Object/Array, so copy them out before comparing
const msg = (ctx, text) => { try { ctx.buRead(text); } catch (e) { return e.bu || "crash:" + e.message; } return "ok"; };
const live = (ctx, o) => { ctx.__set(JSON.parse(JSON.stringify(o))); };

/* ---- the checks ---- */
const checks = [];
const check = (name, fn) => checks.push([name, fn]);

check("index.html carries the current save.js and savecode.js (run `node build.js` if not)", () => {
  const h = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  for (const f of FILES) assert(h.includes(fs.readFileSync(f, "utf8")), path.basename(f));
});
check("the storage keys the page uses are the brn- keys this check knows", () => {
  const save = fs.readFileSync(FILES[0], "utf8");
  assert(/SAVE_KEY="brn-save"/.test(save) && /slotKey=i=>"brn-slot"\+i/.test(save), "save and slot keys in app/save.js");
  assert(/BU_KEY="brn-save"/.test(fs.readFileSync(FILES[1], "utf8")), "savecode.js's key");
  const h = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const keys = new Set([...h.matchAll(/["'](brn-[a-z0-9-]+)["']/g)].map(m => m[1]).filter(k => !/^brn-shell/.test(k)));
  for (const k of keys) assert(KEYS.includes(k) || PHONE_ONLY.includes(k) || k === "brn-slot", "index.html uses key " + k + ", which this check doesn't know (add it to buMake / buWrite and KEYS)");
  assert(!/localStorage\.clear\(\)\s*[;,)]/.test(h.replace(/\/\*[\s\S]*?\*\//g, "")), "never localStorage.clear()");
});
check("hydrate takes a real career and rejects broken ones without touching S", () => {
  const a = load(); const good = game();
  assert.strictEqual(a.hydrate(good), true);
  assert.deepStrictEqual(plain(a.__get()), plain(Object.assign(a.freshSave(), good)));
  const running = a.__get();
  const bad = [null, [], { v: 2 }, { v: 0 }, { v: "1" }, game({ career: "yes" }), game({ career: Object.assign(game().career, { money: "lots" }) }),
    game({ career: Object.assign(game().career, { log: {} }) }), game({ career: Object.assign(game().career, { jobs: { x: { due: "soon", pay: 1, n: 0 } } }) }),
    game({ free: { grain: 1 } }), game({ career: Object.assign(game().career, { designs: { x: [] } }) })];
  for (const o of bad) { assert.strictEqual(a.hydrate(o), false, JSON.stringify(o).slice(0, 60)); assert.strictEqual(a.__get(), running); }
});
check("save() writes brn-save; a slot keeps its own copy and loads back", () => {
  const a = load(); live(a, game());
  assert.strictEqual(a.save(true), true);
  assert.deepStrictEqual(JSON.parse(a.localStorage.getItem("brn-save")), plain(a.snapshot()));
  assert.strictEqual(a.saveSlot(2), true);
  const before = plain(a.__get().career);
  a.__get().career.money = -5; a.save(true);
  assert.strictEqual(a.loadSlot(2), true);
  assert.deepStrictEqual(plain(a.__get().career), before);
  assert.strictEqual(a.loadSlot(1), false, "an empty slot doesn't load");
});
check("a tab with nothing waiting writes nothing as it closes, and never writes over a save another tab made (1.9.1.3)", () => {
  const hooks = {}, a = load((n, f) => { hooks[n] = f; }), st = a.localStorage; seed(st); a.loadSave();
  assert.strictEqual(a.save(true), true); a.save();   // a change, saved, and one still waiting
  hooks.pagehide(); const mine = st.getItem("brn-save");
  const newer = JSON.stringify(game({ freeN: 99 })); st.setItem("brn-save", newer);   // the other tab
  hooks.pagehide(); assert.strictEqual(st.getItem("brn-save"), newer, "closing an idle tab wrote over the newer save");
  assert.notStrictEqual(mine, newer);
  assert.strictEqual(a.save(true), false); assert.strictEqual(st.getItem("brn-save"), newer, "a change in the old tab wrote over it");
  a.savTake(); assert.strictEqual(a.save(true), true); assert.notStrictEqual(st.getItem("brn-save"), newer, "the player's answer lets it save");
  assert.strictEqual(a.save(true), true, "and it goes on saving");
});
check("a save that can't be read is left alone until the player says so (1.9.1.3)", () => {
  for (const raw of ["{broken", JSON.stringify(game({ v: 9 })), '{"v":1,"career":{"money":1}}']) {
    const a = load(); a.localStorage.setItem("brn-save", raw); a.loadSave();
    assert.strictEqual(a.save(true), false, raw.slice(0, 20)); assert.strictEqual(a.localStorage.getItem("brn-save"), raw);
    a.savTake(); assert.strictEqual(a.save(true), true); assert.notStrictEqual(a.localStorage.getItem("brn-save"), raw);
  }
  const b = load(); b.loadSave(); assert.strictEqual(b.save(true), true, "a new player's game saves");
});
check("loading a slot keeps this phone's Daily Spec: today's run and the days of both (1.9.1.3)", () => {
  const a = load(), day = (d, best) => ({ date: d, n: 2, best, bestN: 1, marks: "A", design: JSON.parse(JSON.stringify(SIM.DEFAULT_DESIGN)) });
  a.localStorage.setItem("brn-slot1", JSON.stringify(game({ daily: day("2026-12-01", "B"), dailyHist: { "2026-12-01": { l: "B", n: 2 }, "2026-11-30": { l: "A", n: 1 } } })));
  live(a, game({ career: career("second", 1), daily: day("2026-12-03", "A"), dailyHist: { "2026-12-01": { l: null, n: 1 }, "2026-12-02": { l: "C", n: 1 }, "2026-12-03": { l: "A", n: 2, s: 2 } } }));
  assert.strictEqual(a.loadSlot(1), true);
  assert.strictEqual(a.__get().career.seed, "chk", "the slot's career"); assert.strictEqual(a.__get().daily.date, "2026-12-03");
  assert.deepStrictEqual(plain(a.__get().dailyHist), { "2026-12-01": { l: "B", n: 2 }, "2026-11-30": { l: "A", n: 1 }, "2026-12-02": { l: "C", n: 1 }, "2026-12-03": { l: "A", n: 2, s: 2 } });
});
check("round trip: everything comes back on a fresh browser, and brn-settings stays on this phone", () => {
  const a = load(); seed(a.localStorage); live(a, game());
  const code = a.buCode(), before = a.localStorage.dump();
  assert(code.startsWith("BRN1:") && /^BRN1:[A-Za-z0-9_-]+$/.test(code), "only base64url characters after BRN1:");
  const b = load();   // another phone: nothing saved yet
  const r = b.buRead(code);
  assert.strictEqual(r.kind, "full");
  assert.deepStrictEqual(plain(r.data.save), plain(a.snapshot()));
  assert.strictEqual(r.data.slots.length, 3);
  assert.strictEqual(r.data.slots[1], null, "empty slot 2 stays empty");
  assert(b.buWrite(r.data));
  assert.deepStrictEqual(Object.keys(b.localStorage.dump()).sort(), KEYS.filter(k => k !== "brn-slot2").sort());
  for (const k of ["brn-slot1", "brn-slot3"]) assert.deepStrictEqual(JSON.parse(b.localStorage.getItem(k)), JSON.parse(before[k]), k);
  assert(!JSON.stringify(r.data).includes('"theme":"dark"'), "settings stayed out of the backup");
});
check("a brand-new player (no career yet) round trips, and restoring it clears the slots", () => {
  const a = load(); live(a, a.freshSave());
  const r = a.buRead(a.buCode()).data;
  assert.deepStrictEqual(plain(r.slots), [null, null, null]);
  const b = load(); seed(b.localStorage);
  assert(b.buWrite(r));
  assert.deepStrictEqual(Object.keys(b.localStorage.dump()).sort(), ["brn-library", "brn-save", "brn-settings"], "a code with no library leaves this phone's alone");
});
check("code is much shorter than the save it holds", () => {
  const a = load(); seed(a.localStorage); live(a, game({ career: career("long", 30) }));
  const raw = JSON.stringify(a.buMake()).length, code = a.buCode().length;
  assert(code < raw * 0.6, `code ${code} vs JSON ${raw}`);
});
check("spaces, line breaks and text around the code are fine", () => {
  const a = load(); seed(a.localStorage); live(a, game());
  const code = a.buCode(), mid = code.length >> 1;
  const messy = "here's my save:\n  " + code.slice(0, mid) + "\n ​" + code.slice(mid, mid + 40) + "  " + code.slice(mid + 40) + '" thanks!';
  assert.strictEqual(a.buRead(messy).kind, "full");
});
check("words pasted after the code are fine too: a signature, a second line, a quote", () => {
  const a = load(); seed(a.localStorage); live(a, game()); const code = a.buCode();
  for (const s of [code + "\n\nSent from my iPhone", code + " thanks", "Here it is:\n" + code + "\nDay 12, day 13. See you", code + " \u201cok\u201d", code.slice(0, 60) + "\n" + code.slice(60) + "\nSent from my iPhone"])
    assert.strictEqual(msg(a, s), "ok", s.slice(-40));
  assert.strictEqual(msg(a, code.slice(0, 300) + " Sent from my iPhone"), "damaged", "a cut-off code with a signature is still cut off");
});
check("a damaged code is rejected (one character changed)", () => {
  const a = load(); seed(a.localStorage); live(a, game());
  const code = a.buCode();
  for (const at of [6, code.length >> 1, code.length - 3]) {
    const c = code[at] === "A" ? "B" : "A";
    assert.strictEqual(msg(a, code.slice(0, at) + c + code.slice(at + 1)), "damaged", "changed at " + at);
  }
});
check("a cut-off code is rejected", () => {
  const a = load(); seed(a.localStorage); live(a, game());
  const code = a.buCode();
  for (const n of [1, 6, 7, 50, code.length >> 1, code.length - 6]) assert.strictEqual(msg(a, code.slice(0, code.length - n)), "damaged", "cut " + n);
  assert.strictEqual(msg(a, code.slice(0, 200) + code.slice(260)), "damaged", "chunk missing from the middle");
  assert.strictEqual(msg(a, "BRN1:"), "damaged");
});
check("a code from another game is rejected (Scrapline, Lombard)", () => {
  const a = load();
  assert.strictEqual(msg(a, "SCR1:CYQwLiBcIAQBYA6s9ccc5z"), "other");
  assert.strictEqual(msg(a, "LMB1.CYQwLiBcIAQBYA6s9ccc5z.abc"), "other");
});
check("a code from a newer version gets its own message", () => {
  const a = load(); live(a, game());
  const body = a.buCode().slice(5);
  assert.strictEqual(msg(a, "BRN2:" + body), "newer");
  assert.strictEqual(msg(a, "BRN12:" + body), "newer");
});
check("empty and junk pastes get a friendly message, never a crash", () => {
  const a = load();
  assert.strictEqual(msg(a, ""), "empty");
  assert.strictEqual(msg(a, "   \n "), "empty");
  assert.strictEqual(msg(a, null), "empty");
  assert.strictEqual(msg(a, "hello there"), "notcode");
  assert.strictEqual(msg(a, "BRN1:!!!!!!!!!!!!"), "damaged");
  assert.strictEqual(msg(a, "BRN0:" + "A".repeat(20)), "notcode");
});
const pack = (a, d) => { const body = a.buZip(new TextEncoder().encode(JSON.stringify(d))); return "BRN1:" + body + a.buSum(body); };
check("a well-formed code with a broken save inside is refused and nothing is written", () => {
  const a = load(); seed(a.localStorage); const before = a.localStorage.dump();
  const g = game(), c = g.career;
  const bad = [
    { v: 1, save: { career: {} }, slots: [] },                                        // no v
    { v: 1, save: game({ v: 9 }), slots: [] },                                        // a save from a newer version
    { v: 1, save: game({ v: "1" }), slots: [] },                                      // v not a number
    { v: 1, save: game(), slots: [null, null, null, null] },                          // too many slots
    { v: 1, save: game({ career: Object.assign({}, c, { money: "lots" }) }), slots: [] },
    { v: 1, save: game({ career: Object.assign({}, c, { day: null }) }), slots: [] },
    { v: 1, save: game({ career: Object.assign({}, c, { jobs: [] }) }), slots: [] },
    { v: 1, save: game({ career: Object.assign({}, c, { log: "none" }) }), slots: [] },
    { v: 1, save: game({ career: Object.assign({}, c, { seed: 5 }) }), slots: [] },
    { v: 1, save: game({ career: Object.assign({}, c, { shots: { "dala-g48": "many" } }) }), slots: [] },
    { v: 1, save: game({ career: Object.assign({}, c, { dropped: { "dala-g48": 3 } }) }), slots: [] },
    { v: 1, save: game({ career: "started" }), slots: [] },
    { v: 1, save: game({ free: [1] }), slots: [] },
    { v: 1, save: game(), slots: [{ v: 1, career: { money: 1 } }] },                  // a broken slot
    { v: 1, save: game(), slots: "none" },
    { v: 2, save: game(), slots: [] },
    [game()], "just a string", 42, null
  ];
  for (const d of bad) assert.strictEqual(msg(a, pack(a, d)), "bad", JSON.stringify(d).slice(0, 80));
  assert.strictEqual(msg(a, pack(a, { v: 1, save: game(), slots: [game(), null, null] })), "ok", "and the same thing done right passes");
  assert.deepStrictEqual(a.localStorage.dump(), before);
});
check("a code that hides markup is refused or made harmless (a design holds numbers and ids only; no text keeps < > \" ' `)", () => {
  const a = load(); seed(a.localStorage); const before = a.localStorage.dump();
  const H = "\"><img src=x onerror=alert(1)>";
  const withDesign = f => { const g = game(); f(g.free); return { v: 1, save: g, slots: [] }; };
  const bad = [
    withDesign(d => { d.grain.segs = "2" + H; }),                                     // a number saved as text
    withDesign(d => { d.case.wall = "1.5 "; }),                                       // text with a space is no id
    withDesign(d => { d.nozzle.throatD = [6.5]; }),
    withDesign(d => { d.grain.prop = "tr2" + H; }),                                   // a table id is letters, digits, . _ - only
    withDesign(d => { d.igniter = H; }),
    withDesign(d => { d.airframe = { body: H, nose: "ogive", fins: "three" }; })
  ];
  for (const d of bad) assert.strictEqual(msg(a, pack(a, d)), "bad", JSON.stringify(d.save.free).slice(0, 120));
  assert.deepStrictEqual(a.localStorage.dump(), before, "a refused code writes nothing");
  /* free text (a name, a logbook line, a key) is kept, with the five characters swapped for look-alikes */
  const g = game(); g.career.name = "Bob's <Rockets>" + H; g.career.log[0].why = H; g.career.done["x" + H] = 1;
  const code = pack(a, { v: 1, save: g, slots: [plain(g), null, null], lib: lib("Mine" + H, 1) });
  assert.strictEqual(msg(a, code), "ok");
  assert.strictEqual(a.buWrite(a.buRead(code).data), true);
  const risky = /[<>"'`]/, walk = (v, where) => {
    if (typeof v === "string") assert(!risky.test(v), where + " still holds markup characters: " + v.slice(0, 60));
    else if (v && typeof v === "object") for (const k of Object.keys(v)) { assert(!risky.test(k), where + " has a risky key"); walk(v[k], where + "." + k); }
  };
  for (const k of KEYS) { const j = a.localStorage.getItem(k); if (j) walk(JSON.parse(j), k); }
  assert.strictEqual(a.hydrate(JSON.parse(a.localStorage.getItem("brn-save"))), true);
  assert.strictEqual(a.__get().career.name, "Bob’s ‹Rockets›”›‹img src=x onerror=alert(1)›");
  walk(plain(a.__get()), "the running game"); a.loadLib(); walk(plain(a.__lib()), "the library");
  /* and a save the game wrote itself comes through untouched */
  const own = game(); assert.deepStrictEqual(plain(a.cleanText(plain(own))), plain(own));
});
check("a write that fails half way (storage full) puts every key back the way it was", () => {
  const a = load(); seed(a.localStorage); a.localStorage.setItem("brn-slot2", JSON.stringify(game({ career: null })));
  const before = a.localStorage.dump();
  const huge = game({ career: career("huge", 60) });
  const r = { v: 1, save: game({ freeN: 9 }), slots: [game(), null, huge] };   // slot 3 won't fit
  a.localStorage.quota = a.localStorage.used() + 2000;
  assert.strictEqual(a.buWrite(r), false);
  assert.deepStrictEqual(a.localStorage.dump(), before);
  a.localStorage.quota = Infinity;
  assert.strictEqual(a.buWrite(r), true);
  assert.deepStrictEqual(JSON.parse(a.localStorage.getItem("brn-slot3")), plain(huge));
});
check("a trial load never changes the running game", () => {
  const a = load(); live(a, game()); const running = a.__get();
  a.buRead(a.buCode());
  assert.strictEqual(a.__get(), running);
});
check("packing survives big, varied saves (the LZW dictionary fills up)", () => {
  const a = load();
  let x = 12345; const rnd = () => (x = (x * 1103515245 + 12345) >>> 0) / 4294967296;
  const big = game({ career: career("big", 100) });
  big.career.name = "Ақсор ⚙ Стенд " + rnd().toString(36);
  for (const e of big.career.log) e.seed += rnd().toString(36);
  live(a, big);
  assert.deepStrictEqual(plain(a.buRead(a.buCode()).data.save), plain(a.snapshot()));
  const bytes = new TextEncoder().encode("abababababababababab");
  assert.deepStrictEqual(Array.from(a.buUnzip(a.buZip(bytes))), Array.from(bytes), "KwKwK case");
  assert.deepStrictEqual(plain(a.buUnzip(a.buZip(new Uint8Array(0)))), []);
});
check("a logbook entry restored from a code fires the same motor again (same report)", () => {
  const a = load(); live(a, game());
  const e = plain(a.buRead(a.buCode()).data.save).career.log[0];
  const f1 = SIM.fire(e.design, { tGrain: 14, logRate: e.rate }, e.seed), f2 = SIM.fire(game().career.log[0].design, { tGrain: 14, logRate: 120 }, game().career.log[0].seed);
  assert.deepStrictEqual(f1.log, f2.log);
});
check("a short code built to unpack to gigabytes is stopped early and reads as damaged", () => {
  const a = load();
  /* 40 MB of one letter packs to a few thousand characters (buZip is the game's own packer) */
  const body = a.buZip(new Uint8Array(40e6).fill(97)), code = "BRN1:" + body + a.buSum(body);
  assert(code.length < 40000, "the test code should be short, it is " + code.length);
  let n = 0; try { n = a.buUnzip(body).length; } catch (e) { n = -1; }
  assert.strictEqual(n, -1, "unpacked " + n + " bytes instead of stopping");
  assert.throws(() => a.buRead(code), e => e && e.bu === "damaged");
  assert.strictEqual(a.buUnzip(a.buZip(new Uint8Array(2e6).fill(97))).length, 2e6);   // a big real backup still unpacks
});
check("a backup file (the code plus a line break) reads back, and its name carries the local date", () => {
  const a = load(); seed(a.localStorage); live(a, game());
  const file = a.buCode() + "\r\n";
  assert.deepStrictEqual(plain(a.buRead(file).data.save), plain(a.snapshot()));
  assert.strictEqual(a.buFileName(new Date(2026, 0, 5, 23, 30)), "burnrate-backup-2026-01-05.txt");
});

check("the motor library: a restore merges it into this phone's (motors kept, the better best), and a broken one is refused", () => {
  const a = load(); seed(a.localStorage); a.loadLib(); live(a, game());
  const code = a.buCode();
  assert.deepStrictEqual(plain(a.buRead(code).data.lib), lib("Here", 2));
  const b = load(); b.localStorage.setItem("brn-library", JSON.stringify(lib("Phone", 11, { l: "A", n: 5, at: 1 })));
  assert(b.buWrite(b.buRead(code).data)); b.loadLib();
  const L = plain(b.__lib());
  assert.strictEqual(L.motors.length, 12, "capped at 12");
  assert.deepStrictEqual(L.motors.map(m => m.name).slice(0, 11), lib("Phone", 11).motors.map(m => m.name), "this phone's motors come first");
  assert.strictEqual(L.motors[11].name, "Here 1");
  assert.deepStrictEqual([L.bests["kumtal-first"].l, L.bests["kumtal-first"].n], ["A", 3], "the better grade and the fewer firings, from either");
  const again = load(); again.localStorage.setItem("brn-library", JSON.stringify(lib("Here", 2)));
  assert(again.buWrite(again.buRead(code).data));
  assert.strictEqual(JSON.parse(again.localStorage.getItem("brn-library")).motors.length, 2, "restoring the same motors twice doesn't double them");
  for (const l of [{ v: 2, motors: [], bests: {} }, { v: 1, motors: {}, bests: {} }, { v: 1, motors: [{ name: "x", d: null, at: 1 }], bests: {} },
    { v: 1, motors: [], bests: { x: { l: "D", n: 1 } } }, { v: 1, motors: [], bests: { x: { l: "A", n: 0 } } }])
    assert.strictEqual(msg(a, pack(a, { v: 1, save: game(), slots: [], lib: l })), "bad", JSON.stringify(l));
});
check("a save naming a stand or slot the game hasn't, or a lot bigger than a tender's, is refused; one that names real ones loads (1.7.1.1)", () => {
  const a = load(); const running = (live(a, game()), a.__get());
  const withCar = f => { const g = game(); f(g.career); return g; };
  const bad = [
    withCar(c => { c.stands.zz = true; }), withCar(c => { c.stands.constructor = true; }),
    withCar(c => { c.log[0].slot = "nope"; }), withCar(c => { c.log[0].slot = "toString"; }), withCar(c => { delete c.log[0].slot; }),
    withCar(c => { c.log[0].lot = 1e9; }), withCar(c => { c.log[0].lot = SIM.CAREER.lot.n + 1; }), withCar(c => { c.log[0].lot = 0; }),
    withCar(c => { c.log[0].lot = 2.5; }), withCar(c => { c.log[0].lot = "5"; }), withCar(c => { c.log.push("a line"); })];
  for (const o of bad) { assert.strictEqual(a.hydrate(o), false, JSON.stringify(o.career.log[0]).slice(0, 80)); assert.strictEqual(a.__get(), running); }
  for (const o of bad) assert.strictEqual(msg(a, pack(a, { v: 1, save: o, slots: [] })), "bad");
  const good = withCar(c => { for (const s in SIM.STANDS) c.stands[s] = false; c.log.forEach((e, i) => { e.slot = Object.keys(SIM.SLOTS)[i % 4]; });
    c.log[0].lot = SIM.CAREER.lot.n; c.log[0].fails = 1; c.log[1].lot = null; });
  assert.strictEqual(a.hydrate(good), true);
  assert.deepStrictEqual(plain(a.__get().career), plain(good.career));
});
check("the motor library: a code with a motor named longer than the game names one is refused; a phone that took some in keeps its other motors (1.7.1.1)", () => {
  const a = load(); seed(a.localStorage);
  const long = (name, des) => { const l = lib("Ok", 2); l.motors.push(Object.assign(plain(l.motors[0]), { name, des })); return l; };
  for (const l of [long("x".repeat(41), "G55"), long("Fine", "G".repeat(25)), long("Fine", 7)])
    assert.strictEqual(msg(a, pack(a, { v: 1, save: game(), slots: [], lib: l })), "bad", JSON.stringify(l.motors[2]).slice(0, 60));
  assert.strictEqual(msg(a, pack(a, { v: 1, save: game(), slots: [], lib: long("x".repeat(40), "G".repeat(24)) })), "ok", "40 characters, the game's own limit, pass");
  /* a phone whose library already holds long names (taken in before 1.7.1.1): they go, the rest stay, and storage is rewritten */
  const hit = lib("Mine", 3); for (let i = 0; i < 4; i++) hit.motors.push(Object.assign(plain(hit.motors[0]), { name: i + "y".repeat(5000) }));
  const b = load(); b.localStorage.setItem("brn-library", JSON.stringify(hit)); b.loadLib();
  assert.deepStrictEqual(plain(b.__lib().motors).map(m => m.name), ["Mine 1", "Mine 2", "Mine 3"]);
  assert.deepStrictEqual(JSON.parse(b.localStorage.getItem("brn-library")).motors.length, 3, "the long ones are gone from storage too");
  /* and a restore onto such a phone merges only the short ones */
  a.loadLib(); live(a, game()); const code = a.buCode();
  const c = load(); c.localStorage.setItem("brn-library", JSON.stringify(hit));
  assert(c.buWrite(c.buRead(code).data));
  assert.deepStrictEqual(JSON.parse(c.localStorage.getItem("brn-library")).motors.map(m => m.name), ["Mine 1", "Mine 2", "Mine 3", "Here 1", "Here 2"]);
});
check("personal bests: the best grade and the fewest firings are kept, and an aborted firing puts the old record back", () => {
  const a = load(); a.loadLib();
  let r = a.recordBest("j", "B", 3); assert(r.first && !r.grade && !r.fewer);
  r = a.recordBest("j", "C", 2); assert(!r.first && !r.grade && r.fewer);
  assert.deepStrictEqual([a.__lib().bests.j.l, a.__lib().bests.j.n], ["B", 2]);
  r = a.recordBest("j", "A", 4); assert(r.grade && !r.fewer);
  a.unrecordBest("j", r.prev); assert.deepStrictEqual([a.__lib().bests.j.l, a.__lib().bests.j.n], ["B", 2]);
  r = a.recordBest("k", "A", 1); a.unrecordBest("k", r.prev); assert(!("k" in a.__lib().bests));
  assert.deepStrictEqual(Object.keys(JSON.parse(a.localStorage.getItem("brn-library")).bests), ["j"]);
});

/* ---- cloud backup (src/app/cloud.js): the code, this phone's key, and what a backup holds ---- */
function loadCloud(store, more) {
  const ctx = { localStorage: store || fakeStorage(), crypto: require("crypto").webcrypto, S: null, navigator: {}, setTimeout, clearTimeout, toast() {},
    esc: s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"), buWhat: o => "day " + (o ? o.day : "?"), JSON, Date, Error };
  Object.assign(ctx, more);
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "src", "app", "cloud.js"), "utf8") + "\nthis.api={clClean,clShow,clNew,clState,clFp,clHtml,clSoon,clSend,clFind,clStatus,force(){clForce=clDirty=true;},keep(){const c=clState();c.fp=clFpOf(clThere);clThere=null;clErr=\"\";}};", ctx, { filename: "cloud.js" });
  return ctx.api;
}
check("cloud codes are 16 letters and numbers nobody can misread; typed ones are tidied, bad ones refused", () => {
  const c = loadCloud();
  const seen = new Set();
  for (let i = 0; i < 200; i++) { const k = c.clNew(); assert(/^[2-9A-HJKMNP-Z]{16}$/.test(k), k); seen.add(k); }
  assert.strictEqual(seen.size, 200);
  assert.strictEqual(c.clClean(" k7qf-2mxp-9wcd-ht4r "), "K7QF2MXP9WCDHT4R");
  assert.strictEqual(c.clShow("K7QF2MXP9WCDHT4R"), "K7QF-2MXP-9WCD-HT4R");
  for (const bad of ["", "K7QF2MXP9WCDHT4", "K7QF2MXP9WCDHT4R2", "K7QF2MXP9WCDHT4O", "K7QF2MXP9WCDHT41", null, {}]) assert.strictEqual(c.clClean(bad), null, String(bad));
});
check("this phone's cloud key: anything odd in it reads as off with no code, and nothing from it reaches the page as markup", () => {
  for (const raw of ["{nope", "[1,2]", "null", '{"code":"<b>x</b>","on":"yes","last":-5,"fp":"zz<>"}', '{"on":true,"last":1e99}']) {
    const st = fakeStorage(); st.setItem("brn-cloud", raw);
    const api = loadCloud(st), s = api.clState();
    assert.strictEqual(s.code, null, raw); assert.strictEqual(s.last, 0, raw); assert(/^[0-9a-f]*$/.test(s.fp), raw);
    if (raw.includes('"yes"')) assert.strictEqual(s.on, false);
    assert(!api.clHtml().includes("<b>x"), raw);
  }
  const st = fakeStorage(); st.setItem("brn-cloud", '{"code":"K7QF-2MXP-9WCD-HT4R","on":true,"last":5,"fp":"ab12"}');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(loadCloud(st).clState())), { code: "K7QF2MXP9WCDHT4R", on: true, last: 5, fp: "ab12" });
  const c = loadCloud();
  assert.strictEqual(c.clFp(JSON.stringify({ a: 1, at: 0 })), c.clFp(JSON.stringify({ a: 1, at: 0 })));
  assert.notStrictEqual(c.clFp(JSON.stringify({ a: 1 })), c.clFp(JSON.stringify({ a: 2 })));
});
/* two phones on one cloud code: a send looks before it writes, and stops when the copy up there isn't its own (1.9.1.3) */
const cloudCheck = async () => {
  const cloud = new Map(); let puts = 0, down = false;
  const net = async (u, o) => { if (down) throw new Error("offline");
    if (o && o.method === "PUT") { puts++; cloud.set(u, JSON.parse(o.body)); return { ok: true, status: 200, json: async () => ({ ok: true }) }; }
    return cloud.has(u) ? { ok: true, status: 200, json: async () => cloud.get(u) } : { ok: false, status: 404 }; };
  const phone = day => { const p = { day }, st = fakeStorage(); st.setItem("brn-cloud", '{"code":"K7QF2MXP9WCDHT4R","on":true}');
    p.c = loadCloud(st, { fetch: net, buMake: () => ({ v: 1, at: Math.random(), save: { day: p.day } }), buCode: d => JSON.stringify(d),
      buRead: t => { const d = JSON.parse(t); if (!d.save) throw new Error("bad"); return { kind: "full", data: d }; }, document: undefined });
    p.send = async leaving => { p.c.force(); await p.c.clSend(leaving === true); }; p.fp = () => p.c.clState().fp; return p; };
  const up = () => JSON.parse([...cloud.values()][0].code).save.day, a = phone(1), b = phone(60);
  await a.send(); assert.strictEqual(up(), 1); a.day = 2; await a.send(); assert.strictEqual(up(), 2, "its own copy is replaced as before");
  b.c.clState().fp = a.fp(); await b.send(); assert.strictEqual(up(), 60, "a phone that restored the copy carries on");
  await a.send(); assert.strictEqual(up(), 60, "the phone that is behind wrote over the newer copy"); assert.strictEqual(a.c.clStatus(), "Paused");
  assert(a.c.clHtml().includes("day 60") && a.c.clHtml().includes("data-cl-keep"));
  const n = puts; await a.send(); await a.send(true); assert.strictEqual(puts, n, "paused means paused");
  a.c.keep(); await a.send(); assert.strictEqual(up(), 2, "Keep this one sends it");
  await b.send(true); assert.strictEqual(up(), 60, "a look a moment ago lets a closing page send");
  const late = phone(5); await late.send(true); assert.strictEqual(up(), 60, "a closing page that never looked doesn't");
};
/* a look whose answer is cut off half way is not "nothing up there": nothing is sent, and it tries again (1.9.1.3) */
const cutOffCheck = async () => {
  let cut = true, copy = '{"v":1,"at":1,"save":{"day":60}}', puts = 0; const st = fakeStorage(); st.setItem("brn-cloud", '{"code":"K7QF2MXP9WCDHT4R","on":true}');
  const c = loadCloud(st, { setTimeout: () => 1, clearTimeout() {}, buMake: () => ({ save: { day: 1 } }), buCode: d => JSON.stringify(d),
    buRead: t => { const d = JSON.parse(t); return { kind: "full", data: d }; },
    fetch: async (u, o) => { if (o.method === "PUT") { puts++; return { ok: true, status: 200 }; }
      return { ok: true, status: 200, json: async () => { if (cut) throw new TypeError("terminated"); return { code: copy }; } }; } });
  c.force(); await c.clSend(false); assert.strictEqual(puts, 0, "a look cut off half way let the copy up there be written over"); assert.strictEqual(c.clStatus(), "Not sent");
  cut = false; c.force(); await c.clSend(false); assert.strictEqual(puts, 0); assert.strictEqual(c.clStatus(), "Paused", "the next look sees the other phone's game");
  c.keep(); copy = "not a backup"; c.force(); await c.clSend(false); assert.strictEqual(puts, 1, "a copy that arrives whole but can't be read is still nothing to lose");
};
/* no send starts while Restore from cloud is looking, or the old game could land on top of the one just restored (1.9.1.3) */
const restoreRaceCheck = async () => {
  let day = 1, puts = 0, asked = 0, go; const held = new Promise(r => { go = r; }), code = JSON.stringify({ v: 1, save: { day: 4 } }), st = fakeStorage();
  st.setItem("brn-cloud", '{"code":"K7QF2MXP9WCDHT4R","on":true}');
  const c = loadCloud(st, { setTimeout: () => 1, clearTimeout() {}, buMake: () => ({ v: 1, save: { day } }), buCode: d => JSON.stringify(d), buRead: t => ({ kind: "full", data: JSON.parse(t) }),
    buFiring: () => false, buRestoreOpen() {}, $: () => ({}), buRestore: () => { day = 4; return true; },
    fetch: async (u, o) => { if (o.method === "PUT") { puts++; return { ok: true, status: 200 }; } if (asked++) await held; return { ok: true, status: 200, json: async () => ({ code, savedAt: 1 }) }; } });
  const find = c.clFind("K7QF2MXP9WCDHT4R", {}); c.force(); const send = c.clSend(false);
  await find; assert.strictEqual(day, 4); go(); await send; assert.strictEqual(puts, 0, "the game from before the restore went up over the restored one");
  day = 5; c.force(); await c.clSend(false); assert.strictEqual(puts, 1, "sending carries on after the restore");
};
/* a send as the page closes can't look first: a look from before the page was put away, or before one that failed, doesn't count (1.9.1.4) */
const awayCheck = async () => {
  let day = 1, up = null, puts = 0, deaf = false, held = null, timer = null; const on = {}, st = fakeStorage(), settle = () => new Promise(r => setImmediate(r));
  st.setItem("brn-cloud", '{"code":"K7QF2MXP9WCDHT4R","on":true}');
  const document = { addEventListener: (t, f) => { on[t] = f; }, querySelectorAll: () => [], hidden: false };
  const c = loadCloud(st, { document, addEventListener: (t, f) => { on[t] = f; }, setTimeout: f => { timer = f; return 1; }, clearTimeout: () => { timer = null; },
    buMake: () => ({ v: 1, save: { day } }), buCode: d => JSON.stringify(d), buRead: t => ({ kind: "full", data: JSON.parse(t) }),
    fetch: async (u, o) => { if (o.method === "PUT") { puts++; up = o.body; if (held) await held; return { ok: true, status: 200, json: async () => ({ ok: true }) }; }
      if (deaf) throw new Error("no answer");
      return up ? { ok: true, status: 200, json: async () => JSON.parse(up) } : { ok: false, status: 404 }; } });
  const play = d => { day = d; c.clSoon(); };
  const wait = async () => { const f = timer; timer = null; if (f) f(); await settle(); };   // the 15 s go by
  const view = async hidden => { document.hidden = hidden; on.visibilitychange(); await settle(); };
  const close = async () => { await view(true); on.pagehide(); await settle(); };
  const kept = () => JSON.parse(JSON.parse(up).code).save.day, newer = d => { up = JSON.stringify({ savedAt: 1, code: JSON.stringify({ v: 1, save: { day: d } }) }); };
  play(2); await wait(); play(3); await close(); assert.strictEqual(kept(), 3, "one phone: a close right after playing still sends");
  await view(false); play(4); await view(true); assert.strictEqual(puts, 2, "sent on a look from before the page was away");
  await view(false); await wait(); assert.strictEqual(kept(), 4, "one phone: what waited goes up on the way back, with no pause");
  play(5); deaf = true; await wait(); deaf = false; await close(); assert.strictEqual(puts, 3, "sent after a look that failed");
  await view(false); await wait(); assert.strictEqual(kept(), 5);
  let answer; held = new Promise(r => { answer = r; }); play(6); await wait(); await view(true); await view(false);   // the answer to this one comes after the page is back
  answer(); await settle(); held = null; newer(60); play(7); await close(); assert.strictEqual(kept(), 60, "an answer that came late counted as a fresh look");
  await view(false); await wait(); assert.strictEqual(c.clStatus(), "Paused", "the next look sees the other phone's game");
};
/* two phones sending in the same moment (1.9.1.5): each send says which copy it replaces, and the service refuses it when another got there.
   The service here follows Longlight's (Kelbo.Website .github/worker/saves.js); set globalThis.CLOUD_SERVICE to run these on the real one */
const cloudService = globalThis.CLOUD_SERVICE || (() => { const m = new Map(); let clock = 1000;
  return async (u, o) => { const had = m.get(u), say = (status, a) => ({ ok: status < 400, status, json: async () => a });
    if (o.method !== "PUT") return had ? say(200, had) : say(404, {});
    const b = JSON.parse(o.body);
    if (had && had.code === b.code) return say(200, { ok: true, receivedAt: had.receivedAt, unchanged: true });
    if (b.over !== undefined && b.over !== (had ? had.receivedAt : 0)) return say(409, { error: "another copy is there", receivedAt: had ? had.receivedAt : 0 });
    m.set(u, { savedAt: b.savedAt, receivedAt: ++clock, code: b.code }); return say(200, { ok: true, receivedAt: clock }); }; });
let asking = 0;   // requests the service is still working on
const settle = async () => { for (let i = 0; i < 40; i = asking ? 0 : i + 1) await new Promise(r => setImmediate(r)); };
function cloudWorld() {
  const real = cloudService(), w = { log: [], old: false }, KEY = "K7QF2MXP9WCDHT4R";
  const pack = d => "BRN1:" + Buffer.from(JSON.stringify(d)).toString("base64url"), open = t => JSON.parse(Buffer.from(t.slice(5), "base64url").toString());
  w.ask = async (u, o) => { asking++; const r = await real(u, o); let a = await r.json(); asking--; if (w.old) a = Object.assign({}, a, { receivedAt: undefined }); return { ok: r.ok, status: r.status, json: async () => a }; };
  w.day = async () => { const r = await real("https://saves.longlight.games/v1/burnrate/" + KEY, {}); return r.ok ? open((await r.json()).code).save.day : null; };
  /* st: the phone's storage (hand the same one over for a second tab, or the game opened again). p.net(send, method, body) can hold or lose a request */
  w.phone = (day, st) => { const on = {}, p = { day, toasts: [], net: null };
    if (!st) { st = fakeStorage(); st.setItem("brn-cloud", JSON.stringify({ code: KEY, on: true })); }
    const document = { addEventListener: (t, f) => { on[t] = f; }, querySelectorAll: () => [], hidden: false }; let timer = null;
    const c = loadCloud(st, { document, addEventListener: (t, f) => { on[t] = f; }, setTimeout: f => { timer = f; return 1; }, clearTimeout: () => { timer = null; },
      toast: t => p.toasts.push(t), confirm: () => true, buFiring: () => false, buRestoreOpen() {}, $: () => ({}), buRestore: t => { p.day = open(t).save.day; return true; },
      buMake: () => ({ v: 1, save: { day: p.day } }), buCode: pack, buRead: t => ({ kind: "full", data: open(t) }),
      fetch: async (u, o) => { const m = o.method || "GET", b = o.body && JSON.parse(o.body); w.log.push(b ? "PUT " + b.over : m); const send = () => w.ask(u, o); return p.net ? p.net(send, m, b) : send(); } });
    p.c = c; p.st = st; p.save = d => { p.day = d; c.clSoon(); };
    p.fire = async () => { const f = timer; timer = null; if (f) f(); await settle(); };   // the wait goes by
    p.play = async d => { p.save(d); await p.fire(); };
    p.view = async hidden => { document.hidden = hidden; on.visibilitychange(); await settle(); };
    p.close = async () => { await p.view(true); on.pagehide(); await settle(); };
    p.tap = async what => { on.click({ target: { closest: () => ({ dataset: typeof what === "string" ? {} : what, closest: () => ({}), hasAttribute: a => a === what }) } }); await settle(); };
    return p; };
  return w;
}
const gate = () => { let go; const p = new Promise(r => { go = r; }); p.go = go; return p; };
const quiet = p => { assert.deepStrictEqual(p.toasts, [], "it spoke of another phone"); assert(p.c.clStatus().startsWith("Backed up"), p.c.clStatus()); };
const sameMomentCheck = async () => {
  for (const first of [false, true]) {   // with a copy up there already, and with none
    const w = cloudWorld(), a = w.phone(1); if (!first) await a.play(2);
    const b = w.phone(1); if (!first) await b.c.clFind("K7QF2MXP9WCDHT4R", {});
    const held = gate(); b.net = async (send, m) => { if (m === "PUT") await held; return send(); };
    await b.play(5); await a.play(9); held.go(); await settle();   // both looked, then both sent
    assert.strictEqual(await w.day(), 9, "the second send replaced a copy it never saw"); quiet(a);
    assert.strictEqual(b.c.clStatus(), "Paused"); assert.strictEqual(b.toasts.length, 1); assert(b.c.clHtml().includes("day 9"));
    /* keep this one: replaces day 9 only. A day 12 that arrives meanwhile is shown instead */
    const again = gate(); b.net = async (send, m) => { if (m === "PUT") await again; return send(); };
    await b.tap("data-cl-keep"); await a.play(12); again.go(); await settle();
    assert.strictEqual(await w.day(), 12, "keep this one replaced a copy the player was never shown"); assert(b.c.clHtml().includes("day 12"));
    b.net = null; await b.tap("data-cl-keep"); await b.tap("data-cl-keep"); assert.strictEqual(await w.day(), 5); assert.strictEqual(b.c.clStatus().slice(0, 9), "Backed up");
    await a.play(13); assert.strictEqual(a.c.clStatus(), "Paused");
    await a.c.clFind("K7QF2MXP9WCDHT4R", {}); await a.play(6); assert.strictEqual(await w.day(), 6, "get that game, then play on");
  }
};
const ownCopyCheck = async () => {
  /* one phone, plain play: a look and a send each time, as before, and two sends as it closes twice */
  let w = cloudWorld(), a = w.phone(1); await a.play(1); await a.play(2); a.save(3); await a.close();
  assert.deepStrictEqual(w.log.map(x => x.split(" ")[0]), ["GET", "PUT", "GET", "PUT", "PUT"]); assert.strictEqual(w.log[1], "PUT 0"); assert(w.log.slice(3).every(x => /^PUT [1-9]\d*$/.test(x)), String(w.log)); assert.strictEqual(await w.day(), 3); quiet(a);
  /* stored, but the answer got lost */
  a = w.phone(3, a.st); a.net = async (send, m) => { const r = await send(); if (m === "PUT") throw new Error("lost"); return r; };
  await a.play(4); assert.strictEqual(a.c.clStatus(), "Not sent"); a.net = null; await a.play(5); assert.strictEqual(await w.day(), 5); quiet(a);
  /* the same, but it lands late, between the next send's look and its write; closed and opened again in between */
  let land; a.net = async (send, m) => { if (m === "PUT") { land = send; throw new Error("lost"); } return send(); }; await a.play(6);
  const re = w.phone(6, a.st); re.net = async (send, m) => { if (m === "PUT" && land) { await land(); land = null; } return send(); };
  await re.play(7); assert.deepStrictEqual(re.toasts, [], "its own late copy was taken for another phone's"); assert.strictEqual(await w.day(), 6); await re.fire(); assert.strictEqual(await w.day(), 7); quiet(re);
  /* a send as the page closes whose answer nobody reads, then a quick reopen */
  re.net = async (send, m) => { await send(); return new Promise(() => {}); }; re.save(8); await re.close(); assert.strictEqual(await w.day(), 8);
  const next = w.phone(8, re.st); await next.play(9); assert.strictEqual(await w.day(), 9); quiet(next);
  /* stored, but the answer is cut off after its first line: backed up, and no send goes on it without a look */
  next.net = async (send, m) => { const r = await send(); return m === "PUT" ? { ok: true, status: 200, json: async () => { throw new TypeError("terminated"); } } : r; };
  await next.play(10); quiet(next); next.net = null; const n = w.log.length; next.save(11); await next.close(); assert.strictEqual(w.log.length, n);
  await next.view(false); await next.fire(); assert.strictEqual(await w.day(), 11); quiet(next);
  /* a double tap on Back up now */
  next.day = 12; next.tap("data-cl-now"); await next.tap("data-cl-now"); await next.fire(); assert.strictEqual(await w.day(), 12); quiet(next);
  /* a second tab on this phone sends: then the first one sends, switches off and on, and closes */
  const tab = w.phone(12, next.st); await tab.play(13); await next.play(14); assert.strictEqual(await w.day(), 14); quiet(next);
  await tab.play(15); quiet(tab); await next.tap({ cl: "0" }); next.day = 16; await next.tap({ cl: "1" }); assert.strictEqual(await w.day(), 16); quiet(next);
  await tab.play(17); next.save(18); await next.close(); assert.strictEqual(await w.day(), 17, "a closing tab wrote over what the other one sent");
  const last = w.phone(19, next.st); await last.play(19); assert.strictEqual(await w.day(), 19); quiet(last);
};
const closingCheck = async () => {
  const w = cloudWorld(), a = w.phone(1); await a.play(1); const b = w.phone(1); await b.c.clFind("K7QF2MXP9WCDHT4R", {}); await a.play(2); a.toasts.length = 0;
  b.save(50); await b.close(); assert.strictEqual(await w.day(), 2, "a closing page wrote over a copy it never saw"); assert.deepStrictEqual(b.toasts, []);
  await b.view(false); await b.fire(); assert.strictEqual(b.c.clStatus(), "Paused", "back again: the usual message"); assert(b.c.clHtml().includes("day 2"));
  const later = w.phone(51, b.st); await later.play(51); assert.strictEqual(later.c.clStatus(), "Paused"); assert.strictEqual(await w.day(), 2);
  /* the refusal comes in after the page is back: it tries again by itself */
  const c = w.phone(1); await c.c.clFind("K7QF2MXP9WCDHT4R", {}); await a.play(3); const held = gate(); c.net = async (send, m) => { const r = await send(); await held; return r; };
  c.save(60); await c.view(true); await c.view(false); held.go(); await settle(); c.net = null; await c.fire(); assert.strictEqual(c.c.clStatus(), "Paused"); assert.strictEqual(await w.day(), 3);
};
const oldAnswerCheck = async () => {
  const w = cloudWorld(), a = w.phone(1); await a.play(1); w.old = true; w.log.length = 0;
  await a.play(2); a.save(3); await a.close(); assert.deepStrictEqual(w.log, ["GET", "PUT undefined", "PUT undefined"]); assert.strictEqual(await w.day(), 3); quiet(a);
  /* off: nothing is sent. Offline: it says so, waits, and carries on */
  await a.view(false); w.old = false; w.log.length = 0; await a.tap({ cl: "0" }); await a.play(4); await a.close(); assert.deepStrictEqual(w.log, []);
  await a.view(false); a.net = async () => { throw new Error("offline"); }; a.day = 5; await a.tap({ cl: "1" }); assert.strictEqual(a.c.clStatus(), "Not sent"); await a.close(); await a.view(false);
  a.net = null; await a.fire(); assert.strictEqual(await w.day(), 5); quiet(a);
  assert(!JSON.stringify([...w.log]).includes("K7QF") && Object.keys(JSON.parse(a.st.getItem("brn-cloud"))).every(k => ["code", "on", "last", "fp", "tryFp"].includes(k)));
};

check("a backup code never carries this phone's cloud code", () => {
  const ctx = load(); ctx.live = game(); ctx.S = ctx.live;
  ctx.localStorage.setItem("brn-cloud", JSON.stringify({ code: "K7QF2MXP9WCDHT4R", on: true, last: 1, fp: "" }));
  const code = ctx.buCode(), back = ctx.buRead(code);
  assert(!JSON.stringify(back).includes("K7QF2MXP9WCDHT4R"));
  assert(!code.includes("K7QF2MXP9WCDHT4R"));
});

/* ---- anonymous play counts (src/app/analytics.js, 1.7.6.0): what a note may carry, when it is on, and its key ---- */
function loadAn(host, st) {
  const sent = [], ctx = {
    localStorage: st || fakeStorage(), location: { hostname: host, host, pathname: "/", origin: "https://" + host },
    navigator: { userAgent: "Mozilla/5.0 (iPhone)", language: "en-CA", sendBeacon: () => true },
    document: { addEventListener() {}, referrer: "", visibilityState: "visible" }, addEventListener() {},
    screen: { width: 390, height: 844 }, innerWidth: 390, innerHeight: 844, VERSION: "test", S: null, GAME: { mode: null },
    SCREENS: [], $: () => null, performance: { now: () => 1234 }, Intl, URL, Blob: function () {}, JSON, Math, Date, Object,
    setTimeout: () => 1, clearTimeout() {}, fetch: (u, o) => { sent.push(o.body); return Promise.resolve(); }
  };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "src", "app", "analytics.js"), "utf8") +
    "\nthis.api={anClean,anOn,anSet,anPref,anTrack,anSend,q:AN_Q,itch:AN_ITCH};", ctx, { filename: "analytics.js" });
  ctx.api.sent = sent; ctx.api.st = ctx.localStorage;
  return ctx.api;
}
check("play counts: only plain numbers, true or false and short plain words get through", () => {
  const a = loadAn("burnrate.longlight.games");
  const out = JSON.parse(JSON.stringify(a.anClean({ how: "new", first: true, load_s: 1.2, bad_num: Infinity, nan: NaN, Name: "x",
    "with-dash": 1, name: "<b>Saltpan</b>", code: "BRN1:" + "x".repeat(60), obj: { a: 1 }, list: [1], empty: "", ok_word: "cato" })));
  assert.deepStrictEqual(out, { how: "new", first: true, load_s: 1.2, ok_word: "cato" });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(a.anClean(null))), {});
  a.anTrack("Bad Name", {}); a.anTrack("game_started", { how: "new", first: true });
  assert.strictEqual(a.q.length, 2, "the page view and game_started, never a badly named note");
  const p = a.q[1].properties;
  assert.strictEqual(p.distinct_id, "$posthog_cookieless"); assert.strictEqual(p.$process_person_profile, false);
  assert.strictEqual(p.site, "burnrate.longlight.games"); assert.strictEqual(typeof p.played_s, "number");
});
check("play counts: on only at burnrate.longlight.games, off on itch, a preview, a local copy, or when switched off", () => {
  assert.strictEqual(loadAn("burnrate.longlight.games").anOn(), true);
  for (const h of ["localhost", "jxstrr0.github.io", "html-classic.itch.zone", "v6p9d9t4.ssl.hwcdn.net", "burnrate.longlight.games.evil.io"]) {
    const a = loadAn(h); assert.strictEqual(a.anOn(), false, h); assert.strictEqual(a.q.length, 0, h);
  }
  assert.strictEqual(loadAn("html-classic.itch.zone").itch, true);
  const a = loadAn("burnrate.longlight.games");
  a.anSet(false);
  assert.strictEqual(a.st.getItem("brn-analytics"), "off"); assert.strictEqual(a.anOn(), false); assert.strictEqual(a.q.length, 0, "switching off clears the queue");
  a.anTrack("motor_fired", { passed: true }); assert.strictEqual(a.q.length, 0);
  a.anSet(true);
  assert.strictEqual(a.st.getItem("brn-analytics"), null, "nothing is stored while it is on"); assert.strictEqual(a.anOn(), true);
  const st = fakeStorage(); st.setItem("brn-analytics", "off"); assert.strictEqual(loadAn("burnrate.longlight.games", st).anOn(), false);
});
check("play counts: a batch is one plain POST with the public token, and a backup code never carries the switch", () => {
  const a = loadAn("burnrate.longlight.games"); a.anTrack("game_ready", { load_s: 1.2 }); a.anSend(false);
  assert.strictEqual(a.sent.length, 1); const b = JSON.parse(a.sent[0]);
  assert.deepStrictEqual(Object.keys(b).sort(), ["api_key", "batch", "sent_at"]); assert.strictEqual(b.batch.length, 2);
  const ctx = load(); ctx.live = game(); ctx.S = ctx.live; ctx.localStorage.setItem("brn-analytics", "off");
  const back = ctx.buRead(ctx.buCode());
  assert(!JSON.stringify(back).includes("brn-analytics")); assert(!JSON.stringify(back).includes('"off"'));
});

check("two phones on one cloud code: the one that is behind never writes over the newer copy; it stops and asks (1.9.1.3)", cloudCheck);
check("a look at the cloud that is cut off half way never lets a send write over the copy there; it tries again later (1.9.1.3)", cutOffCheck);
check("a copy never goes up while Restore from cloud is looking, so the old game can't land on the restored one (1.9.1.3)", restoreRaceCheck);
check("a closing send goes on a fresh look only: not after the page was away, or after a look failed (1.9.1.4)", awayCheck);
check("two phones sending in the same moment: the second is refused and asks; Keep this one replaces only the game shown (1.9.1.5)", sameMomentCheck);
check("a lost answer, a late or closing send, a double tap and a second tab never look like another phone (1.9.1.5)", ownCopyCheck);
check("a closing page never writes over a copy it hasn't seen, and asks once the game is back (1.9.1.5)", closingCheck);
check("answers without receivedAt send the old way; backup off sends nothing; offline carries on later (1.9.1.5)", oldAnswerCheck);

(async () => {
let bad = 0;
for (const [name, fn] of checks) {
  try { await fn(); console.log("ok   " + name); }
  catch (e) { bad++; console.log("FAIL " + name + "\n     " + String(e && e.message || e).split("\n").join("\n     ")); }
}
console.log(bad ? `\n${bad} of ${checks.length} checks failed` : `\nall ${checks.length} save code checks passed`);
process.exit(bad ? 1 : 0);
})();
