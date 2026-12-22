# Notes for Claude

Burn Rate is a solid rocket motor design game by Longlight Interactive. You run a two-person rocket startup renting a
stand at **Aqsor Range**, the old state programme's Site 41, a decommissioned Cold War test range on a steppe salt flat
in the 2030s. Clients bring a spec; you design a motor (grain, nozzle, case, igniter), the predictor draws the curve you
expect, then you fire it for real and the real motor never quite matches. Sometimes it nails the spec; sometimes the
pressure climbs past the case rating and **Ruslan Abenov**, the Range Safety Officer, signs the incident report. Phone
first, portrait, free, one self-contained page (`index.html`, built from `src/`), live at https://burnrate.longlight.games/.

**The build plan is `docs/BURN-RATE-PLAN.md`.** Read it before starting any stage. Its section 0 holds Kelbo's decisions
and wins over everything older in it. Work one stage at a time (section 12), tick it off in `docs/PROGRESS.md`.

## Hard content rule

**Propellants are stat blocks, never recipes.** Every propellant is a fictional named grade with performance numbers
(burn rate coefficient, exponent, density, c*, gamma, temperature sensitivity...). No real formulations, ingredients,
ratios, mixing, casting or curing steps, anywhere: not in data, flavour text, tooltips, the glossary, comments or commit
messages. The game teaches motor *design* (geometry, pressure, nozzles, cases). Tier 4 is booster reliability, never
weapons.

## Stack

- Plain HTML, CSS and classic (non-module) JavaScript in a few big `<script>` blocks, the same family as Prairie Engine
  Works, Escapement and Scrapline. No package.json, no npm, no bundler. Node 16+ for the scripts (22 used).
- Everything is self-hosted: fonts in `fonts/` (OFL), the studio logo in `assets/studio/`, and from stage 7 three.js
  vendored in `lib/`. **No CDN, no backend, no accounts, no ads, no API keys.** The one outside request is Cloudflare
  Web Analytics (`static.cloudflareinsights.com/beacon.min.js` in `src/html/tail.html`, cookieless visit counts, the same
  beacon as every Longlight game; Kelbo, 1.6.1.1). The other is anonymous play counts to PostHog (1.7.6.0, below). No
  other analytics.
- PWA: `manifest.webmanifest`, `icons/`, and the generated `sw.js`. Installed copies work offline.
- Assets: CC0 and CC-BY only (never NC or ND), each with a line in `CREDITS.md`. Generated art (Higgsfield) is credited
  as AI-generated; **never spend Higgsfield or ElevenLabs credits without Kelbo's yes** (quote the cost first).
