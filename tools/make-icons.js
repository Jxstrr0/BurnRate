#!/usr/bin/env node
// Adapted from Escapement tools/make-icons.js (12 November 2026).
/* Burn Rate: render the PWA icons into icons/ (icon.svg, 192, 512, 512 maskable, 180 apple-touch).
 * Needs Playwright (it is preinstalled in Claude's cloud sessions; elsewhere: npm i -g playwright, then
 * NODE_PATH=$(npm root -g) node tools/make-icons.js). Output is committed; re-run only to change the mark.
 * The mark: a rocket nozzle and its shock diamonds on the red firing key. */
"use strict";
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const OUT = path.join(__dirname, "..", "icons");
const RED = "#C62A1B", EDGE = "#7A160C", LIT = "#EE7462", IVORY = "#F4F1E4", AMBER = "#FFC25C";
function mark() {
  /* the bell, then three shock diamonds getting smaller */
  return `<path d="M39 14 H61 V25 Q61 29 58 32 Q70 40 73 52 H27 Q30 40 42 32 Q39 29 39 25 Z" fill="${IVORY}"/>
<path d="M50 55 L61 64 L50 73 L39 64 Z" fill="${AMBER}"/><path d="M50 74 L57.5 80 L50 86 L42.5 80 Z" fill="${AMBER}"/><path d="M50 87 L54.5 90.5 L50 94 L45.5 90.5 Z" fill="${AMBER}"/>`;
}
/* the red key fills the tile: a lit top edge and a dark foot */
function svg(s) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><rect width="100" height="100" fill="${EDGE}"/><rect width="100" height="94" fill="${LIT}"/><rect y="2" width="100" height="92" fill="${RED}"/>
<g transform="translate(50 49) scale(${s}) translate(-50 -54)">${mark()}</g></svg>`;
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "icon.svg"), svg(0.92).replace(' width="100%" height="100%"', "") + "\n");
  const b = await chromium.launch(), jobs = [["icon-192.png", 192, 0.92], ["icon-512.png", 512, 0.92], ["icon-512-maskable.png", 512, 0.66], ["apple-touch-icon.png", 180, 0.86]];
  for (const [f, n, s] of jobs) {
    const p = await b.newPage({ viewport: { width: n, height: n }, deviceScaleFactor: 1 });
    await p.setContent(`<body style="margin:0;background:${RED}">${svg(s)}</body>`);
    await p.screenshot({ path: path.join(OUT, f), clip: { x: 0, y: 0, width: n, height: n } }); await p.close(); console.log("wrote icons/" + f);
  }
  await b.close();
})();
