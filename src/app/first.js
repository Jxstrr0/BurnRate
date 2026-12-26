/* ===================== app/first.js: the coached first firing (1.9) =====================
   A new player starts at the stand, not in a form: the rocketry club's old motor (the first job, "first-light") is bolted
   down and the only button is Fire. Its case is too thin, so it bursts; the report says why; the bench shows one control,
   the throat; the second motor passes and pays. Then the startup gets its name and the work orders open.
   It is the real career throughout: the same job, stand fee, dice and money as any other firing. It runs once a phone
   (SETTINGS.seen.first in brn-settings; Settings > Show the coach cards again brings it back for the next new career),
   never with coach cards switched off, and Skip leaves it at any point with the job still in hand.
     FIRST.step: "armed" (at the stand), "fired" (a motor is burning, or its report is open), "fix" (at the bench) */
const FIRST={on:false,step:"",named:false,open:0};
const FIRST_JOB="first-light",FIRST_FIELD="nozzle.throatD",FIRST_SLOT="dusk";
const FIRST_WAIT=6000;   // ms the Fire button waits for the 3D stand before it settles for the drawing
const firstWanted=()=>SETTINGS.coach!==false&&!coachSeen("first");
/* named: the player already typed the startup's name in the New career sheet */
function firstStart(named){
  const car=S.career,c=BURN_SIM.contractById(FIRST_JOB);
  if(!c||BURN_SIM.takeJob(car,FIRST_JOB)){openBoard();return;}
  SETTINGS.seen=Object.assign({},SETTINGS.seen,{first:1});saveSettings();
  if(!named)car.unnamed=1;   // the name on the save is a made-up one until the player has been asked (firstName)
  car.designs[FIRST_JOB]=startDesign(c);save(true);
  Object.assign(FIRST,{on:true,named:!!named});GAME.contract=c;GAME.slot=FIRST_SLOT;
  DZ.d=car.designs[FIRST_JOB];BURN_SIM.normDesign(DZ.d);DZ.predSlot=FIRST_SLOT;DZ.tGrain=slotT(FIRST_SLOT);
  DZ.res=BURN_SIM.predict(DZ.d,BURN_SIM.standCond(c,{tGrain:DZ.tGrain}));
  gfxLoad();firstArm();}
/* the motor on the stand, waiting for the player to fire it. A throwaway firing dresses the screen; nothing is settled */
function firstArm(){
  FIRST.step="armed";FIRST.open=performance.now();
  GAME.last={f:BURN_SIM.fire(clone(DZ.d),{tGrain:DZ.tGrain},"armed"),c:GAME.contract,slot:FIRST_SLOT,tGrain:DZ.tGrain,key:FIRST_JOB,no:0,n:1};
  setupFiring();FR.phase="armed";$("frAbort").hidden=true;$("frFire").hidden=false;
  guide("frAct","The rocketry club left their old motor on your stand. The predictor says its thin case won't hold. Fire it and see.");
  cancelAnimationFrame(FR.raf);FR.raf=requestAnimationFrame(firstFrame);}
function firstFrame(now){
  if(FR.phase!=="armed"||$("fire").hidden)return;
  if(!FR.d3&&gfx3d()){setupFiring();FR.phase="armed";$("frAbort").hidden=true;$("frFire").hidden=false;}   // the 3D stand has just arrived
  const wait=!FR.d3&&GFX.state==="loading"&&now-FIRST.open<FIRST_WAIT,b=$("frFire");
  b.disabled=wait;b.textContent=wait?"Setting up the stand…":"Fire";
  playing3d(true);drawFiring(-1,reduced());FR.raf=requestAnimationFrame(firstFrame);}
/* the report of a coached firing: what happened in two lines, and the one way on */
function firstReport(){
  if(!FIRST.on)return;const L=GAME.last,fl=L.f.failure;
  if(L.out&&L.out.done){guide("rpBody",`The real motor (red) followed your prediction (blue), and the club paid ${fmtCr(L.out.paid)}. That's the job: predict, fire, read, fix.`,FIRST.named?"To the work orders":"Name your startup",firstEnd);return;}
  guide("rpBody",fl&&fl.key==="cato"?`The case burst. Pressure reached ${(fl.p/1e6).toFixed(2)} MPa and this tube splits at ${(L.f.limits.pBurst/1e6).toFixed(2)}. Let some pressure out and fire again.`
    :"Not this one. The report says what it missed. Change the throat and fire again.","Fix it",firstFix);}
