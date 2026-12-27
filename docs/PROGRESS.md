# Burn Rate: progress

The plan is `docs/BURN-RATE-PLAN.md` (stages in section 12). Newest first.

| Stage | Version | State |
| --- | --- | --- |
| 0. Scaffold | 0.1.0.0 | Done |
| 1. Ballistics core | 0.2.0.0 | Done |
| 2. Designer | 0.3.0.0 | Done |
| 3. Static fire and incident report (first playable) | 0.4.0.0 | Done |
| 4. Career and saves | 0.5.0.0 | Done |
| 5. Advanced grains and effects | 0.6.0.0 | Done |
| 6. Flight tests | 0.7.0.0 | Done |
| 7. The test stand in 3D | 0.8.0.0 | Done |
| 8. Polish and modes | 0.9.0.0 | Done |
| 9. Release and studio listing | 1.0.0.0 | Done |
| After 1.0: night shift, voice, tier 3+ clients | 1.3.0.0 | Done |
| After 1.0: why it differed, scatter, tap the curve | 1.4.0.0 | Done |
| After 1.0: the high-quality Blender pass (range, motor, rocket) | 1.5.0.0 | Done |
| After 1.0: the hush house and the larger visual pass | 1.6.0.0 | Done |
| After 1.0: the Job button on the bench | 1.6.1.0 | Done |
| After 1.0: visit counts | 1.6.1.1 | Done |
| After 1.0: hints, motor library, personal bests, balance pass | 1.7.0.0 | Done |
| After 1.0: the Longlight Passport stamp | 1.7.1.0 | Done |
| After 1.0: security fixes (motor names, logbook lots, stands) | 1.7.1.1 | Done |
| After 1.0: a Support Longlight link on the report | 1.7.2.0 | Done |
| After 1.0: a tidier Saves sheet and cloud backup | 1.7.3.0 | Done |
| After 1.0: one settings layout in every Longlight game | 1.7.4.0 | Done |
| After 1.0: anonymous play counts | 1.7.6.0 | Done |
| After 1.0: shared visit counter moves to Hull Down's | 1.7.6.1 | Done |
| After 1.0: the Blockhouse console look: start screen, colours, fonts, icon, link picture | 1.8.0.0 | Done |
| After 1.0: a round of bug fixes (saves, money, the coached start, small phones) | 1.9.1.3 | Done |
| After 1.0: cloud backup no longer trusts an old look as the page closes | 1.9.1.4 | Done |
| After 1.0: two phones backing up in the same moment | 1.9.1.5 | Done |
| After 1.0: the backup reminder waits and covers no button | 1.9.1.2 | Done |
| After 1.0: the work orders name the next lease | 1.9.1.1 | Done |
| After 1.0: the old curve and the target on the bench | 1.9.1.0 | Done |
| After 1.0: chart times that add up, labels that don't overlap | 1.9.0.4 | Done |
| After 1.0: the grades in plain words, no blank page under the bench | 1.9.0.3 | Done |
| After 1.0: scrolling over a slider leaves the motor alone | 1.9.0.2 | Done |
| After 1.0: small-phone tidy-up (tile numbers, tabs, chart lettering) | 1.9.0.1 | Done |
| After 1.0: made in Canada | 1.7.6.2 | Done |
| After 1.0: no blue in the night burst's smoke | 1.7.6.3 | Done |
| After 1.0: how it plays (first firing, big moments, phone controls) | 1.9.0.0 | Done |

## 1.9.1.5: Two phones backing up in the same moment

Kelbo, 26 December 2026: use the cloud service's new check in every game. Two phones that looked seconds apart could still
replace each other's copy. Now each send names the copy it means to replace (`over`, the service's `receivedAt` from the
last look), and the service refuses it if another got there first. The game then looks again and shows the same message and
choices as before; **Keep this one** replaces only the game the player was shown. This phone's own copies (a lost answer, a
send as the page closed, a second tab) are remembered in `brn-cloud` (`tryFp`), so they never read as another phone
(`src/app/cloud.js`). To run the new checks in `check-savecode.js` on the real service, set `globalThis.CLOUD_SERVICE`.

## 1.9.1.4: A closing cloud send goes on a fresh look only

A send as the page closes can't look first, so it trusts the last look for five minutes. A phone put away and picked up
again in that time could write its older career over one another phone had sent since. Now a look stops counting when one
fails, and when the page has been put away and comes back; a send that was waiting is timed again on the way back
(`src/app/cloud.js`). The cost: a change made within 15 s of coming back, with the page closed before then, goes up with
a later send.

## 1.9.1.3: A round of bug fixes

- **Work orders:** a lease can no longer leave you with work you can't pay for and no way on. A job you can afford stays
  on the board, or **Wait for orders** shows (`payable`, `boardShort`, `src/sim/career.js`). A job taken again rolls new
  dice, and a dropped job keeps its deadline.
- **Saves:** an old tab asks before it writes over a newer save, and a save that can't be read is left alone until you
  choose (`savHeld`, `src/app/save.js`). Cloud backup looks before it sends, and pauses when another phone sent a different
  game (`clLook`, `src/app/cloud.js`). Words after a pasted backup code do no harm. A save slot leaves today's Daily alone.
- **First firing:** every way out of the first report leads to the coached bench (`toBench`, `src/app/designer.js`), its
  flags point at the throat, and the startup's name is asked even if you closed the game (`career.unnamed`).
- **Small phones:** the bench keeps room for its controls (`pinTop`). Back does one thing a press, a held + stops where you
  let go, and a double tap at the foot presses one button (`footTap`).
- **Reports:** a near miss prints as a miss (`fmtSpec`), a hang fire gives the strength the igniter delivered, and hints
  only name parts your tier has. The countdown no longer gives a burst away. A Daily streak goes past 60 days.
- **3D:** the stand is kept for offline play on a slow first visit, comes back if the phone drops its graphics, and Auto
  can step down to Lite again.

Balance, contracts and daily seeds are unchanged.

## 1.9.1.2: The backup reminder waits

"No backup yet" came up on range day 4 and could sit on **To the stand** for 20 seconds. It now waits for four jobs
delivered, or day 15, and is a row above the work orders instead of a floating bar. It covers nothing and stays until
**Saves**, **Later** or a backup (`buRemind`, `src/app/savecode.js`). Saves and backups themselves are unchanged.

## 1.9.1.1: What the reputation is for

The first real goal, the Stand 2 lease, was only named inside Facilities. The work orders now say what the next tier's
lease needs, under the money and reputation it needs them from (`nextLease`, `src/app/career.js`).

## 1.9.1.0: See what a control does

The playtest's main question was whether a new player can explain the curve after ten minutes. They couldn't, for two
reasons. The chart rescales as you drag, so the curve looked the same while the pressure went from 2 to 10 MPa. And the
bottom bar said a number was wrong but not what the job asks for, so you dragged until the cross became a tick.

- The curves from before a change stay on the chart, dashed, on the same scales, until you touch another control
  (`DZ.was`, `was` in `src/vis/chart.js`). A whole drag, or several taps on one button, counts as one change. Undo,
  Reset and a new job clear them.
- A spec that misses shows its target beside it in the bottom bar: "avg 139 → 180–280" (`bandShort`, `src/app/game.js`).

