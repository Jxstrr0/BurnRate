/* ===================== app/menu.js: Settings in the shared Longlight menu layout (1.7.4.0) =====================
   Kelbo, 8 December 2026: one settings layout in every Longlight game, each keeping its own look. Burn Rate keeps its
   control desk of enamel and keys; only the order is shared:
   - a Saves card on top: On this phone, Backup code and Cloud backup, each with its state, and a badge that says how many
     places the game is kept ("Safe in N places", or "Only on this phone"). A row opens the Saves and backups sheet
     (savesSheet, app/career.js) at that part, with a "‹ Settings" button in the sheet's header to come back.
   - then folds in the shared order: Sound, Display, Game, Help and about (Controls is left out: Burn Rate has none).
     One open at a time; a closed fold says in one line what is set.
   - the foot: the studio's tip page and the version and credit line.
   Every control that was on the old Settings sheet is still here, only grouped. Nothing new is stored: the settings are
   the same brn-settings fields as before. */
const MN_VOICE={en:"English",ru:"Русский",off:"off"};
const mnOn=v=>v?"on":"off";
/* how many places the game is kept: this phone, the cloud copy when it is working, a backup code made in the last 30 days */
function mnPlaces(){let n=1;const c=clState();if(c.on&&c.code&&!clErr)n++;
  if(S&&S.lastBackup>0&&Date.now()-S.lastBackup<30*864e5)n++;return n;}
function mnAgo(t){if(!(t>0))return"Not made yet";const d=Math.floor((Date.now()-t)/864e5);
  return d<1?"Made today":d<2?"Made yesterday":`Made ${d} days ago`;}
function mnSaves(){let used=0;for(let i=1;i<=SLOTS;i++)if(slotInfo(i))used++;
  const c=clState(),n=mnPlaces(),cloudOk=c.on&&!clErr;
  const row=(k,name,st,cls)=>`<button type="button" class="mrow" data-msv="${k}"><span><b>${name}</b><small${cls?` class="${cls}"`:""}>${esc(st)}</small></span></button>`;
  return`<section class="msaves card" aria-label="Saves"><div class="mhd"><h3>Saves</h3><span class="mbadge ${n>1?"ok":"warn"}">${n>1?`Safe in ${n} places`:"Only on this phone"}</span></div>`+
    row("phone","On this phone",`Saves as you play · ${used} of ${SLOTS} slots`)+
    row("code","Backup code",mnAgo(S&&S.lastBackup),S&&S.lastBackup>0?"":"warn")+
    row("cloud","Cloud backup",c.on?clStatus():"Off · keeps a free copy online",cloudOk?"":"warn")+`</section>`;}
/* the one-line summaries under each closed fold */
function mnSum(k){const g=GFX_OPTS.find(o=>o[0]===(SETTINGS.gfx||"auto")),th=THEME_OPTS.find(o=>o[0]===(SETTINGS.theme||"light"));
  return k==="sound"?`${SETTINGS.sound?"On":"Off"} · voice ${MN_VOICE[SETTINGS.voice||"en"]||"English"} · vibration ${mnOn(SETTINGS.haptics)}`
    :k==="display"?`${th?th[1]:"Day"} · ${g?g[1]:"Auto"}`
    :k==="game"?`hints ${mnOn(SETTINGS.hints)} · coach cards ${mnOn(SETTINGS.coach)}`
    :`coach cards again${AN_ITCH?"":` · play counts ${anPref()}`} · the studio, version`;}
const mnFold=(k,name,body)=>`<details class="mfold" data-fold="${k}"><summary><b>${name}</b><small data-msum="${k}">${esc(mnSum(k))}</small></summary><div class="mfbody">${body}</div></details>`;
function mnSums(){document.querySelectorAll("#sheetBody [data-msum]").forEach(el=>{el.textContent=mnSum(el.dataset.msum);});}

/* Help and about's Play counts switch (anonymous play counts, app/analytics.js; 1.7.6.0). Hidden on itch.io. On is the
   default; Off is kept in brn-analytics on this phone, never in a save or a backup. */
function anBlock(){if(AN_ITCH)return"";const on=anPref()!=="off";
  return`<fieldset class="seg-f" id="anBlock"><legend>Play counts</legend><div class="seg two" role="radiogroup" aria-label="Play counts">${[[true,"On"],[false,"Off"]].map(([v,n])=>
      `<button type="button" role="radio" aria-checked="${on===v}" data-an="${v?1:0}" class="btn sm${on===v?" on":""}">${n}</button>`).join("")}</div>
    <p class="hint">Counts which parts of the game get played, so the next update fixes the right thing. No cookies, nothing that says who you are, and never your save, your codes or anything you type. <a href="https://longlight.games/privacy.html" target="_blank" rel="noopener">Privacy</a></p></fieldset>`;}

