/* ===================== app/career.js: the title, the work orders, facilities, the logbook and saves (stage 4) =====================
   The title offers Continue (the career on this phone), New career, the Daily Spec (app/daily.js), the Sandbox (app/sandbox.js), Free design and Saves. The board shows the startup's
   day, money and reputation, the jobs in hand (with their deadlines) and the work orders on offer; facilities (the
   blockhouse instruments, the Stand 2 lease) sit under it. The logbook lists every firing; tapping one fires the same
   motor again from its seed, so its report comes back exactly. Going broke offers a restart of the tier.
   The rules are sim/career.js's; this file only draws them and saves after each change. */
const NAME_IDEAS=["Saltpan Propulsion","Two Stand Rocketry","Blockhouse Nine","Steppe Motor Works","Long Burn Ltd"];

/* ---- the title ----
   The start screen in the layout every Longlight game shares (Kelbo, 8 December 2026; each game keeps its own look):
   one big button (Continue, or Start on a first visit), this game's own extras in a grid (New career, the Daily
   Spec, the Sandbox, Free design), then the three every game has in the same order: Saves (a dot says how safe the save
   is, the same count as the Settings Saves card's badge), Settings and Help. The studio foot sits under them. */
const T_ICON={saves:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16v11H4z M5 8l2-3h10l2 3 M10 12h4"/></svg>`,
  set:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>`,
  help:`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .8-1 1.5v.3"/><circle cx="12" cy="16.8" r=".6" fill="currentColor"/></svg>`};
function renderTitle(){
  const c=S.career,n=mnPlaces(),safe=n>1?`safe in ${n} places`:"only on this phone";
  $("tActions").innerHTML=(c?`<button type="button" class="btn pri big" id="tCont"><span>Continue</span><small>${esc(c.name)} · day ${c.day} · ${fmtCr(c.money)}</small></button>`
    :`<button type="button" class="btn pri big" id="tNew"><span>Start</span><small>There is a motor on your stand. Fire it.</small></button>`)+
    `<div class="tx">${c?`<button type="button" class="btn" id="tNew"><span>New career</span><small>Asks before it replaces yours</small></button>`:""}${dailyTitleBtn()}${c?sandboxTitleBtn():""}<button type="button" class="btn" id="tFree"><span>Free design</span><small>Any motor, no client</small></button></div>
    <nav class="tshared" aria-label="Saves, settings and help">
      <button type="button" class="btn" id="tSaves" aria-label="Saves${c?`, ${safe}`:""}">${T_ICON.saves}Saves${c?`<i class="sdot${n>1?"":" warn"}" aria-hidden="true"></i>`:""}</button>
      <button type="button" class="btn" id="tSet">${T_ICON.set}Settings</button>
      <button type="button" class="btn" id="tHelp">${T_ICON.help}Help</button>
    </nav>`;}
function initTitle(){
  $("tActions").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
    if(b.id==="tCont"){GAME.mode="career";openBoard();}
    else if(b.id==="tNew"){if(!S.career&&firstWanted()){signCareer(NAME_IDEAS[Math.floor(Math.random()*NAME_IDEAS.length)]);firstStart();}else newCareerSheet();}
    else if(b.id==="tFree")freeDesign();
    else if(b.id==="tDaily")openDaily();
    else if(b.id==="tSbx")sandboxSheet();
    else if(b.id==="tSaves")savesSheet();
    else if(b.id==="tSet")settingsSheet();
    else if(b.id==="tHelp")helpSheet();});}
const cleanName=s=>s.replace(/[\u0000-\u001f<>]/g,"").trim();
function signCareer(name){
  const seed=Date.now().toString(36)+Math.floor(Math.random()*1e9).toString(36);   // the career's dice: a fresh seed per career
  S.career=BURN_SIM.newCareer(seed,name);S.career.designs={};save(true);GAME.mode="career";}
