#!/usr/bin/env node
/* Burn Rate: take the start screen's pictures and the link preview out of the game itself.
 *   node tools/make-pictures.js     (needs Playwright, like make-icons.js; run after node build.js)
 * Writes assets/title.webp (phones), assets/title-wide.webp (wide screens) and og.jpg (1200 x 630, the link preview).
 * Each is one frame of the 3D stand on Full: a steel motor firing on Stand 2 at night, camera low. Output is committed. */
"use strict";
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.join(__dirname, "..");
/* w, h: CSS size of the canvas (drawn at 2x); cut: the part of its height kept from the top; az, el, zoom: the orbit */
const SHOTS = [
  { out: "assets/title.webp", w: 430, h: 760, cut: 0.72, az: 0.3, el: -0.13, zoom: 1.75 },
  { out: "assets/title-wide.webp", w: 1000, h: 680, cut: 0.92, az: 0.3, el: -0.13, zoom: 1.3 },
  { out: "og.jpg", w: 600, h: 400, cut: 0.7875, az: 0.36, el: -0.12, zoom: 0.95, name: true }];
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split("?")[0])).replace(/\/$/, "/index.html"));
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage();
  await p.addInitScript(() => localStorage.setItem("brn-settings", '{"gfx":"2d"}'));   // or the game sets up its own 3D stand over this one
  await p.route(/^https:/, r => r.abort());   // no visit counter
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => typeof BURN_VIS !== "undefined" && document.fonts.status === "loaded");
  await p.evaluate(async () => {
    document.body.insertAdjacentHTML("beforeend", '<canvas id="pic" style="position:fixed;left:0;top:0"></canvas>');
    const buf = async u => (await fetch(u)).arrayBuffer();
    await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "lib/three.min.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
    const [range, kit, site] = await Promise.all(["models/range.glb", "models/kit.glb", "models/site.glb"].map(buf)), s3 = BURN_VIS.s3;
    if (!s3.init(document.getElementById("pic"), range, "full", kit)) throw new Error("no 3D");
    s3.S.dpr = 2; s3.S.auto = false; s3.addPlace("site", site);
  });
  await p.waitForTimeout(3000);   // the textures
  for (const v of SHOTS) {
    const url = await p.evaluate(async v => {
      const s3 = BURN_VIS.s3, S = s3.S, len = 0.8, f = 0.9; S.cv.style.width = v.w + "px"; S.hFn = () => v.h;
      s3.setup({ mode: "stand", place: "s2", pAmb: 101325, day: { tod: "night", wx: "clear" }, len, dia: 0.12, caseLen: len * 0.86, re: 0.03, rt: 0.012, half: 15 * Math.PI / 180,
        caseMat: "steel", prE: 0.045, tEnd: 4, fAt: () => f });
      S.shot = 0; S.orbit = { az: v.az, el: v.el, zoom: v.zoom }; S.introOff = true;
      const d = { t: 0.45, f, p: 6e6, fail: null, still: false }; s3.draw(d); s3.draw(d);
      const o = document.createElement("canvas"); o.width = S.cv.width; o.height = Math.round(S.cv.height * v.cut); const c = o.getContext("2d"); c.drawImage(S.cv, 0, 0);
      if (v.name) {
        await document.fonts.load('900 200px "Sofia Cond"'); c.fillStyle = "#F4F1E4"; c.textBaseline = "alphabetic";
        c.font = '900 212px "Sofia Cond"'; c.fillText("BURN", 56, 210); c.fillText("RATE", 56, 384);
      }
      return o.toDataURL(v.out.endsWith("jpg") ? "image/jpeg" : "image/webp", 0.84);
    }, v);
    const buf = Buffer.from(url.split(",")[1], "base64"); fs.writeFileSync(path.join(ROOT, v.out), buf); console.log(`wrote ${v.out} (${Math.round(buf.length / 1024)} KB)`);
  }
  await b.close(); srv.close();
})();