- Blender: scripted only (`tools/blender-*.py`, run headless with `bpy`; `pip install bpy` works in a session), output
  committed: `blender-range.py` → `models/range.glb` (Stand 2, the blockhouse, the launch rail), `blender-hush.py` →
  `models/hush.glb` (the hush house: build bay and Stand 3's test cell), `blender-stands.py` → `models/stand1.glb` and
  `models/chamber.glb`, `blender-site.py` → `models/site.glb` (the rest of Site 41), `blender-kit.py` → `models/kit.glb`
  (the motor and rocket parts), `blender-textures.py` → `textures/`. They share `tools/blender_lib.py` (texture keys,
  world-scale UVs, baked AO) and `tools/blender_parts.py` (stand hardware, stencils). Each stand's place, its node names
  and shots, is `PLACES` in `src/vis/places3d.js`.

## Commands (repo root)

```
node build.js              # rebuild index.html and sw.js from src/
node build.js --check      # exit 1 if either is stale, a script block does not compile, or a function is declared twice
node tools/sim-test.js     # sim invariants + banned-call scan (--brief prints the reference motors)
node tools/balance-bot.js  # every contract delivered from its start design (about 2 min; an id filter runs fewer)
node tools/make-icons.js   # re-render icons/ (Playwright; output committed)
node tools/make-pictures.js # the start screen pictures and og.jpg, out of the game (Playwright; output committed)
```

CI (`.github/workflows/ci.yml`) runs the first four on every PR (plus `node check-savecode.js` from stage 4). To play a
local copy: `python3 -m http.server` in the repo root. The service worker only registers on a real host (or `?sw=1`).

## Source and build

- **Edit `src/`, never `index.html` or `sw.js`.** `node build.js` concatenates the files in `src/manifest.txt`, byte
  for byte, then writes `sw.js`. Commit `src/`, `index.html` and `sw.js` together.
- `src/README.md` is the file map. `src/` files are slices of one page: a file may open or close a `<script>`.
- A new `src/` file must go into `src/manifest.txt` at the right place, or the build refuses to run.
- Blocks: `BURN_SIM` (sim + data, pure) · `BURN_VIS` (charts, cross-section, the 3D stand) · `BURN_SOUND`
  (procedural audio and vibration) · the app glue (`src/app/`).

## Code conventions

- **The sim is pure** (`src/sim/`, `src/data/`): no DOM, no three.js, no `Math.random`, `Date.now`, `performance.now`,
  `setTimeout` or `localStorage`. `tools/sim-test.js` scans for them. Randomness comes from `rngStreams(seed).get(name)`
  (sfc32 + cyrb128, adapted from The Whip), one named stream per system so adding a feature doesn't reshuffle old firings.
- **Units:** SI inside the sim (m, kg, s, Pa, N). The UI converts for display (mm, MPa, kN, N·s).
- **Tuning numbers live in `src/data/` tables**, never inline. Physics is textbook quasi-steady internal ballistics
  (plan section 6); physics bugs are the worst kind here because the game teaches, so every change to the model comes
  with an invariant test in `tools/sim-tests/`.
- Each sim file ends by adding its exports to `SIM` (`Object.assign(SIM,{...})`).
- Comments in plain English at the top of each file say what it holds.
- Copied code carries `// Adapted from <Repo> <path> (<date>)` at the top. Never import or hotlink across repos.

## Storage (plan section 11.3)

- localStorage keys all start `brn-`: `brn-settings` (this phone), and from stage 4 `brn-save`, `brn-slot1..3`, and from
  1.7 `brn-library` (saved motors and personal bests, every career on this phone; backed up, merged on a restore), and
  from 1.7.1 `brn-passport` (the Longlight Passport stamp, `src/app/passport.js`; rebuilt on every save, never backed up;
  `passport-stamp.html` at the root is the studio kit's bridge page: change nothing in it but its key), and from
  1.7.3 `brn-cloud` (this phone's cloud backup switch and cloud code, `src/app/cloud.js`; never backed up, never sent), and
  from 1.7.6 `brn-analytics` (the Play counts switch, `src/app/analytics.js`: "off" only, removed when switched back on;
  never backed up, in `check-savecode.js`'s `PHONE_ONLY`).
  **Stop and ask before adding a key.** All access in try/catch.
- Caches all start `brn-`; the service worker only ever deletes `brn-` caches. Never `localStorage.clear()`, never touch
  another prefix.
- Save code (stage 4): `BRN1:` + LZW-compressed JSON + checksum, the Scrapline/PEW shape. Players' codes are their
  personal data: decode locally only, never send or commit them.

## Look ("Blockhouse console"; Kelbo picked it of three, 22 December 2026, 1.8.0.0)

The old range's control desk. Pale green enamel (`--ground` `#A9CDBE`, `--panel`), ivory keys and dials (`--card`
`#F4F1E4`), near-black engraved lettering (`--ink`), square 5 px corners (`--r`). Keys have a side and go down when pressed
(`.btn`). Red (`--accent` `#C62A1B`) is for the one main key on a screen (`.btn.pri`), what is picked, and faults; a list of
jobs or purchases uses ivory keys. Predicted traces blue `--pred`, measured red `--meas`. Night shift (dark theme) is the
same desk after dark. Every colour is a token at the top of `src/css/style.css`; text at least 4.5:1. Clay and purple are
studio pieces only. Fonts: Sofia Sans Condensed (`--sign` names, `--mono` labels and numbers; it is narrow, so 14 px or
more) and Golos Text (`--ui`, everything read; it has Cyrillic). Player text is plain and short, without em-dashes.
Respect `prefers-reduced-motion`.

The start screen and the link preview are frames of the real 3D stand: `node tools/make-pictures.js` writes
`assets/title.webp`, `assets/title-wide.webp` and `og.jpg` (raise its `?v=` in `head.html` when it changes). The app icon,
a nozzle on the red key, is `tools/make-icons.js`.

## Deploy

GitHub Pages serves the repo root from `main` (`.nojekyll`, `CNAME` = `burnrate.longlight.games`). Merging into `main`
is the deploy. `.github/workflows/publish-release.yml` publishes a GitHub Release for each new `VERSION` (the studio site
reads it).

## Versions

- `const VERSION="x.y.z.w";` in `src/app/state.js`, shown on the title screen; the build folds it into the cache name.
- Each plan stage bumps the **second** number (stage 1 = 0.2.0.0 ... stage 9 = 1.0.0.0); a PR inside a stage bumps the
  third; a fix bumps the fourth. The merge commit into `main` is titled `x.y.z.w: summary`.

## How Kelbo works

- Beginner-plus coder who tests on his phone on the live site. End every task with a plain-language summary and how to
  test it on a phone.
- One `claude/...` branch and PR per stage (or a few per stage), into `main`. Once CI is green, merge it yourself
  (squash is fine; standing permission, 12 November 2026). Never push straight to `main`.
- Commit subject: `Area: what changed`, the why in the body. Commits are authored as `Jxstrr0`
  (`322161611+Jxstrr0@users.noreply.github.com`) with the Claude co-author trailer.
- **Real design decisions get asked, not guessed:** ask as question popups in the chat with a recommended default, then
  record the answer in the plan's section 0.
- The name Kelbo only, never a real name. Studio: always "Longlight Interactive". Credit line:
  `© 2026 Kelbo / Longlight Interactive`.

## Longlight brand (studio pieces only)

The studio logo applies only to studio pieces: the loading splash, the credit line, the about block, links to
https://longlight.games/. Use the official files in `assets/studio/` (copied from `Jxstrr0/Kelbo.Website`
`assets/press/`); never redraw or recolour them. Game screens keep Burn Rate's own look.

## Studio catalogue

`docs/LONGLIGHT-STUDIO.md` covers every Longlight game: looks, names already taken, storage prefixes, a reuse map. Read
it before naming anything or building a system another game may have. This file wins where they disagree. Don't edit
the copy here; the master is `.github/LONGLIGHT-STUDIO.md` in `Jxstrr0/Kelbo.Website`.

## Start screen

One layout in every Longlight game, each keeping its own look (1.7.5.0, Kelbo, 8 December 2026): one big button (Continue,
or Start on a first visit), this game's own extras in a two-column grid (New career, Daily Spec, Sandbox, Free
design), then the row every game shares, **Saves** (a dot for how safe the save is, the Settings Saves card's count),
**Settings** and **Help** (`helpSheet`, `src/app/menu.js`), in that order, and the studio foot. `renderTitle` in
`src/app/career.js`. Keep new title buttons in the extras grid, never in the shared row.

## First firing and feel (1.9.0.0, Kelbo, 22 December 2026)

A phone's first career opens on the coached first firing (`src/app/first.js`): the real first job, no slot sheet, one
control on the bench, the startup named after the first pass. Once a phone (`SETTINGS.seen.first` in `brn-settings`). The
jolt, burst gauge, heartbeat, ticks and stamp on the firing screen are `src/app/feel.js`, every number in `FEEL`: looks,
sound and touch only, never the sim, and still with reduced motion. Their styles and the sideways phone layout are
`src/css/feel.css`. A new sound goes in `src/sound/synth.js`, made in code.

## Sliders

`src/app/slider.js` (1.9.0.2) holds every slider's `input` and `change` back until it knows what a finger is doing: up or
down scrolls the page and changes nothing, sideways or a tap sets it. A new `input type="range"` is covered by itself.

## Anonymous play counts

1.7.6.0 (Kelbo, 11 December 2026: see how people really play, the same way as Prairie Engine Works). `src/app/analytics.js`
sends short notes to PostHog in its cookieless mode (nothing stored on the phone, no id, IP thrown away; no SDK, the file
builds each POST itself to `us.i.posthog.com/i/v0/e/`): `$pageview`, `game_ready {load_s}` (`anReady`, from `start` in
`src/app/boot.js`), `game_started {how, first}` (`anScreen`, from `showScreen` in `src/app/designer.js`, the first time a
visit leaves the title; how is new, continue, daily, sandbox or free), `motor_fired {mode, passed, failure, lot}`
(`anFired`, from `openReport` in `src/app/report.js`, never a logbook replay), `support_tapped {from}` and `$pageleave`,
each with the version, the open screen and seconds played. `anClean` lets through numbers, true or false and short plain
words only: never send a save, a code, a startup or motor name or anything typed, and never add an id. Sent only from
burnrate.longlight.games; off on itch (`AN_ITCH`), off on any other host, and off when Settings › Help and about › Play
counts is Off (`brn-analytics`). No screen recordings, no autocapture. A new note or a new fact on one needs the studio's
privacy page (`privacy.html` in `Jxstrr0/Kelbo.Website`) kept true. The numbers live in PostHog, never in this repo.

## Current status

See `docs/PROGRESS.md`.

## Reuse first, keep it lean

A preference, not a hard rule (Kelbo, 20 December 2026: fewer tokens spent and less code to look after).

- Before writing something new, look for what the repo already has: an existing helper, table or module, the language's standard library, or a built-in browser or platform feature.
- Add no new dependency, package, CDN script or outside service without a reason written in the PR.
- Make the smallest change that does the job. Don't refactor or tidy beyond the task.
- For bigger changes (a new feature, or edits across several files, not a one-liner), run `/simplify` on the diff before opening the PR.