## 1.9.0.4: Chart times that add up

On a burn of about ten seconds the time axis read 3, 5, 8, 10, because steps of 2.5 seconds were rounded to whole ones.
They read 2.5, 5.0, 7.5, 10.0 now, on all three charts (`fmtTime`, `src/vis/canvas.js`). The "void" and "burn-through"
labels on a firing no longer print over each other (`src/vis/strip.js`).

## 1.9.0.3: The grades say what they do

From the playtest of 25 December 2026. Every option on the bench had a plain sentence but the propellant grades, which
showed four numbers. They now open with the note each grade already had (`note`, `src/data/propellants.js`). The bench
also scrolled half a screen past its last control, so a flick to the bottom left an empty page. It stops there now.

## 1.9.0.2: Scrolling over a slider leaves the motor alone

From the playtest of 22 December 2026. A phone browser moves a slider the moment a finger lands on it, so scrolling the
bench from any slider also changed the motor. Now up or down scrolls and changes nothing, sideways moves the slider,
and a tap sets it when the finger lifts (`src/app/slider.js`, one listener for every slider in the game). The mouse and
the keyboard are as they were, and a mouse wheel never moved a slider. Tested in Chromium with real touch input; Safari
on an iPhone handles sliders its own way and needs a check on a phone.

## 1.9.0.0 — How it plays

Fire a motor in your first ten seconds, and feel it when one lets go.

Kelbo, 22 December 2026: the same full pass the other games got; this half is how it plays. No sim, balance, price or
save change, and no new storage key.

- **First firing** (`src/app/first.js`): a new phone's first career opens at the stand with the club's old motor bolted
  down and one button, Fire. It bursts, the report says why, the bench shows only the throat, the second motor passes and
  pays, then the startup gets its name. It is the real first job, with the real dice and money. Once a phone
  (`SETTINGS.seen.first`), with Skip throughout. The old seven coach cards are down to two.
- **Big moments** (`src/app/feel.js`, numbers in `FEEL`): the view jolts at ignition and at a burst and trembles with
  thrust; the pressure gauge reads as a share of the burst rating, with a heartbeat past 70%; after the burn each line of
  the client's spec gets its tick or cross, then the stamp lands with the pay. New sounds are made in code. Reduced
  motion gets the result with no jolt and no wait.