/* the settings sheet (title screen) */
function settingsSheet(){
  const g=SETTINGS.gfx||"auto",st=GFX.state==="failed"?`<p class="hint">This phone couldn't start the 3D stand, so the 2D one is used.</p>`:"";
  const onOff=(key,label,note)=>`<fieldset class="seg-f"><legend>${label}</legend><div class="seg two" role="radiogroup" aria-label="${label}">${[[true,"On"],[false,"Off"]].map(([v,n])=>
      `<button type="button" role="radio" aria-checked="${SETTINGS[key]===v}" data-set="${key}" data-v="${v}" class="btn sm${SETTINGS[key]===v?" on":""}">${n}</button>`).join("")}</div>${note}</fieldset>`;
  const th=SETTINGS.theme||"light";const vc=SETTINGS.voice||"en";
  openSheet("Settings",mnSaves()+
    mnFold("sound","Sound",onOff("sound","Sound",`<p class="hint">The motor, the countdown and the stand's relays. The speaker button on the stand mutes sound and vibration together.</p>`)+
      `<fieldset class="seg-f"><legend>Ruslan's voice</legend><div class="seg three" role="radiogroup" aria-label="Ruslan's voice">${VOICE_OPTS.map(([k,n,l])=>
        `<button type="button" role="radio" aria-checked="${k===vc}" data-voice-set="${k}"${l?` lang="${l}"`:""} class="btn sm${k===vc?" on":""}">${n}</button>`).join("")}</div>
      <p class="hint">The Range Safety Officer calls the countdown over the tannoy and reads his sign-off on each report. Needs Sound on. The voice is AI-generated.</p></fieldset>`+
      onOff("haptics","Vibration",BURN_SOUND.canBuzz()?`<p class="hint">A buzz when the motor lights and when something goes wrong.</p>`:`<p class="hint">This phone's browser doesn't let web pages vibrate (iPhones never do).</p>`))+
    mnFold("display","Display",`<fieldset class="seg-f"><legend>Theme</legend><div class="seg three" role="radiogroup" aria-label="Theme">${THEME_OPTS.map(([k,n])=>
        `<button type="button" role="radio" aria-checked="${k===th}" data-theme-set="${k}" class="btn sm${k===th?" on":""}">${n}</button>`).join("")}</div>
      <p class="hint">Night shift is the blockhouse after dark. Match phone follows your phone's dark mode.</p></fieldset>`+
      `<fieldset class="seg-f"><legend>Graphics</legend><div class="seg" role="radiogroup" aria-label="Graphics">${GFX_OPTS.map(([k,n])=>
        `<button type="button" role="radio" aria-checked="${k===g}" data-gfx="${k}" class="btn sm${k===g?" on":""}">${n}</button>`).join("")}</div>
      <p class="hint" id="gfxNote">${esc(GFX_OPTS.find(o=>o[0]===g)[2])}</p>${st}</fieldset>`)+
    mnFold("game","Game",onOff("hints","Hint notes",`<p class="hint">After ${BURN_SIM.CAREER.hintFreeAfter} misses on a job, your partner offers a free hint on the report. The Job sheet's Hint button works either way.</p>`)+
      onOff("coach","Coach cards",`<p class="hint">Short tips on your first job, each shown once.</p>`))+
    mnFold("help","Help and about",`<div class="row wrap"><button type="button" class="btn" id="coachAgain">Show the coach cards again</button></div>
      <p class="hint">Tap any underlined word on the bench or a report to read what it means.</p>${anBlock()}
      <p class="hint">Burn Rate is made by Longlight Interactive. <a href="https://longlight.games/" target="_blank" rel="noopener">The studio's site</a> lists its other games.</p>`)+
    `<footer class="mfoot"><a href="https://longlight.games/support.html" target="_blank" rel="noopener">Support Longlight</a><p>Burn Rate ${esc(VERSION)} · © 2026 Kelbo / Longlight Interactive</p></footer>`);
  const body=$("sheetBody");
  /* one fold open at a time (toggle doesn't bubble, so listen on the way down) */
  body.addEventListener("toggle",e=>{const d=e.target;if(!d.matches||!d.matches("details.mfold")||!d.open)return;
    body.querySelectorAll("details.mfold[open]").forEach(x=>{if(x!==d)x.open=false;});},true);
  body.addEventListener("click",e=>{
    const sv=e.target.closest("[data-msv]");if(sv){savesSheet(sv.dataset.msv);return;}
    const an=e.target.closest("[data-an]");
    if(an){const on=an.dataset.an==="1";anSet(on);
      body.querySelectorAll("[data-an]").forEach(x=>{const o=x===an;x.classList.toggle("on",o);x.setAttribute("aria-checked",o);});mnSums();return;}
    if(e.target.closest("#coachAgain")){SETTINGS.seen={};SETTINGS.coach=true;saveSettings();closeSheet();toast("Coach cards will show again on your first job.");return;}
    const th=e.target.closest("[data-theme-set]");
    if(th){SETTINGS.theme=th.dataset.themeSet;saveSettings();applyTheme();
      body.querySelectorAll("[data-theme-set]").forEach(x=>{const on=x===th;x.classList.toggle("on",on);x.setAttribute("aria-checked",on);});mnSums();return;}
    const vb=e.target.closest("[data-voice-set]");
    if(vb){const v=vb.dataset.voiceSet;SETTINGS.voice=v;saveSettings();BURN_SOUND.voice.lang(v);
      if(v!=="off"&&SETTINGS.sound){BURN_SOUND.unlock();voicePrep();BURN_SOUND.voice.say("armed",{pa:true});}   // a sample
      body.querySelectorAll("[data-voice-set]").forEach(x=>{const on=x===vb;x.classList.toggle("on",on);x.setAttribute("aria-checked",on);});mnSums();return;}
    const t=e.target.closest("[data-set]");
    if(t){const k=t.dataset.set,v=t.dataset.v==="true";SETTINGS[k]=v;saveSettings();BURN_SOUND.setOn(SETTINGS.sound,SETTINGS.haptics);
      if(k==="sound"&&v)BURN_SOUND.unlock();if(k==="haptics"&&v)BURN_SOUND.buzz("ignite");
      body.querySelectorAll(`[data-set="${k}"]`).forEach(x=>{const on=x===t;x.classList.toggle("on",on);x.setAttribute("aria-checked",on);});
      muteUI();mnSums();return;}
    const b=e.target.closest("[data-gfx]");if(!b)return;
    const k=b.dataset.gfx;SETTINGS.gfx=k;if(k!=="auto")delete SETTINGS.gfxAuto;saveSettings();
    body.querySelectorAll("[data-gfx]").forEach(x=>{const on=x===b;x.classList.toggle("on",on);x.setAttribute("aria-checked",on);});
    $("gfxNote").textContent=GFX_OPTS.find(o=>o[0]===k)[2];mnSums();
    if(GFX.state==="ready"){const S=BURN_VIS.s3.S;S.auto=k==="auto";S.stepped=0;if(k!=="2d")BURN_VIS.s3.tier(gfxTier());}
    else if(k!=="2d")gfxLoad();});}