/* a phone's very first career skips this sheet: app/first.js starts at the stand and asks for the name after the first pass */
function newCareerSheet(){
  const has=!!S.career,idea=NAME_IDEAS[Math.floor(Math.random()*NAME_IDEAS.length)];
  openSheet("New career",`<p>Two engineers, a van, a laptop and a lease on Stand 3 at Aqsor Range, the old state programme's Site 41 on the salt flat of the Altyn Steppe Republic.</p>
    <label class="fld"><span>Name your startup</span><input type="text" id="ncName" maxlength="28" value="${esc(idea)}" autocomplete="off" spellcheck="false"></label>
    <p class="hint">You start with ${fmtCr(BURN_SIM.CAREER.startMoney[1])}. Every firing costs a range day, the stand's fee and the motor's materials. A pass pays; a failure only teaches.</p>
    ${has?`<p class="sev warn"><b>This replaces the career on this phone</b> (${esc(S.career.name)}, day ${S.career.day}). Put it in a save slot first if you want to keep it.</p>`:""}
    <button type="button" class="btn pri big wide" id="ncGo">Sign the lease</button>`);
  $("ncGo").addEventListener("click",()=>{
    const name=cleanName($("ncName").value)||idea;signCareer(name);
    closeSheet();renderTitle();if(firstWanted()){firstStart(true);return;}openBoard();toast(`${name} signs the lease on Stand 3.`);});}

/* ---- the board ---- */
function openBoard(){GAME.contract=null;renderBoard();showScreen("board");buRemind();if(S.career&&S.career.unnamed)firstName();else coachBoard();}
function dueText(car,job){const left=job.due-car.day;
  if(left>1)return`${left} range days left`;if(left===1)return"due tomorrow";if(left===0)return"due today";
  const ls=BURN_SIM.lateShare(job,car.day);return`${ls.late} day${ls.late>1?"s":""} late · pay ${Math.round(ls.mul*100)}%`;}
function specList(c,o){const sl=c.slot&&BURN_SIM.SLOTS[c.slot],tG=sl&&BURN_SIM.slotTemp(c.slot,c,20);
  return`<ul class="wo-spec">${c.lot&&!(o&&o.practice)?`<li><button type="button" class="gl" data-g="lotTest">Delivered as a lot</button> <b>${BURN_SIM.CAREER.lot.n} motors, ${BURN_SIM.CAREER.lot.need} must pass</b></li>`:""}${c.spec.map(s=>`<li><button type="button" class="gl" data-g="${BURN_SIM.SPEC_INFO[s.k].gloss||"impulse"}">${esc(BURN_SIM.SPEC_INFO[s.k].name)}</button> <b class="mono">${esc(bandText(s))}</b></li>`).join("")}
    ${sl?sl.hut?`<li>Conditioned in the climate plant to <b class="mono">${degC(tG)}</b></li>`:`<li>Fired at <b>${sl.name.toLowerCase()}</b> <span class="mono">(${degC(tG)})</span></li>`:""}
    ${c.flight?`<li>Flies from the <b>launch rail</b> with a <b class="mono">${c.flight.payload} kg</b> payload</li>`:BURN_SIM.STANDS[c.stand].pAmb!=null?`<li>Fires in the <button type="button" class="gl" data-g="altChamber">altitude chamber</button>, at <b class="mono">${(BURN_SIM.STANDS[c.stand].pAmb/1000).toFixed(0)} kPa</b></li>`:c.stand!=="s3"?`<li>On <b>${esc(BURN_SIM.STANDS[c.stand].name)}</b></li>`:""}</ul>`;}
/* an empty board can skip ahead, free, to the day the next repeat order comes back (Kelbo, 13 November 2026). short: the
   board has work, but none the money covers */