/* the bench with one control on it */
function firstFix(){FIRST.step="fix";DZ.view="curves";document.body.classList.add("first-fix");openDesigner();goToField(FIRST_FIELD);firstBench();}
/* the line above the curves follows the motor as the slider moves */
function firstBench(){
  if(!FIRST.on||FIRST.step!=="fix"||!DZ.res)return;const r=DZ.res,w=r.ok?r.sum.warnings:[],has=k=>w.some(x=>x.key===k);
  const ok=r.ok&&BURN_SIM.specCheck(GAME.contract.spec,r.sum,r.motor).every(k=>k.ok);
  guide("dzStick",!r.ok?"That can't be built. Bring the throat back a little."
    :has("burst")||has("yield")?"Drag the throat wider. A bigger hole lets pressure out. Get the blue curve under the red line."
    :has("chuff")||has("liner")||has("pt")?"Too wide now: it burns too weakly and too long. Bring it back a little."
    :has("sf")||!ok?"Close. A little wider still, so a hot batch can't burst it."
    :`That holds, at ${(r.sum.Pmax/1e6).toFixed(1)} MPa. Fire it.`);}
/* To the stand, on the coached bench: no slot to pick, straight to the countdown. true if it fired */
function firstFire(){
  if(!FIRST.on||FIRST.step!=="fix"||!DZ.res||!DZ.res.ok)return false;
  FIRST.step="fired";document.body.classList.remove("first-fix");guideOff();startFiring(FIRST_SLOT);return true;}
/* leave the coaching where it is */
function firstOff(){if(!FIRST.on)return;FIRST.on=false;FIRST.step="";document.body.classList.remove("first-fix");guideOff();
  if(FR.phase==="armed"){FR.phase="idle";cancelAnimationFrame(FR.raf);playing3d(false);GAME.last=null;}$("frFire").hidden=true;}
/* done, or skipped: the work orders, which ask for the startup's name if nobody has yet */
function firstEnd(){firstOff();FIRST.named=false;openBoard();}
/* asked once, on the first work orders (openBoard), even when the game was closed during the coaching. Close takes the
   name in the box as well (1.9.1.3) */
function firstName(){openSheet("Name your startup",`<p>Two engineers, a van and a lease on Stand 3. It needs a name on the door.</p>
    <label class="fld"><span>Startup name</span><input type="text" id="fsName" maxlength="28" value="${esc(S.career.name)}" autocomplete="off" spellcheck="false"></label>
    <button type="button" class="btn pri big wide" id="fsGo">Open the work orders</button>`);
  const car=S.career;$("fsGo").addEventListener("click",closeSheet);
  sheetDone=()=>{if(S.career!==car)return;car.name=cleanName($("fsName").value)||car.name;delete car.unnamed;save(true);if(curScreen()==="board"){renderBoard();coachBoard();}};}

/* ---- the guide: one or two lines and at most one button, placed on the screen it talks about ---- */
function guide(host,text,btn,go){
  let g=$("guide");if(!g){g=document.createElement("div");g.id="guide";g.innerHTML=`<p aria-live="polite"></p><button type="button" class="g-skip">Skip</button><button type="button" class="btn pri big" id="guideGo"></button>`;
    g.querySelector(".g-skip").addEventListener("click",firstEnd);$("app").appendChild(g);}
  const h=$(host);if(g.parentNode!==h){host==="rpBody"?h.appendChild(g):h.insertBefore(g,h.firstChild);}
  const p=g.querySelector("p");if(p.textContent!==text)p.textContent=text;
  const b=$("guideGo");b.hidden=!btn;b.textContent=btn||"";b.onclick=go||null;g.querySelector(".g-skip").hidden=go===firstEnd;document.body.classList.add("guided");}
function guideOff(){const g=$("guide");if(g)g.remove();document.body.classList.remove("guided");}