/* the Saves sheet's "‹ Settings" button (shown by savesSheet) */
$("sheetPrev").addEventListener("click",settingsSheet);

/* Help, from the start screen's shared row (Saves, Settings, Help; Kelbo, 8 December 2026): how a job goes, the words
   the game uses (each opens its glossary entry) and the coach cards again. */
const HELP_WORDS=["shape","grade","exponent","curveShape","deadline","rangeFee","reputation","loadCell"];
function helpSheet(){
  openSheet("Help",`<ol class="help-steps">
      <li><b>Take a job.</b> A client sends a spec: the impulse, the thrust and how long it burns.</li>
      <li><b>Design the motor.</b> Pick the grain, nozzle, case and igniter. The blue predicted curve shows what you expect.</li>
      <li><b>Fire it on the stand.</b> The red measured curve is what the real motor did. It never quite matches.</li>
      <li><b>Read the report.</b> It says why it missed. Change the design and fire again, or deliver.</li></ol>
    <p class="hint">Tap any underlined word on the bench or a report to read what it means. A few to start with:</p>
    <div class="row wrap">${HELP_WORDS.map(k=>`<button type="button" class="btn sm" data-hg="${k}">${esc(GLOSS[k].t)}</button>`).join("")}</div>
    <div class="row wrap"><button type="button" class="btn" id="helpCoach">Show the coach cards again</button></div>`);}
document.addEventListener("click",e=>{const b=e.target.closest("#sheet [data-hg]");if(b){glossSheet(b.dataset.hg);return;}
  if(e.target.closest("#sheet #helpCoach")){SETTINGS.seen={};SETTINGS.coach=true;saveSettings();closeSheet();toast("Coach cards will show again on your first job.");}});