function waitCard(car,held,short){const d=BURN_SIM.nextWork(car);if(d===null)return"";const n=d-car.day;
  return`${short?`<p>You can't pay for any of these yet. A smaller job is on its way back.</p>`:""}<div class="row"><button type="button" class="btn" id="bdWait">Wait for orders · ${n} day${n>1?"s":""}</button></div>
    <p class="hint">Repeat orders come back on day ${d}. Waiting costs nothing${held?", but the jobs in hand keep their due days":""}.</p>`;}
/* what an empty board suggests next, by how far the career has come */
function emptyHint(car){const S_=BURN_SIM;
  if(car.tier<2)return"Build your reputation and lease Stand 2 for bigger work.";
  if(car.tier<3)return"Build your reputation and lease Stand 1 for the big boosters.";
  if(car.tier<4)return"Build your reputation and join the range tender register for the booster tenders.";
  if(!car.stands.s0)return"Lease the altitude chamber from Facilities for upper-stage work.";
  if(!car.won&&!S_.finalOpen(car))return"Win every tender and Altyn's orbital lot comes up.";
  return"Repeat orders come back as the days pass.";}
/* the capstone won: the career's numbers, once (career.wonSeen), then back to work (plan section 0, 13 November 2026) */
function wonCard(car){const C=BURN_SIM.CONTRACTS,done=C.filter(c=>car.done[c.id]),A=done.filter(c=>car.done[c.id].letter==="A").length;
  const lots=done.filter(c=>c.lot).length,all=C.filter(c=>c.lot).length;
  return`<section class="card won"><h3 class="sign">The range is yours</h3>
    <p>Ruslan Abenov signs the orbital lot's report and pins the five traces on the blockhouse wall. The old programme never finished this job. ${esc(car.name)} did, on day ${car.won}.</p>
    <dl class="bd-nums"><div><dt>Days</dt><dd class="mono">${car.won}</dd></div><div><dt>Firings</dt><dd class="mono">${car.no}</dd></div>
    <div><dt>Jobs done</dt><dd class="mono">${done.length}/${C.length}</dd></div><div><dt>A grades</dt><dd class="mono">${A}</dd></div>
    <div><dt>Tenders</dt><dd class="mono">${lots}/${all}</dd></div><div><dt>Reputation</dt><dd class="mono">${car.rep}</dd></div></dl>
    <p class="hint">The range stays open: the clients keep sending repeat orders, and the stands are yours to use.</p>
    <div class="row"><button type="button" class="btn pri" id="bdWon">Back to work</button></div></section>`;}
/* this phone's personal best on a job, across every career (app/save.js, game.js bestText) */
const bestBadge=id=>{const t=bestText(id);return t?` · <span class="best">${esc(t)}</span>`:"";};
function renderBoard(){
  const car=S.career;if(!car){$("bdList").innerHTML="";return;}
  if(gfx3d())for(const k in car.stands)if(car.stands[k])gfxStand(k);   // the 3D places of the stands you lease (app/gfx.js)
  const S_=BURN_SIM,jobs=Object.keys(car.jobs),offers=S_.board(car),broke=S_.isBroke(car);
  const stands=Object.keys(S_.STANDS).filter(k=>car.stands[k]).map(k=>S_.STANDS[k].name).join(" · ");
  $("bdSite").textContent=`Aqsor Range · ${stands}`;
  let h=`<section class="card bd-status"><div class="bd-who"><b class="sign">${esc(car.name)}</b><span class="hint">Tier ${car.tier}</span></div>
    <dl class="bd-nums"><div><dt>Day</dt><dd class="mono">${car.day}</dd></div><div><dt>Money</dt><dd class="mono ${car.money<0?"crit":""}">${fmtCr(car.money)}</dd></div>
    <div><dt><button type="button" class="gl" data-g="reputation">Reputation</button></dt><dd class="mono">${car.rep}</dd></div></dl>
    <div class="row"><button type="button" class="btn sm" id="bdLog">Logbook</button><button type="button" class="btn sm" id="bdFac">Facilities</button><button type="button" class="btn sm" id="bdSaves">Saves</button></div>${nextLease(car)}</section>`;
  if(car.won&&!car.wonSeen)h+=wonCard(car);
  if(broke)h+=`<section class="card broke"><h3 class="sign">Out of money</h3><p>The bank has stopped lending: not even the smallest job on your stand can be paid for. Restart tier ${car.tier} with ${fmtCr(S_.CAREER.startMoney[car.tier])} (your jobs in hand are dropped; reputation, facilities and finished work stay), or start a new career.</p>
    <div class="row"><button type="button" class="btn pri" id="bdRestart">Restart tier ${car.tier}</button><button type="button" class="btn" id="bdNew">New career</button></div></section>`;
  h+=`<h3 class="bd-h">Jobs in hand <span class="hint">${jobs.length} of ${S_.CAREER.maxJobs}</span></h3>`;
  h+=jobs.length?jobs.map(id=>{const c=S_.contractById(id),j=car.jobs[id],late=car.day>j.due;
    return`<article class="wo card job"><header><span class="site">${esc(c.client)}</span><span class="tag ${late?"crit":""}">${esc(dueText(car,j))}</span></header>
      <h3>${esc(c.title)}</h3>${specList(c)}
      <p class="hint mono">Pays ${fmtCr(j.pay)} (×1.2 for an A) · <button type="button" class="gl" data-g="deadline">due day ${j.due}</button> · ${j.n} motor${j.n===1?"":"s"} fired${bestBadge(id)}</p>
      <div class="row"><button type="button" class="btn pri" data-take="${id}">To the bench</button><button type="button" class="btn sm" data-drop="${id}">Drop</button></div></article>`;}).join("")
    :`<p class="hint">No jobs in hand. Take one from the board below.</p>`;
  h+=`<h3 class="bd-h">On the board</h3>`;
  h+=offers.length?offers.map(c=>{const why=S_.canTake(car,c.id),rep=car.done[c.id],was=car.dropped&&car.dropped[c.id];
    return`<article class="wo card"><header><span class="site">${esc(c.client)}</span>${rep?`<span class="tag">Repeat order</span>`:c.tier>1?`<span class="tag">Tier ${c.tier}</span>`:""}</header>
      <h3>${esc(c.title)}</h3><p>${esc(c.brief)}</p>${specList(c)}
      <p class="hint mono">Pays ${fmtCr(S_.basePay(car,c))} · ${was?`you dropped this one: ${esc(dueText(car,was))}`:`${c.days} range days to deliver`}${bestBadge(c.id)}</p>
      <div class="row"><button type="button" class="btn" data-take="${c.id}"${why?" disabled":""}>Take the job</button>${why?`<span class="hint">${esc(why)}</span>`:""}</div></article>`;}).join("")+(S_.boardShort(car)?waitCard(car,jobs.length,true):"")
    :`<p class="hint">Nothing new on the board today. ${emptyHint(car)}</p>${waitCard(car,jobs.length)}`;
  $("bdList").innerHTML=h;}
function initBoard(){
  $("bdBack").addEventListener("click",()=>{renderTitle();showScreen("title");});
  $("bdList").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const car=S.career;
    if(b.id==="bdLog")openLogbook();else if(b.id==="bdFac")facilitiesSheet();else if(b.id==="bdSaves")savesSheet();
    else if(b.id==="bdRestart"){BURN_SIM.restartTier(car);save(true);renderBoard();toast(`Tier ${car.tier} restarted with ${fmtCr(car.money)}.`);}
    else if(b.id==="bdNew")newCareerSheet();
    else if(b.id==="bdWon"){car.wonSeen=1;save(true);renderBoard();}
    else if(b.id==="bdWait"){const n=BURN_SIM.waitForWork(car);save(true);renderBoard();toast(`${n} day${n>1?"s":""} on: day ${car.day}. New orders are on the board.`);}
    else if(b.dataset.drop){const c=BURN_SIM.contractById(b.dataset.drop);
      if(confirm(`Drop "${c.title}"? It goes back on the board; the money spent on it is gone, and its deadline keeps running.`)){BURN_SIM.dropJob(car,c.id);save(true);renderBoard();}}});
  $("lgBack").addEventListener("click",openBoard);
  $("lgList").addEventListener("click",e=>{const b=e.target.closest("[data-log]");if(!b)return;const en=S.career.log.find(x=>x.no===+b.dataset.log);if(en)replayFiring(en);});}

/* the next tier's lease, under the numbers it needs, so the reputation has something to be for ("" once every tier is open) */
function nextLease(car){
  const F=BURN_SIM.FACILITIES,id=Object.keys(F).find(k=>F[k].give.tier&&!BURN_SIM.owns(car,k));if(!id)return"";
  const f=F[id],ready=!BURN_SIM.canBuy(car,id);
  return`<p class="hint">${ready?`You can afford the <b>${esc(f.name)}</b> now. It's under Facilities.`
    :`Next: the <b>${esc(f.name)}</b>, for reputation ${f.need} and ${fmtCr(f.cost).replace(/ /g,"\u00a0")}. It opens tier ${f.give.tier} jobs and parts.`}</p>`;}

/* ---- facilities ---- */
function facilitiesSheet(){
  const car=S.career,F=BURN_SIM.FACILITIES;
  openSheet("Facilities",`<p class="hint">Leases and kit from the Range Authority. Each needs a reputation the range trusts and the money up front.</p>`+
    Object.keys(F).map(id=>{const f=F[id],own=BURN_SIM.owns(car,id),why=own?"":BURN_SIM.canBuy(car,id);
      return`<article class="card fac"><h3>${esc(f.name)}</h3><p>${esc(f.note)}</p><p class="hint mono">${fmtCr(f.cost)} · needs reputation ${f.need}</p>
        ${own?`<span class="stamp pass">Yours</span>`:`<button type="button" class="btn" data-buy="${id}"${why?" disabled":""}>Buy</button>${why?` <span class="hint">${esc(why)}</span>`:""}`}</article>`;}).join(""));}
document.addEventListener("click",e=>{const b=e.target.closest("#sheet [data-buy]");if(!b)return;const car=S.career,id=b.dataset.buy;
  const err=BURN_SIM.buy(car,id);if(err){toast(err);return;}save(true);BURN_SOUND.stamp();BURN_SOUND.win("A");BURN_SOUND.buzz("stamp");closeSheet();renderBoard();
  const g=BURN_SIM.FACILITIES[id].give;
  toast(g.stand?`${BURN_SIM.STANDS[g.stand].name} is yours${g.tier?`: tier ${g.tier} parts and work are open.`:`: its work is open on the board.`}`
    :g.hut?"The climate plant is yours: pick Climate as the firing slot and set the temperature."
    :g.compute?"The computing room is yours: the bench's Scatter button fires 40 virtual motors with the real dice.":`${BURN_SIM.FACILITIES[id].name}: installed.`,3600);});

/* ---- the logbook ---- */
function openLogbook(){
  const car=S.career,L=car.log.slice().reverse();
  $("lgList").innerHTML=L.length?L.map(e=>{const c=BURN_SIM.contractById(e.key),res=e.letter?`${e.lot?"Lot":"Pass"} ${e.letter}`:(STAMP[e.why]||"Fail");
    return`<button type="button" class="lg-row" data-log="${e.no}"><span class="mono lg-no">41-${String(e.no).padStart(3,"0")}</span>
      <span class="lg-mid"><b>${esc(c?c.title:e.key)}</b><small>Day ${e.day} · ${esc(BURN_SIM.SLOTS[e.slot].name.toLowerCase())}${e.tGrain!=null?" "+degC(e.tGrain):""} · ${e.lot?`lot of ${e.lot}${e.fails?`, ${e.fails} failed`:""}`:`${c&&c.flight?"launch":"motor"} ${e.n}${e.dev?" (development)":""}`}</small></span>
      <span class="lg-end"><span class="stamp ${e.letter?"pass":"fail"}">${esc(res)}</span><small class="mono">${e.paid?"+"+fmtCr(e.paid):"−"+fmtCr(e.cost)}</small></span></button>`;}).join("")
    :`<p class="hint">No firings yet. Every motor you fire is written up here, and you can read its report again.</p>`;
  showScreen("logbook");}

/* ---- saves: three slots, backups. part ("code" or "cloud", from the Saves card in Settings, app/menu.js) scrolls to that part;
   the header's "‹ Settings" button goes back to Settings ---- */
function savesSheet(part){
  const when=t=>t?new Date(t).toLocaleString("en-GB",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}):"";
  const rows=[];for(let i=1;i<=SLOTS;i++){const s=slotInfo(i);
    rows.push(`<li class="slot"><div><b>Slot ${i}</b><small>${s?esc(s.text)+(s.savedAt?" · "+when(s.savedAt):""):"empty"}</small></div>
      <div class="row"><button type="button" class="btn sm" data-slot-save="${i}">Save here</button>${s?`<button type="button" class="btn sm" data-slot-load="${i}">Load</button><button type="button" class="btn sm" data-slot-clear="${i}">Clear</button>`:""}</div></li>`);}
  openSheet("Saves and backups",`<h3>On this phone</h3><p class="hint">The game saves itself as you play. A slot keeps an extra copy.</p><ul class="slots">${rows.join("")}</ul>
    <p class="hint" data-bk-store hidden></p>
    <h3 id="svCode">Backup code</h3><p class="hint">One code holds your whole game. Keep it in your notes and paste it into Restore on any phone.</p>
    <div class="row wrap"><button type="button" class="btn pri" data-bu="backup">Back up</button><button type="button" class="btn" data-bu="restore">Restore</button></div>
    <div class="row wrap"><button type="button" class="btn" data-bu="file">Save backup file</button><button type="button" class="btn" data-bu="load">Load backup file</button></div>
    <h3 id="svCloud">Cloud backup</h3><div class="clblock">${clHtml()}</div>
${ppSupported()?`
    <h3>Longlight Passport</h3><div class="row wrap"><button type="button" class="btn" id="ppAdd" style="border-color:#D97757">Add to Longlight Passport</button></div>
    <p class="hint">Puts your best numbers (contracts delivered, A grades, tier) on the Longlight Passport with the studio's other games. Opens longlight.games in a new tab.</p>`:""}`);
  buStoreLine();const pp=$("ppAdd");if(pp)pp.addEventListener("click",ppOpen);$("sheetPrev").hidden=false;
  const to=part==="code"?$("svCode"):part==="cloud"?$("svCloud"):null;if(to)$("sheetBody").scrollTop=Math.max(0,to.offsetTop-8);}   // app/passport.js
document.addEventListener("click",e=>{const b=e.target.closest("#sheet button");if(!b)return;const d=b.dataset;
  if(d.slotSave){const i=+d.slotSave;if(slotInfo(i)&&!confirm(`Overwrite slot ${i}?`))return;
    if(saveSlot(i)){toast(`Saved to slot ${i}`);savesSheet();}else toast("This browser wouldn't save (storage full or blocked).");}
  else if(d.slotLoad){const i=+d.slotLoad;if(!confirm(`Load slot ${i}? It replaces the game you're playing now${S.career?` (${S.career.name}, day ${S.career.day})`:""}.`))return;
    if(loadSlot(i)){closeSheet();applyLoaded(`Slot ${i} loaded`);}else toast("That slot couldn't be read.");}
  else if(d.slotClear){const i=+d.slotClear;if(confirm(`Clear slot ${i}?`)){clearSlot(i);savesSheet();}}});