- **Pace:** Ruslan arms the stand once a job each visit, then the count starts at once.
- **Phone:** the main buttons stay at the foot of the stand and the report; hold a slider's - or + to keep moving; a phone
  on its side gets the motor and the controls side by side (the controls couldn't be reached before).
- The burst stamp reads "Burst" (was "CATO", which stays in the glossary).

## 1.7.6.3 — No blue in the night burst's smoke

A case letting go at night left blue patches in the smoke. A puff could be more than fully solid (alpha above 1), which
takes light away from the fireball behind it, orange first. Puffs now stop at 1 (`src/vis/stand3d.js`). Looks only.

## 1.7.6.2 — Made in Canada

Kelbo, 17 December 2026: a made-in-Canada touch in every Longlight game. The title's studio foot now starts "A Longlight Interactive game, made in Canada" with a small maple leaf (an SVG in the text colour, the same leaf as longlight.games and the other games), then the credit line and the version.

## 1.7.6.1 — Shared visit counter moves to Hull Down's

Kelbo, 17 December 2026: Cloudflare's free plan has 10 Web Analytics sites, so Burn Rate, Late Checkout and Frontier Lab share one counter. It was Scrapline's; now it is Hull Down's, and Scrapline counts only its own visits. The beacon in `src/html/tail.html` uses Hull Down's token. Cloudflare splits visits by address, and past visits stay in Scrapline's site.

## 1.7.6.0 — Anonymous play counts

Anonymous play counts, no cookies; switch them off in Settings.

Kelbo asked for PostHog play counts in every game, the way Prairie Engine Works does it (11 December 2026).
`src/app/analytics.js` (adapted from PEW's) sends short cookieless notes to PostHog from burnrate.longlight.games only:
`$pageview`, `game_ready`, `game_started`, `motor_fired`, `support_tapped` and `$pageleave`. No SDK, no cookies, no id,
never a save, a code or a name. Off on itch.io and any other host, and when Settings › Help and about › Play counts is
Off (`brn-analytics`, this phone only, never in a backup). Three new save-code checks. The service worker already leaves
other addresses and POSTs alone. No sim change, no save change.

## 1.7.4.0 — One settings layout in every Longlight game

Kelbo asked for the same settings layout in every game, built round the saves and easy to use, with each game keeping
its own look (8 December 2026). Settings (`src/app/menu.js`) now opens on a Saves card: On this phone, Backup code and
Cloud backup, each with its state, and a "Safe in N places" or "Only on this phone" badge. A row opens the Saves and
backups sheet at that part, with a "‹ Settings" button in the header to come back. Under it the settings sit in folds in
the shared order Sound, Display, Game, Help and about (Burn Rate has no controls to set, so that fold is left out), one
open at a time, each closed fold saying what is set. The foot has Support Longlight and the version and credit line.
Every old setting is still there, only grouped. No sim change, no save change.

## 1.7.3.0 — A tidier Saves sheet and cloud backup

Kelbo asked for easier save screens in every game, with free cloud saves (8 December 2026). The Saves and backups sheet
now reads top to bottom as On this phone (the slots, the storage line), Backup code (Back up and Restore as the main
buttons, the backup file under them) and Cloud backup, each with one short line. Same words as the other games.

Cloud backup (`src/app/cloud.js`, adapted from Scrapline's) is off until the player switches it on. Then the BRN1:
backup code goes to Longlight's shared cloud saves Worker (`https://saves.longlight.games/v1/burnrate/<cloud code>`;
source and tests in Kelbo.Website `.github/worker/saves.js`) once the game goes quiet, never during a firing, and only
when it changed. Restore from cloud runs the copy through the Restore sheet, so every save check runs. The cloud code
lives in `brn-cloud` on this phone only: never in a backup code, never sent in a body. Three new save-code checks.
No sim change, no save change.

## 8 December 2026 — hidden on longlight.games (no version change)

Kelbo took Burn Rate off the studio site's list for now (`"hidden": true` in Kelbo.Website's `projects.json`). The game
stays live at its own address, and saves are untouched. Search engines are asked to leave it out again: the page head
has `<meta name="robots" content="noindex">` back (it came off at 1.0). Take it out again when Kelbo lists the game.

## 1.7.2.0 — A Support Longlight link at the foot of the report

Kelbo asked for a Support Longlight button on every game's end screen (8 December 2026). Burn Rate's end screen is the
range report, so the link sits at its foot, under the buttons: small, muted and underlined. It opens the studio's tip
page (https://longlight.games/support.html) in a new tab, so the report stays open. A logbook entry read again has
none. `RP_SUPPORT` in `src/app/report.js`, `.rp-sup` in the stylesheet. No sim change, no save change.

## 1.7.1.1 — A pasted code can't fill the motor list or freeze a report

From the studio's security round of 2 December 2026. Three things a code from a stranger could do, all now closed.
Nothing changes for normal play, and no save changes.

- A code could carry motors with very long names. A restore merges a code's motors into the phone's, so they stayed
  after a reload and could fill the phone's storage until the game couldn't save. A motor whose name is longer than
  the game's own 40 characters (or whose designation is longer than 24) now makes the code read as broken
  (`libOk`, `LIB_DES` in `src/app/save.js`). A phone that already took some in keeps its other motors: `loadLib` drops
  the long ones and saves the rest (`libTrim`), and a restore drops them before merging (`libMerge`, `buWrite`).
- A logbook line says how many firings its report replays, and that number wasn't checked, so tapping a doctored line
  could keep the page busy for a very long time. A line must now name a real firing slot and a lot no bigger than a
  tender's own (`logOk` in `careerOk`, and again in `replayFiring`, `src/app/game.js`).
- A career could name a stand the game doesn't have, which stopped the work orders opening. `careerOk` now refuses
  it.
- Two new checks in `check-savecode.js` (25 in all). Real saves made on 1.6.1.1, 1.7.0.2 and 1.7.1.0 (careers at tier
  4 with every slot and a tender's lot, slots and a motor library) plus the round's own saves, 21 in all, load into
  exactly the same game on 1.7.1.0 and 1.7.1.1, and every logbook line's report still opens.

## 1.7.1.0 — The Longlight Passport

Kelbo picked finishing the Passport for every game on the studio site (1 December 2026).

- Burn Rate sends a stamp to the [Longlight Passport](https://longlight.games/passport): contracts delivered, A grades,
  tier, reputation and motors fired, plus `career_complete` once the capstone tender is delivered. Numbers only: never
  the company name or anything about a propellant.
- `src/app/passport.js` builds it; `save()` keeps it under a new key, `brn-passport` (Kelbo's yes: the Passport pick).
  It's rebuilt from the save every time, so it's not backed up (`PHONE_ONLY` in `check-savecode.js`).
- The Saves sheet has an **Add to Longlight Passport** button. `passport-stamp.html` at the repo root is the studio
  kit's bridge page (only its key changed); `src/app/passport-stamp.js` is the kit, unchanged.

## 1.7.0.2 — Backup codes and the offline cache have size limits

From the studio's third security test (19 November 2026). Two things a stranger could do to a player's phone, both
now closed. Nothing changes for normal play.

- A backup code could be built to unpack to more than a gigabyte and hang the page for a few seconds when pasted
  into Restore. Unpacking now stops at 16 MB (`BU_UNZIP_MAX` in `src/app/savecode.js`), far above any real backup,
  and the code reads as damaged.
- Another site could fill the game's offline storage by opening one model file over and over with a different "?"
  ending: each one was saved as a new copy. The service worker now saves a media file once, under its plain address,
  and never when a file is opened as a page (`SW_TEMPLATE` in `build.js`).
- One new check in `check-savecode.js` (23 in all).

**Kelbo to test on a phone:** open the game, Back up, then Restore the same code: it should load as before.

## 1.7.0.1 — A backup code can no longer carry script

From the studio security test (19 November 2026). A crafted backup code could save a design's numbers as text, and
the designer wrote them straight into the page, so script hidden in a code a stranger handed a player could run
once it was restored. Three changes close it:

- A design now holds numbers and table ids only (`designOk` in `src/app/save.js`); a code with anything else in a
  design is refused as damaged, and nothing is written.
- Every piece of text in a save, a slot, the motor library or a backup code is cleaned on the way in (`cleanText`):
  the five characters that can open a tag or close an attribute (`< > " ' \``) become look-alikes. A save the game
  wrote itself is unchanged, unless a name was typed with one of those characters; then it shows the look-alike.
- The designer escapes the step and slider values it writes.

`check-savecode.js` has a new check (22 in all): hostile designs are refused, hostile text comes out harmless, and
the game's own saves pass through untouched.

**To test on the phone:** Saves → Back up, then Restore the same code: the game comes back as it was. The designer's
sliders and steppers work as before.

## 1.7.0.0 — Hints, your motors, personal bests

Kelbo asked (16 November) for four of the improvement ideas: balance fixes, a hint when stuck, a motor library and
personal bests. Decisions in plan section 0.

- **Balance.** Every job's starting drawing was checked raw. Only burkit-sounder was free to deliver unchanged; its
  target was moved to 7,500 to 10,000 m with a sturdier solution. ozen-cold and ozen-lot got wider bands. The balance
  bot now plays with the game's own yardstick (`sim/hint.js`), and still delivers every job (34/34).
- **Hint.** `sim/hint.js` names the biggest problem with the motor on the bench and the one move that helps most (a
  slider's direction, a named igniter or rocket part, or "look at the X again" for a propellant, shape or material),
  never a number. Job sheet: Hint button (free after 2 misses, else 5% of the pay, at least 50 cr; asking about the
  same motor again is free). Report: "Your partner's note" after 2 misses. Free in the Sandbox. Test:
  `tools/sim-tests/hint.js`.
- **Your motors.** Data sheet: save up to 12 motors by name, load or delete them, in any mode and career.
- **Personal bests.** Best grade and fewest firings per job on this phone: report, board and Job sheet.
- New key `brn-library`; the backup code carries it and a restore merges it. `check-savecode.js` covers it.

## 1.6.1.1 — Visit counts

Kelbo asked (security cycle, 15 November) for Burn Rate to carry the same cookieless Cloudflare Web Analytics beacon
as every other Longlight game, so the studio's weekly checkup can show its visits and load speed. One `<script defer>`
at the end of the page (`src/html/tail.html`); the service worker ignores other addresses, so offline play is unchanged.
Nothing else in the game changed. CLAUDE.md's "no analytics" line and CREDITS.md say what it counts.

## 1.6.1.0 — The Job button on the bench

Kelbo asked for the current job's requirements to be easy to open from the design bench. The bench header gets a **Job**
button (hidden on the free bench), and the spec checks in the bottom bar open the same sheet. It shows the client's
brief, each spec band beside the predicted value with a tick or cross, where and when the motor fires, and in a career
the pay, the due day and how many motors have been fired.

## 1.6.0.0 — The hush house and the larger visual pass

Kelbo asked for a harder, larger visual pass, with a 3D build bay and hush house, testing indoors the way Prairie Engine
Works tests engines in the garage. Decisions are in plan section 0 (five rows, 14 November 2026).
- **The hush house is home base** (`models/hush.glb`, `tools/blender-hush.py`): Site 41's old jet-engine hush house,
  replacing the blue container. Its build bay has the assembly bench; **every Stand 3 firing happens in its indoor test
  cell**, the smoke drawn into the augmenter tube and up the stack. Each hush house firing opens in the bay and the camera
  flies through the blast door to the stand over the countdown. Shots: side on, nozzle close-up, the control room window,
  the build bay.
- **Every stand its own place** (`src/vis/places3d.js`, `PLACES`): Stand 2 is the outdoor stand at the origin
  (`models/range.glb`), Stand 1 has its own pad and bunker (`models/stand1.glb`), and the altitude chamber is a vacuum
  tank where the plume balloons out (`models/chamber.glb`, both from `tools/blender-stands.py`). A free firing goes to
  the smallest stand that takes the motor.
- **A bigger Site 41** (`models/site.glb`, `tools/blender-site.py`): the road in with the gatehouse, hangars and barracks,
  the rail spur, the control tower and range town, power lines, marker masts out to the horizon.
- **Time of day and weather**: the firing slot sets the light (dawn, noon, dusk; now and then a night firing under the
  floodlights), and each range day has its weather (clear, haze, overcast, dust), seeded so a replay looks the same.
- **Post effects on Full** (`src/vis/post3d.js`): a tone curve that rolls the plume off to white, bloom, heat shimmer
  behind the plume, a colour grade per time of day, soft sky reflections on metal. Lite and 2D are unchanged.
- **The 3D bench**: the design screen's view has a third tab, 3D, once the 3D stand has loaded: your motor on the bay
  bench, rebuilt live as you change it, to drag round, pinch to zoom and tap for the next camera.
- **The climate plant**: the Conditioning hut became the hush house's climate plant (same 3,500 cr, reputation 14). The
  cell itself is heated or chilled, so there's no overnight hold and no fee per firing. Old saves that own the hut keep it.
- Loading: the hush house loads with the range; the rest of the site right after; Stand 1 and the chamber once the career
  leases them, a firing needs them, or the Sandbox opens. All of it is kept offline by the service worker.

## 1.5.1.0 — Undo and Reset on the design bench

Kelbo asked for an undo or reset button on the build screen. Both are in (`src/app/designer.js`, "undo and reset"):
- **Undo:** the curved arrow beside Data sheet. It steps back one finished change at a time, up to 40: a tap on a card or
  a button, a whole slider drag (one step, not one per pixel), a reference motor loaded, a reset. Greyed out when there's
  nothing to undo. Ctrl+Z works too on a keyboard. The list is kept in memory for the bench on screen only, so it
  survives a trip to the stand and back but not another job or a reload. Nothing new is saved and there is no new
  storage key.
- **Reset:** at the foot of each tab, and first under "Start again" in the data sheet. It puts back the motor the job
  started with (the default motor on the free bench). There's no "are you sure?" because Undo brings yours back.
- Loading a reference motor on a flight job now gives it a rocket that fits, as opening the bench already did.

## 1.5.0.1 — Graphics switch no longer piles up materials

Switching Graphics between Full and Lite used to make a fresh copy of every 3D material each time and keep the old ones
(20 switches on the range: 609 materials). `swapMats` in `src/vis/glb.js` now remembers each material's twin for the
other tier and reuses it, so the count stays at one set per tier (58).

## 1.5.0.0 — After 1.0: the high-quality Blender pass

Kelbo's picks (plan section 0, 14 November 2026): textured realism, a motor kit stretched to fit, a heavy touch on the
rocket.

- **Textures** (`tools/blender-textures.py` → `textures/`, 1.4 MB): 13 tileable surfaces drawn from procedural noise and
  baked by Cycles, seamless by construction: concrete, old concrete, worn paint, bare metal, burlap, graphite,
  fibreglass, carbon twill, salt crust, rust, steppe earth, weathered wood, spiral kraft tube. Colour plus a normal map
  each (normal maps load on Full only). Neutral ones are near-white so the palette colour tints them.
- **Shared Blender helpers** (`tools/blender_lib.py`): palette materials carry a texture key and tile size as glTF
  extras, UVs are world-scale (1 unit = 1 m), ambient occlusion is baked into vertex colours, round things smooth.
- **The range** (`tools/blender-range.py` → `models/range.glb`, 1.5 MB, 27k triangles): Stand 3 rebuilt in real
  hardware (reinforced pad, chamfered thrust block, gusseted thrust frame, load cell assembly, true I-beam rails on base
  plates, saddle supports, DAQ box and conduit, cable reel, stacked sandbag walls, blast deflector), the old bunker
  (blast door, slit shutter, periscopes, guyed antenna, vents), the launch tower, and the range clutter (corrugated
  workshop container, lattice water tower, floodlights, radar dish, fence, portacabin, pallets and drums, windsock).
  Every node the game reads kept its name and place; one floodlight and the windsock moved out of the launch shots.
- **The motor and rocket kit** (`tools/blender-kit.py` → `models/kit.glb`, 0.3 MB): each part modelled once at unit
  size. The stand stretches the case to the design's length and sizes the rest to its diameter: bolted closures, the
  pressure transducer and line, the nozzle housing round a graphite bell drawn from the design's throat and exit,
  igniter leads until ignition, clamp bands and blocks, a thermocouple patch. Case looks by material. The rocket gets a
  textured tube (kraft, fibreglass or carbon), a lathed nose with shoulder and tip, thick bevelled fins with fillets,
  rail buttons on the rail, shear pins, a retainer, bands and a camera shroud on bigger airframes. A burst also throws
  the aft bolts. Without kit.glb the old plain parts are used.
- **Loading** (`vis/glb.js`, `app/gfx.js`): the reader takes UVs, the baked AO and the texture extras; textures are
  fetched once and shared; the ground uses the salt crust. The whole 3D download is about 3.7 MB (three.js 0.56, the
  models 1.8, textures 1.4; Lite skips the normal maps), fetched after start-up and kept offline by the service worker.
- **Build check**: `node build.js` fails if a texture a model or the stand names is missing from `textures/`.
- Checked in a 390 px browser: the three stand shots and three launch shots, motors from 29 mm to 300 mm in every case
  material, four airframes, Full and Lite, burst, ejection, burn-through and hang fire. No console errors.

## 1.4.1.1 — Ruslan's countdown in sync, English and Russian

- In Russian, Ruslan's "Два" and "Один" landed late: the clips start on time, but the stressed vowel (what you hear as
  the beat) comes 0.12 s into "Два" and 0.21 s into "Один" (a-DIN), against about 0.01 s for the English words. Each
  countdown call now starts that much before its number shows (`VOICE_BEAT` in `src/app/firing.js`, read off the clips'
  spectrograms), so every call lands within a frame of its number in both languages. Measured in Chromium: before,
  "Один" was 210 ms behind the "1"; now under 10 ms either way.
- The countdown is all voice or all beeps, never half and half: he calls it only if all five clips are already loaded.
- The report's sign-off clip is fetched while the motor burns, so he starts reading as the report opens rather than
  after a download (the Russian clips are the bigger ones).
- `node build.js` checks every countdown call has a beat for both languages.

## 1.4.1.0 — "i" badges on the bench

- Every control's name on the bench (propellant grade, segments, core, throat, case material, wall...) now shows a
  small "i" badge. The names were always glossary buttons, but only a faint dotted underline gave that away (Kelbo
  asked, 14 Nov 2026).
- The time slider under the bench's view gets its own "i" and a glossary entry ("The time slider"). Its readout no
  longer runs off the right edge on a narrow phone. The scatter line's "?" became the same badge.

## 1.4.0.0 — After 1.0: why it differed, the scatter predictor, tap the curve

Kelbo's picks (plan section 0, 14 November 2026).

- **Why it differed from the bench**: a card on the range report for every firing that ran to the end, passes included.
  It walks from the bench's 20 °C prediction to the measured motor one cause at a time (grain temperature, the batch,
  the igniter, throat wear, a void or crack), re-firing the same motor with each of its own deviations added, so the
  rows add up exactly to what the stand measured. It shows the spec's numbers (up to three) and names the biggest mover.
  With the basic data logger only temperature and batch are split out; the rest is one "everything else" row.
  Destructive failures keep their "What pushed it" card. `sim/explain.js`, `app/report.js`.
- **Scatter predictor**: a new facility, the **Computing room** (6,000 cr, reputation 18). Always on in the Sandbox,
  never in the Daily Spec. The Scatter button under the bench's chart fires 40 virtual motors with the real dice (fixed
  seeds `scatter/1..40`, never the seeds a real firing uses) about a second after the design settles, a few at a time so
  the bench never freezes. The curves get a shaded band (the middle 80%) and a red cross for each motor that failed; the
  line under the chart counts passes (with letters), each kind of failure, spec misses and yields, and on a tender the
  chance a lot of five is accepted. A coarser time step (3×) keeps it to about a third of a second on a laptop with the
  same failures as full firings. The on/off choice is a field in `brn-settings`. `sim/scatter.js`, `app/scatter.js`.
- **Tap the curve**: dragging on the bench's curves scrubs the burn and shows a readout (time, pressure, thrust, Kn,
  burning area, web gone, and the port's end view); it fades 2.5 s after the finger lifts. A swipe only switches views
  on the cross-section now. The report's chart is tap-to-read: predicted against measured pressure and thrust at that
  moment.
- Tests: `tools/sim-tests/scatter.js` (the explanation adds up exactly and names the right causes; virtual motor i is
  the same motor as a real firing with seed `scatter/i`; determinism, band sanity, lot odds).

## 1.3.0.0 — After 1.0: Ruslan's voice (after-1.0 list done)

- **Ruslan speaks**, in English or Russian (Settings, Ruslan's voice: English, the default, Русский, or Off). The two
  ElevenLabs runs Kelbo approved: all 42 lines in both languages, 84 clips, **3,748 credits** of the 6,000 cap, one take
  each, no retries. The clips were trimmed, levelled to the same loudness and re-encoded at 48 kbps mono: 1.6 MB in all,
  in `sounds/voice/en/` and `sounds/voice/ru/`.
- **On the stand**: once his calls have loaded (they load on the first tap, about 100 KB), the countdown opens with
  "Stand is armed. Range is clear." (an "Armed" sign for 2.4 s), and he calls three, two, one, fire over the tannoy (a
  band-pass filter) in place of the beeps. Until they've loaded, or with the voice off, it beeps as before. Abort in the
  countdown gets "Hold, hold, hold. Countdown held." The end of a run gets "Range is safe" (skipped if you tap on
  before it ends).
- **On the report**: he reads the sign-off printed at the foot (the same line, the same pick), plainly, not over the
  tannoy. Logbook reports stay quiet. Leaving the stand and the report stops him mid-line.
- He goes through the same audio as everything else, so Sound off or the speaker button silences him. No new storage
  key: `voice` lives in `brn-settings`. The service worker caches each clip the first time it plays (`sounds/` is
  already a runtime-cached folder), so an installed copy keeps the lines it has heard.
- **`node build.js` checks the clips**: every line in `tools/voice-lines.json` must have both mp3s, the sign-offs must
  match `RSO_LINES` in `src/app/report.js` word for word, and the calls must match `VOICE_CALLS` in
  `src/app/firing.js`. CI runs it, so a new sign-off without its clips fails the build.

## 1.2.0.0 — After 1.0: the late game, the altitude chamber and the capstone

- **The altitude chamber** (stand s0, a Facilities lease after the tender register: 40,000 cr, reputation 55, 2,500 cr
  a firing): the old programme's pumped-down tank at 3 kPa. Its jobs fire against that back-pressure, and the bench
  predicts against it too (`standCond` in sim/career.js, used by the designer, the slot sheet, the firing, lots,
  replays, the balance bot and the tests). No new physics: the nozzle model already took the outside pressure, so a big
  bell that separates on the open stand gains 40-odd seconds of Isp in the chamber. A new spec, **specific impulse**,
  grades it. The work order says "Fires in the altitude chamber, at 3 kPa" and the glossary explains it.
- **Seven new jobs**, each with a reference solution the balance bot also reaches from the start drawing:
  - tier 3: Dala's *Catalogue M1400*, Kökjal's *A flat sustainer* (a neutral curve), Saryk's *Every second counts*
    (228 s Isp on the open stand);
  - tier 4 tenders: Bürkit's *Desert booster lot* (40 °C in the hut), Kökjal's *Kick stage lot* and Kumtal's
    *High-altitude sonde stage* (both in the chamber);
  - the capstone: Altyn's *Orbital booster lot* (chamber, 90,000 cr), on the board only once every other tender is won.
- **The range is yours**: winning the capstone the first time puts a card on the board with the career's numbers (days,
  firings, jobs done, A grades, tenders, reputation). The career carries on. The flag lives in the career object
  (`won`, `wonSeen`): no new storage key.
- **Repeat orders** on every tier 3 and 4 job (60% pay; every 6 days at tier 3, 10 for tenders, 14 for the capstone).
  Repeats now list the best paid first, so late in a career the big clients' orders aren't crowded off the 8-card
  board by the club's. The empty board's hint now points at the next step (tender register, chamber, capstone).
- Tests: a new physics invariant (in the chamber the chamber pressure is unchanged mid-burn and thrust rises by exactly
  eta · Δp · A_e; a wider exit gains more; the kick stage's bell separates on the ground but not in the chamber), and
  the career playthrough now leases the chamber, wins the capstone and checks its repeat doesn't "win" again.

## 1.1.0.0 — After 1.0: the night shift theme, and the voice script

- **Night shift**: a dark theme. Settings, Theme: Day (the default, unchanged), Night shift, or Match phone (follows
  the phone's dark mode, live). Every colour token is redefined under `:root[data-theme="dark"]`, so the bench,
  stand, charts, report and share card all follow; every text colour is at least 4.5:1 on every ground. A tiny script in
  the page head sets the theme before the first paint (no light flash), the phone's bar colour follows, and the title
  shows the studio's own ivory logo file at night. The 3D range stays in daylight. No new storage key (`theme` was
  already in `brn-settings`).
- **Voice script**: `tools/voice-lines.json` holds Ruslan's 8 range calls and 34 report sign-offs in English and
  Russian, ready for the two ElevenLabs runs Kelbo approved (plan section 0; 3,622 characters, 6,000-credit cap). Nothing
  generated yet: the ElevenLabs connector was down this session.

## 1.0.0.0 — Stage 9: release (Stage 9 done)

- **The final balance pass** played whole careers headless, with a perfect player and with players who fail one, two or
  three times per job. A perfect career reaches tier 4 by about day 28 and never dips below its starting money. Players
  who fail often earn far less, and that is fine. The pass found one real bug: a soft-lock. A player who finished every
  work order but couldn't yet afford the next lease saw an empty board forever. Days only pass when you fire, and repeat
  orders only come back after days pass.
- **The fix (Kelbo's call): a free "Wait for orders" button.** It appears under an empty board, says how many days it
  skips, and jumps to the day the next repeat order (or a lost tender) comes back. It costs nothing. Jobs in hand keep
  their due days, and the card says so. A sim test checks that the wait lands on the right day, costs nothing and refills
  the board, and that tier 1 always has repeat work (the board shows older tiers' work, so every tier can wait).
- **Search engines may list the game now**: the `noindex` tag is gone.
- **`CREDITS.md`** now also covers the sound (all procedural, no recordings), code shared with other Longlight games,
  the algorithms and textbooks the sim follows, and the store art (a frame from the 3D stand, not generated art).
- **Studio listing**: the cover is a frame of an N-class motor from the nozzle camera, added to Burn Rate's entry on
  longlight.games in its own PR. The listing stays hidden until Kelbo shows it.

## 0.9.0.0 — Stage 8, part 5: the balance bot (Stage 8 done)

- **The headless balance bot**, `node tools/balance-bot.js`: for every contract it plays like a player who has picked the
  right parts. It starts from the job's own starting drawing with the solution's parts swapped in, but none of the
  solution's numbers. It tunes the bench's numbers using the predictor alone: one slider at a time, plus moves a player
  makes together (the exit follows the throat, the core follows a thicker liner, scale the whole motor, split or merge
  segments, grow the core and the throat together). It aims for the middle of each band, clears every red flag and
  keeps a margin under every rating. Then it fires the result three times.
- A job passes if the bot's motor raises no red flag, the stand accepts it, and it passes 2 of 3 firings. Free-slot jobs
  are tuned at noon first, then at dawn and dusk if noon doesn't deliver (a long burn wants cold grain). **All 27
  contracts pass** (about 100 s), most of them A A A. It runs in CI as its own job, beside the other checks.
- The hardest jobs, by the bot's count of tries: Qyran's long burn (a cold dawn grain, close to the chuffing limit),
  Ozen's cold motor and Kumtal's sounding rocket. These are tier 2-3 puzzles, and they're meant to be hard.
- Stage 8 is done: the Daily Spec, the Sandbox, tier 4 tenders, the coach tour, the data sheet, the glossary pass and
  the balance bot.

## 0.8.4.0 — Stage 8, part 4: the coach tour, the data sheet, glossary links

- **The first job teaches the loop.** "A G for field day" now opens with the club's old drawing: a thin case and a tight
  throat. The predictor flags it red, and it bursts at every firing slot. A bigger throat (6.5 mm) passes. A thicker wall
  alone stops the burst but burns too fast for the spec. A sim test checks all three.
- **Coach cards**: short cards, each shown once, that walk the first job: the bench and its curves, the red flag, the way
  to the stand, the incident report, the two ways to fix it, the pay, and the work orders. Each card rings the thing it
  talks about. "Got it" moves on; "No more tips" turns them off. Settings has a Coach cards switch and "Show them
  again". They live in `brn-settings` (`coach`, `seen`); no new key.
- **The data sheet**: a passed job's report has a **Data sheet** button. It draws a 1080 × 1350 picture of the motor's
  certificate: the range header and report number, the grade stamp, the designation, the client and job, the strip
  chart (measured over predicted), six numbers with the prediction under each, the spec with its ticks, Abenov's line
  and the game's address. **Share** sends the PNG through the phone's share sheet (on phones that can share files);
  **Save picture** downloads it. A lot's sheet shows a passing motor and says how many of the five passed.
- **Glossary links** for entries nothing pointed at before: the pressure exponent and grain temperature in the bench's
  data, the load cell when the stand turns a motor away, the range fee and build cost on the bill, firing slots, the job
  deadline, casting voids, grain cracks and the blockhouse.

## 0.8.3.0 — Stage 8, part 3: tier 4 range tenders

- **Tier 4 opens** with a new facility, the **Range tender register** (reputation 45, 30 000 cr, after Stand 1). Four
  tenders on Stand 1: the range's sounding booster lot, Kökjal's strap-on boosters, Ozen's cold northern lot (held in
  the hut at −10 °C) and the Altyn Space Agency's upper stage. Reliability work: boosters and sounding rockets only.
- **Lot testing** (decided: 4 of 5 must pass): a tender is delivered by a lot of five motors from one design, fired on
  one range day for one stand fee plus five motors' materials (decided). Four must pass; one failure still delivers at
  70% of the pay; two or more lose the tender, which the range puts out again 6 days later (decided). The lot's grade
  is its worst passing motor's.
- **Development motors** (decided): the stand offers "Fire one development motor" (costs a day and the motor, pays
  nothing, shows how the design fires) or "Fire the lot of 5".
- **The report** for a lot: a lot card with each motor's impulse, peak pressure and result; all five traces on the
  chart (the picked one bold); tap a motor to read its details. It opens on the first failure, if there is one. The
  logbook keeps lots and development motors, and replays a lot exactly.
- Tests: lot rules (one fee, repeatable motors, worst-motor grade, pay cut, lost and re-tendered), every tender's
  solution passes 5 lots of 5, and the career bot now plays through tier 4.

## 0.8.2.0 — Stage 8, part 2: the Sandbox

- **The Sandbox**, on the title once a career reaches tier 2: practise any work order up to the career's tier, with every
  part the career has unlocked. No money, no range days, no deadlines, as many firings as you like, each one graded.
- Each job keeps its own Sandbox bench, apart from the career's; the report offers Back to the bench, Fire another,
  Other jobs and Title. Nothing in the Sandbox changes the career (money, days, reputation and logbook stay put).
- Before tier 2 the button is there but says when it opens. The save gains `sandbox` inside `brn-save`; no new key.
- Tier 4 tender decisions recorded in the plan (section 0): development singles before the lot, a lost tender is put
  out again later, and a lot fires on one range day for one stand fee.

## 0.8.1.0 — Stage 8, part 1: the Daily Spec

- **The Daily Spec**, a new button on the title: one work order a day, the same on every phone, built from the date
  alone (Daily Spec No. 1 is 13 November 2026). Decided: **fire as often as you like, the best grade is kept**, and
  **a fixed kit of parts per day** (two grades, BATES plus two more grain shapes, two case materials, the tier 1-2 liners
  and throats, every closure and igniter), so a brand-new player and a tier 4 career play the same puzzle.
- The order sheet shows the client, the brief, the spec, the firing slot and today's kit. Parts outside the kit carry a
  "Not in today's kit" tag on the bench, and the stand turns away a motor that uses one, with a button to the part.
- Firings are free (no money, no range days) and keep the full blockhouse data. The report shows today's best, and
  **Share** sends a short text (the number, the best grade, a run of marks like `✗ B A`) through the phone's share
  sheet, or copies it. The title button shows how today is going; the order sheet shows the streak (days in a row
  with a pass).
- Every day is solvable: the generator builds a hidden reference motor from the day's kit, tunes it to fit Stand 3
  with no warnings, and centres the spec on its prediction. The tests build 60 days and fire 20 of them three times
  each; the reference passes its own spec at least 85% of the time (about 95% in practice).
- The save gains `daily` (today's run and bench) and `dailyHist` (the last 60 days' best grades) inside `brn-save`; no
  new storage key.

## 0.8.0.0 — Stage 7, part 2: sound and vibration

- **Procedural sound** (decided: on by default, with a mute), all made in WebAudio while the game runs, no sound files:
  the motor's roar follows the measured thrust (bigger motors sound deeper), it crackles when the pressure trace gets
  rough, a burn-through hisses, and a climbing rocket fades into the distance. Countdown beeps, the firing relay's
  click at ignition and burnout, the data logger's chirp when it arms and when it has saved the run, and a bang for a
  burst (smaller for a nozzle popping out). The slow-motion replay plays it again, deeper.
- **Vibration** on ignition and on each kind of failure (Android; iPhone browsers don't allow it).
- **The speaker button** on the stand mutes sound and vibration together, remembered on this phone. Settings has
  separate Sound and Vibration switches.
- Fix: after a short burn that played slowed down, the stand idled in slow motion for up to 20 seconds before the replay
  started; the time after the burn now plays at normal speed.

## 0.7.1.0 — Stage 7, part 1: the 3D stand and launches

- **Stand 3 in 3D** (three.js r187, vendored in `lib/`): the motor you designed sits in the cradle on the thrust block,
  built from the design (case length, bore and material colour, the nozzle's real throat and exit). The range model
  (`models/range.glb`) is scripted in Blender: the stand, the blockhouse, the launch rail, the workshop, water tower,
  flood masts and radar on the salt flat.
- **The plume** grows with thrust, shows **shock diamonds** when the exhaust is under-expanded and pinches when it is
  over-expanded; smoke drifts on the day's wind; the fire lights the stand.
- **Failures in 3D**: a CATO splits the case with a flash, debris and a smoke cloud; a nozzle ejection fires the nozzle
  out; a burn-through cuts a side jet; a hang fire leaves a wisp. Destructive failures play a **slow-motion replay**
  once (not with reduced motion), and "Watch it again, slowed down" replays it any time.
- **Launches fly in 3D to apogee** (decided): the rocket you built (body tube, nose, fins) leaves the rail with a
  smoke trail. A rocket lost on the rail or in flight breaks up.
- **Cameras** (decided: both): tap the view for the next set shot (stand: side on, nozzle close-up, blockhouse window;
  launch: chase, pad camera, downrange), drag to orbit, pinch to zoom.
- **Graphics setting** (Settings on the title screen): Auto, Full, Lite or 2D. Auto starts Full or Lite from what the
  phone reports and steps down to Lite if frames run slow, and remembers it. 2D keeps the old flat stand and sky, which
  is also the fallback without WebGL. three.js and the model load a few seconds after start-up and are kept offline.

## 0.7.0.0 — Stage 6: flight tests

- **Flight jobs** (decided: launch replaces the stand): four new work orders put the motor in a rocket and fly it from
  the range's launch rail, graded on apogee. Tier 1: the club's altitude cup (800–1200 m, a 250 g altimeter, G or
  smaller). Tier 2: a weather sounding flight (2500–3500 m with 1 kg) and the students' H-class altitude record
  (1700–2300 m on 320 N·s or less). Tier 3: a 4 kg telemetry pack to 6000–8000 m.
- **The Rocket tab** on a flight job's bench: body tubes (kraft, glass-fibre, carbon by tier), three noses and four fin
  sets. It shows the predicted apogee, top speed and Mach, rail exit speed, thrust-to-weight, length/diameter against
  the fins' limit, liftoff mass and the rocket's build cost. The apogee replaces Isp in the bench's numbers. The range
  refuses a motor that doesn't fit the tube, a rocket too long for its fins and one that can't lift off; a slow rail
  exit or a weak liftoff is a warning flag.
- **Launch day**: the slot sheet shows each slot's predicted apogee and the bill (rail fee 250 cr, the rocket, the
  motor). The firing screen shows the rocket climbing from the rail, drawn to scale, with a height gauge; the coast
  to apogee plays sped up. The wind (decided: light and seeded) is only known on the day.
- **The flight report**: height against time, predicted (blue, still air) and flown (red), with apogee, top speed,
  rail speed, the wind and the drift; then the motor's own curves as the onboard logger's data. A motor that fails
  loses the rocket: "Rocket lost", an X on the chart, no pay.
- **Level-set grains, more accurate**: the port's exact distance replaces the grid distance transform, and each cell
  burns smoothly over its width. A round core's starting burn area was 13% high and is now within 3%. A test helper
  that compared with an absolute tolerance was letting it through; the level-set tests now use relative tolerances.
- The board shows up to eight work orders. Glossary: apogee, airframe, nose cone, fins and stability, drag, rail exit
  speed, thrust-to-weight, wind.
- Tests: `tools/sim-tests/flight.js` (6 checks: the textbook no-drag apogee, drag and wind and payload effects,
  determinism, a burst losing the rocket, the launch refusals, grading on apogee). The balance check launches flight
  jobs across seeds and slots (8/8 each), and the career bot flies them.

## 0.6.0.0 — Stage 5, part 2: the conditioning hut, Stand 1 and tier 3

- **The conditioning hut** (a facility, 3 500 cr, reputation 14): a fourth firing slot that holds the motor overnight
  at a temperature you set, −20 to 50 °C in 5 °C steps (the − and + under the slot cards). It adds 60 cr to a firing.
  The bench's temperature button cycles through it too. On the free bench it is always open.
- **Qualification jobs** fire from the hut at the client's temperature (the work order says "Conditioned in the hut to
  −20 °C"); taking one needs the hut. The logbook and reports show the real grain temperature.
- **Stand 1** (16 000 cr, reputation 24): motors up to 2 m long and 170 mm across, a 40 kN load cell, 1 200 cr a
  firing. It opens tier 3: finocyl and moonburner grains, the TR-9 Ox and Steppefire X grades, composite cases,
  ablative liners and throat inserts.
- **Six tier 3 work orders**: a boost-then-sustain curve, an M-class motor that is mostly propellant, hot (45 °C) and
  arctic (−20 °C) qualifications, an N-class sounding booster and a slow nine-second burn. Every one has a solution the
  balance check fires across seeds (7/8 or better).
- Saves: older saves load with no hut; the hut's setting is kept in the save.
- Tests: a new hut check (slot temperatures, clamping, the fee, hut jobs need the hut), the balance check fires hut jobs
  at their own temperature, and the career bot now plays through tier 3.

## 0.5.1.0 — Stage 5, part 1: level-set grains and erosive burning

- **Four new grain shapes** (`sim/levelset.js`): star and slotted (tier 2), finocyl and moonburner (tier 3). The port's
  cross-section is drawn on a 256-cell grid and a distance transform gives every cell its distance from the port; the
  burning surface at web x is where that distance equals x. Burning area, propellant left and port area come out as
  tables the solver reads like the analytic shapes. New controls: points / slots / fins, their reach and width, the
  finocyl's finned length, the moonburner's core offset. Shapes from a tier not yet open are locked in a career.
- **The cross-section** draws the new shapes from their distance maps: the end view paints the burning front as it
  moves, and the side cut shows the moonburner's thin side burning through first.
- **Erosive burning** (plan 6.5): a narrow port speeds the burn where the mass flux passes the grade's threshold. The
  predictor includes it, so the start-up spike shows on the curves; a new "Erosive spike" flag, a data sheet line, and a
  factor in the incident report when it helped burst a case.
- Older logbook entries regenerate with erosive burning now in the model; for almost every motor it is exactly zero.
- Tests: `tools/sim-tests/levelset.js` (6 checks): a round core on the grid against the analytic tube (area and volume
  within 1.3%), mass conservation for every new shape, deterministic tables, a regressive star, design limits and shape
  tiers, and erosive burning growing as the port narrows.

## 0.5.0.0 — Stage 4: career and saves

- **Careers**: the title has Continue, New career (name your startup), Free design, and Saves and backups. A career
  starts at Aqsor Range on Stand 3 with 2 500 cr and up to 1 500 cr of overdraft. Money is plain credits (cr), the
  country is the Altyn Steppe Republic (decided, plan section 0).
- **The work orders board**: up to six offers (new work at your tier first), up to three jobs in hand, each with pay and
  a due day. Every firing is a day. Late delivery cuts the pay 10% a day, never below 40%. A pass pays the job × the
  grade (A 1.2, B 1, C 0.8) and earns reputation; some clients come back with repeat orders at 60% pay.
- **Costs**: every firing pays the stand's range fee and the motor's build cost (propellant, case, liner, nozzle,
  igniter, machining), itemised on the slot sheet before you fire and on the report after. Go broke and the range
  restarts you at the tier's starting money.
- **Facilities**: blockhouse instruments (the full dice in the report, a finer data log) and the Stand 2 lease, which
  opens tier 2: seven new work orders up to 10 kN, including curve shape (progressive / regressive) and mass fraction
  specs, hot and cold slot qualifications.
- **The logbook**: every firing, with its report regenerated from the stored design and seed (the sim is deterministic).
- **Saves**: the game saves itself to `brn-save` as you go; three save slots (`brn-slot1..3`); Back up / Restore with a
  `BRN1:` save code or a backup file, and a gentle reminder bar once there's progress to lose. Restore is all or
  nothing. Settings stay on the phone.
- Tests: 7 new sim checks in `tools/sim-tests/career.js` (prices, pay and the late floor, repeat orders, facilities,
  going broke, curve shape, the load cell, and a bot that plays a whole career), and `check-savecode.js` (19 checks on
  saves and codes), which CI now runs.

## 0.4.0.0 — Stage 3: static fire and incident report (first playable)

- **Work orders**: six fixed contracts (`data/contracts.js`), each with a client, a brief, a spec with tolerance bands
  and a start design that needs work. Tier 1 parts only; everything has to fit Stand 3.
- **The bench's bottom bar** checks the spec against the prediction as you drag, and lets you predict at a firing
  slot's temperature (tap the temperature chip). "To the stand" checks the motor fits and its parts are allowed.
- **Firing slots**: dawn (−6 °C), noon (31 °C), dusk (14 °C) set the grain temperature.
- **The variance model** (`sim/fire.js`, `data/variance.js`): the real motor differs from the prediction by seeded,
  nameable deviations, one random stream per source: propellant batch, case strength, closure retention, liner
  protection, igniter gas, throat wear, casting voids (more likely in bigger grains), grain cracks (more likely cold
  and with a harsh start). A void or crack's extra area burns propellant out of the web, so mass still balances.
- **The failure model**: CATO (case burst), nozzle ejection, burn-through, hang fire, chuffing; a yielded case costs
  a grade. After a burst the trace stops and the chamber vents.
- **The stand**: countdown (Abort works until it's lit), a 2D stand with a plume that follows thrust and failure
  effects, the live strip chart (measured red over predicted blue, pressure above thrust) and gauges. Short burns play
  slowed, long ones sped up.
- **The report**: grade A, B, C or fail; the spec line by line, predicted vs measured; on a failure, the incident
  report's root cause with the number that crossed the line, the factors ranked, "where to fix it" buttons back to the
  bench, and the blockhouse data (this motor's dice). Ruslan Abenov signs it.
- Play is in memory only: the board keeps your design per job and your best grade until you close the page.
- Tests: 11 new checks in `tools/sim-tests/fire.js` (determinism, independent streams, mass with a crack, each failure
  mode, grading, and every contract's solution passing on the stand).

## 0.3.0.1 — fix: keep the hidden game out of search

- `<meta name="robots" content="noindex">` in the page head, as on the other hidden Longlight games. Stage 9 removes
  it at release. (The burnrate DNS record is in Cloudflare now.)

## 0.3.0.0 — Stage 2: designer

- The title's button opens the **design bench** (`app/designer.js`). Sticky top: the motor's designation, the live
  view, a burn scrubber, six key numbers and the warning flags. Below it are the tabs Grain · Nozzle · Case · Igniter,
  with option cards, segmented buttons, steppers and sliders that have − / + nudge buttons.
- The predictor redraws once a frame while a slider moves, using coarse steps (within 2% of the full run, checked in
  `tools/sim-tests/physics.js`), then runs in full on release. Dependent sizes are kept legal (the core stays inside
  the grain, the throat inside the core).
- `BURN_VIS` block (`src/vis/`):
  - the predicted curves, with case-yield and stable-minimum lines and a scrub cursor;
  - the cross-section, drawn to scale with the grain burning back and an end-on view of the port.
- Warning flags open an explanation with a "Go to ..." button that jumps to and rings the control to change.
- Tap any underlined term or number for the glossary (`app/gloss.js`, 33 entries).
- Data sheet: every derived number, plus "start again from a reference motor".
- Designs live in memory for now. Saving arrives with careers in stage 4.

## 0.2.0.0 — Stage 1: ballistics core

- Data tables (`src/data/`): six fictional propellant grades as stat blocks, case materials, liners, throat materials,
  closures, igniters (now five sizes, from a micro igniter for end burners), and every tuning number in `TUNING`.
- Grain geometry (`sim/grain.js`): BATES, tube and end burner, analytic area / volume / port tables per segment.
- Nozzle (`sim/nozzle.js`): isentropic area-Mach, C_F with flow separation and unchoked flow, cone efficiency.
- Motor build (`sim/motor.js`): a design in mm becomes an SI motor with masses, retention, liner rating, case ratings;
  invalid designs return errors naming the field to fix.
- The firing (`sim/ballistics.js`): a lumped chamber stepped with backward Euler (mass closes to rounding), igniter
  delay and flame spread, temperature sensitivity, throat erosion, blowdown tail-off.
- The data sheet (`sim/derive.js`): impulse class and designation, averages and peaks, burn time, Isp, Kn range,
  port-to-throat, mass flux, safety factors, and the live warnings with the field each one points at.
- 15 physics invariant checks in `tools/sim-tests/physics.js`; `--brief` prints the reference motors.
- `?debug=1` bench page: pick a reference motor and a grain temperature, see the predicted curves and numbers.

## 0.1.0.0 — Stage 0: scaffold

- `build.js` (adapted from Scrapline): slice build from `src/manifest.txt`, `--check`, a content-hashed `sw.js` with
  `brn-` caches only.
- Title screen in the "Faded state-range" look: Aqsor Range · Site 41, version, studio logo and credit line.
- Self-hosted fonts (Saira Semi Condensed, Saira Stencil One, Martian Mono), PWA manifest and icons.
- `BURN_SIM` block with the seeded RNG (sfc32 + cyrb128 from The Whip, named streams).
- `tools/sim-test.js` with the banned-call scan; CI on every PR; GitHub Release per version.
- Kelbo's decisions recorded in the plan's section 0.

**Kelbo to do:** tick **Enforce HTTPS** in the repo's Settings → Pages (the DNS record and the certificate are done).
