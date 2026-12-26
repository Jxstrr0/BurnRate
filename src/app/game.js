/* ===================== app/game.js: the way from a work order to the stand (stages 3 and 4) =====================
   GAME holds what's on screen now: the mode ("career" or "free"), the contract on the bench, the firing slot picked, the
   last firing. Everything kept lives in S (app/save.js): the career (sim/career.js's object, plus career.designs, the
   bench's design for each job) or, in free mode, S.free.
   The bench's bottom bar checks the prediction against the spec and leads to the stand: pre-fire checks (does it fit,
   is the load cell rated for it, are the parts open to you), then the firing slot (dawn, noon or dusk sets the grain
   temperature; the hush house's climate plant, once leased, fires at a temperature you set) with what the firing will cost, then
   app/firing.js. In a career each firing costs a range day, the stand's
   fee and the motor's materials; a pass pays and finishes the job (sim/career.js settle).
   A flight job (contract.flight) goes to the launch rail instead: the range's launch checks too (sim/flight.js
   preLaunch), the rail's fee and the rocket's build on the bill, and sim/flight.js launch() in place of fire().
   A tier 4 tender (contract.lot) offers two buttons on the slot sheet: one development motor (costs, pays nothing) or the
   lot of five (one range day, one stand fee, five motors: sim/career.js fireLot, gradeLot). */
const GAME={mode:"free",contract:null,slot:"dusk",last:null};
/* the slots the player can pick: the climate plant only once it's leased (always on the free bench) */
const hutOpen=()=>!inCareer()||!!(S.career&&S.career.hut);
const slotChoices=()=>["dawn","noon","dusk"].concat(hutOpen()?["hut"]:[]);
/* a slot's grain temperature for the job on the bench: the climate plant fires at the contract's temperature or its setting */
const slotT=id=>BURN_SIM.slotTemp(id,GAME.contract,S.hutT);
const slotLabel=id=>id==="hut"?`Climate ${degC(slotT(id))}`:`${BURN_SIM.SLOTS[id].name} ${degC(slotT(id))}`;
const inCareer=()=>GAME.mode==="career"&&!!S.career;
/* the parts tier open on the bench: the career's in a career or the Sandbox (app/sandbox.js), none on the free bench */
const partTier=()=>(inCareer()||isSandbox())&&S.career?S.career.tier:null;
const isFlight=()=>!!(GAME.contract&&GAME.contract.flight);
const payloadKg=()=>isFlight()?GAME.contract.flight.payload:0;
const gameKey=()=>GAME.contract?GAME.contract.id:"free";
const withStand=c=>c?Object.assign({},c,{stand:BURN_SIM.STANDS[c.stand]}):null;
const startDesign=c=>clone(typeof c.start==="string"?BURN_SIM.REF_DESIGNS[c.start]:c.start);
/* "80–160 N·s", "1.8 s or less", "60% or more" */
function bandText(s){const i=BURN_SIM.SPEC_INFO[s.k],u=i.unit==="%"?"%":i.unit==="×"?"×":" "+i.unit;
  return s.lo!=null&&s.hi!=null?`${s.lo}–${s.hi}${u}`:s.hi!=null?`${s.hi}${u} or less`:`${s.lo}${u} or more`;}
/* the band alone, for the bench's bottom bar: "180–280", "1.8 or less", "180 or more" */
const bandShort=s=>s.lo!=null&&s.hi!=null?`${s.lo}–${s.hi}`:s.hi!=null?`${s.hi} or less`:`${s.lo} or more`;
/* a spec number to its usual places. band ({lo, hi}): when rounding would move the number to the other side of a limit
   ("54 N; the spec asked for 42–54"), it gets more places until the two agree */
function fmtSpec(k,v,band){const inside=x=>!band||(band.lo==null||x>=band.lo)&&(band.hi==null||x<=band.hi);
  let dp=k==="I"&&v>=100?0:BURN_SIM.SPEC_INFO[k].dp,t=(+v).toFixed(dp);
  while(dp<4&&inside(+t)!==inside(v))t=(+v).toFixed(++dp);
  return t;}
/* money: "2 500 cr", "−1 200 cr" (a thin space between thousands, a real minus sign) */
function fmtCr(v){v=Math.round(+v||0);return(v<0?"−":"")+String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g," ")+" cr";}
/* the bench's design is the saved object itself, so edits save with save() */
function setDesign(d){DZ.d=d;if(inCareer()&&GAME.contract)S.career.designs[GAME.contract.id]=d;else if(isDaily())dailyState(GAME.contract).design=d;else if(isSandbox())S.sandbox.designs[GAME.contract.id]=d;else if(!inCareer())S.free=d;save();}
function benchOpen(c,design,tGrain,predSlot){GAME.contract=c;DZ.d=design;DZ.tGrain=tGrain;DZ.predSlot=predSlot;openDesigner();}
/* open the bench on a job in hand (taking it first if it's still on the board) */
function takeContract(id){
  const car=S.career,c=BURN_SIM.contractById(id);if(!car||!c)return;
  if(!car.jobs[id]){const e=BURN_SIM.takeJob(car,id);if(e){toast(e,3600);return;}save();}
  car.designs[id]=car.designs[id]||startDesign(c);
  GAME.contract=c;benchOpen(c,car.designs[id],c.slot?slotT(c.slot):20,c.slot||"ref");}
function freeDesign(){GAME.mode="free";S.free=S.free||clone(BURN_SIM.DEFAULT_DESIGN);benchOpen(null,S.free,20,"ref");}

/* ---- the bench's bottom bar: the spec against the prediction, the predictor's temperature, the way to the stand ---- */
function drawGo(){
  const c=GAME.contract,r=DZ.res,locked=!!(c&&c.slot);
  /* the altitude chamber: the predictor works at the chamber's back-pressure, and says so */
  const st=c&&typeof c.stand==="string"?BURN_SIM.STANDS[c.stand]:null,vac=st&&st.pAmb!=null?` · ${(st.pAmb/1000).toFixed(0)} kPa`:"";
  const tl=(DZ.predSlot==="ref"?degC(20):slotLabel(DZ.predSlot))+vac;
  let checks="";
  if(c&&r&&r.ok)checks=BURN_SIM.specCheck(c.spec,benchSum(),r.motor).map(k=>`<span class="ck ${k.ok?"ok":"no"}"><i aria-hidden="true">${k.ok?"✓":"✗"}</i>${esc(k.info.short)} <b class="mono">${fmtSpec(k.k,k.v,k)}</b>${k.ok?`<span class="vh"> in spec</span>`:`<span class="vh"> out of spec, the job asks for</span><span class="mono"> → ${bandShort(k)}</span>`}</span>`).join("");
  else if(c)checks=`<span class="ck no">Can't be built</span>`;
  else checks=`<span class="ck">Free design, no client</span>`;
  $("dzGo").innerHTML=`<div class="go-l"><button type="button" class="temp mono" id="dzTemp"${locked?" disabled":""} aria-label="Predict at ${tl}${locked?" (this contract fires then)":", tap to change"}">${esc(tl)}${locked?"":" ▾"}</button>${c?`<button type="button" class="cks" id="dzCks" aria-label="The job's spec: tap to open">${checks}</button>`:`<div class="cks">${checks}</div>`}</div>
    <button type="button" class="btn pri" id="dzFire">${FIRST.on?"Fire it":c?c.flight?"To the rail":"To the stand":"Test fire"} ›</button>`;
  $("dzJob").hidden=!c;
  $("dzSite").textContent=c?(c.daily?`Daily Spec No. ${c.no} · `:isSandbox()?"Sandbox · ":"")+c.title:"Stand 3 · Design bench";}
/* this phone's personal best on a job, across every career (app/save.js): "Best A · 2 firings", or "" */
function bestText(id){const b=LIB&&LIB.bests[id];return b?`Best ${b.l} · ${b.n} firing${b.n===1?"":"s"}`:"";}
const bestLine=id=>inCareer()&&bestText(id)?`<p class="hint jb-best">Your best on this job, on this phone: <b>${esc(bestText(id).replace(/^Best /,""))}</b></p>`:"";
/* the job's work order on the bench (Kelbo, 14 November 2026): the brief, each spec band against the prediction, where
   and when it fires, and in a career the pay and the due day. The header's Job button and the bottom bar's checks open it. */
function jobSheet(){
  const c=GAME.contract;if(!c)return;const r=DZ.res,S_=BURN_SIM;
  const got=r&&r.ok?S_.specCheck(c.spec,benchSum(),r.motor):null;
  const rows=c.spec.map((s,i)=>{const k=got&&got[i],u=S_.SPEC_INFO[s.k];
    return`<tr><th scope="row">${esc(u.name)}</th><td class="mono">${esc(bandText(s))}</td><td class="mono ${k?k.ok?"good":"crit":""}">${k?`${k.ok?"✓":"✗"} ${fmtSpec(k.k,k.v,k)}<span class="vh">${k.ok?" in spec":" out of spec"}</span>`:"—"}</td></tr>`;}).join("");
  const sl=c.slot&&S_.SLOTS[c.slot],st=typeof c.stand==="string"?S_.STANDS[c.stand]:null,more=[];
  if(c.lot&&!c.daily)more.push(`Delivered as a lot: <b>${S_.CAREER.lot.n} motors, ${S_.CAREER.lot.need} must pass</b>`);
  if(sl)more.push(sl.hut?`Conditioned in the climate plant to <b class="mono">${degC(slotT(c.slot))}</b>`:`Fired at <b>${esc(sl.name.toLowerCase())}</b> <span class="mono">(${degC(slotT(c.slot))})</span>`);
  if(c.flight)more.push(`Flies from the <b>launch rail</b> with a <b class="mono">${c.flight.payload} kg</b> payload`);
  else if(st&&st.pAmb!=null)more.push(`Fires in the <b>altitude chamber</b>, at <b class="mono">${(st.pAmb/1000).toFixed(0)} kPa</b>`);
  else if(st)more.push(`On <b>${esc(st.name)}</b>`);
  const j=inCareer()&&S.career.jobs[c.id];
  if(j)more.push(`Pays <b class="mono">${fmtCr(j.pay)}</b> (×1.2 for an A) · due day ${j.due} (${esc(dueText(S.career,j))}) · ${j.n} motor${j.n===1?"":"s"} fired`);
  openSheet(c.client?c.client:"The job",`<h3 class="sign">${esc(c.title)}</h3>${c.brief?`<p>${esc(c.brief)}</p>`:""}
    <table class="dtab jb-spec"><thead><tr><th scope="col">Spec</th><th scope="col">Asks</th><th scope="col">Predicted</th></tr></thead><tbody>${rows}</tbody></table>
    ${got?`<p class="hint">Predicted at ${esc(DZ.predSlot==="ref"?degC(20):slotLabel(DZ.predSlot))}. The real motor won't match exactly.</p>`:`<p class="hint">This design can't be built yet, so there's nothing to check.</p>`}
    ${more.length?`<ul class="wo-spec">${more.map(m=>`<li>${m}</li>`).join("")}</ul>`:""}${bestLine(c.id)}${hintButton()}`);}
function cycleTemp(){
  const list=["ref"].concat(slotChoices()),i=list.indexOf(DZ.predSlot),nx=list[(i+1)%list.length];
  DZ.predSlot=nx;DZ.tGrain=nx==="ref"?20:slotT(nx);DZ.was=null;schedule(false);
  toast(nx==="ref"?"Predicting at the reference 20 °C":nx==="hut"?`Predicting at the hut's setting: ${degC(DZ.tGrain)} grain`
    :`Predicting at ${BURN_SIM.SLOTS[nx].name.toLowerCase()}: ${degC(DZ.tGrain)} grain`);}
/* the climate plant's dial in the slot sheet: −/+ one step, which also moves the bench's prediction if it's on the climate slot */
function stepHut(dir){const H=BURN_SIM.HUT;S.hutT=Math.max(H.min,Math.min(H.max,(S.hutT??20)+dir*H.step));save();
  if(DZ.predSlot==="hut"){DZ.tGrain=slotT("hut");DZ.was=null;schedule(false);}
  GAME.slot="hut";slotSheet();}

/* ---- to the stand: pre-fire checks, then the slot ---- */
function toStand(){
  const r=DZ.res;if(!r||firstFire())return;
  const fixList=list=>list.map(e=>{const c=ctlSpec(e.field);return`<li><p>${esc(e.text)}</p>${c?`<button type="button" class="btn sm" data-fix="${e.field}">Go to ${esc(c.label.toLowerCase())}</button>`:""}</li>`;}).join("");
  if(!r.ok){openSheet("Not buildable",`<p>This motor can't be built yet.</p><ul class="fixes">${fixList(r.errors)}</ul>`);return;}
  if(isDaily()){const kc=BURN_SIM.kitCheck(GAME.contract.kit,DZ.d);if(kc.length){openSheet("Not in today's kit",`<ul class="fixes">${fixList(kc)}</ul>`);return;}}
  const pf=BURN_SIM.preFire(withStand(GAME.contract),DZ.d,r.motor,{sum:r.sum,tier:partTier()});
  if(pf.length){openSheet(isFlight()?"The range won't launch it":"It won't go on the stand",`<ul class="fixes">${fixList(pf)}</ul><p class="hint"><button type="button" class="gl" data-g="loadCell">What each stand takes</button></p>`);return;}
  if(isFlight()){const pl=flightChecks().crit;if(pl.length){openSheet("The range won't launch it",`<ul class="fixes">${fixList(pl)}</ul>`);return;}}
  slotSheet();}
/* what this firing costs, and whether the bank will cover it (career only) */
function firingBill(lot){const c=GAME.contract,r=DZ.res;if(!inCareer()||!c||!r||!r.ok)return null;
  const b=BURN_SIM.firingCost(c.stand,r.motor,DZ.d,GAME.slot,!!c.flight,lot?BURN_SIM.CAREER.lot.n:1);b.ok=BURN_SIM.canAfford(S.career,b.total);return b;}
const isTender=()=>inCareer()&&!!(GAME.contract&&GAME.contract.lot);
function slotSheet(){
  const c=GAME.contract,slots=c&&c.slot?[c.slot]:slotChoices(),H=BURN_SIM.HUT,fixedT=!!(c&&c.slot);
  if(!slots.includes(GAME.slot))GAME.slot=slots[0];
  const fly=isFlight();
  const cards=slots.map(id=>{const sl=BURN_SIM.SLOTS[id],t=slotT(id),p=BURN_SIM.predict(DZ.d,BURN_SIM.standCond(c,{tGrain:t}));if(!p.ok)return"";
    const pf=fly?BURN_SIM.predictFlight(DZ.d,p.motor,p.run,payloadKg()):null,s=pf?Object.assign({},p.sum,{apogee:pf.apogee}):p.sum;
    const crit=s.warnings.filter(w=>w.sev==="crit").length,ok=c?BURN_SIM.specCheck(c.spec,s,p.motor).filter(k=>k.ok).length:null;
    return`<button type="button" class="opt${id===GAME.slot?" on":""}" data-slot="${id}" aria-pressed="${id===GAME.slot}"><b>${sl.name} · ${degC(t)}</b>${crit?`<span class="tag crit">${crit} critical</span>`:""}
      <small>${esc(sl.hut&&fixedT?"Held at the client's temperature by the climate plant.":sl.note)}</small><small class="mono">${pf?`apogee ${Math.round(pf.apogee)} m · `:""}peak ${(s.Pmax/1e6).toFixed(2)} MPa · ${pf?"":`avg ${Math.round(s.Fav)} N · `}${s.tb.toFixed(2)} s${c?` · spec ${ok}/${c.spec.length}`:""}</small></button>`;}).join("");
  const hutT=slotT("hut"),dial=slots.includes("hut")&&!fixedT?`<div class="hut-dial"><span>Cell set to <b class="mono">${degC(hutT)}</b></span>
    <button type="button" class="btn sm" data-hut="-1" aria-label="Colder"${hutT<=H.min?" disabled":""}>−</button><button type="button" class="btn sm" data-hut="1" aria-label="Warmer"${hutT>=H.max?" disabled":""}>+</button></div>`:"";
  const b=firingBill(),car=S.career,tender=isTender(),bl=tender?firingBill(true):null,LT=BURN_SIM.CAREER.lot;
  const bill=b?`<div class="bill"><p class="mono">${fly?"Launch rail":esc(BURN_SIM.STANDS[c.stand].name)} <button type="button" class="gl" data-g="rangeFee">fee</button> ${fmtCr(b.fee)}${b.air?` + rocket ${fmtCr(b.air)}`:""} + <button type="button" class="gl" data-g="buildCost">motor</button> ${fmtCr(b.build.total)} = <b>${fmtCr(b.total)}</b></p>
    ${bl?`<p class="mono">The lot: fee ${fmtCr(bl.fee)} + ${LT.n} motors ${fmtCr(bl.motors)} = <b>${fmtCr(bl.total)}</b></p>`:""}
    <p class="hint">Day ${car.day} · you have ${fmtCr(car.money)}${car.jobs[c.id]?` · due day ${car.jobs[c.id].due}`:""}. ${fly?"A lost rocket still costs.":"A failed motor still costs."}</p>
    ${b.ok?"":`<p class="sev crit">The bank won't cover it: it lends down to ${fmtCr(-BURN_SIM.CAREER.overdraft)}. Make the motor cheaper or finish another job first.</p>`}
    ${bl&&b.ok&&!bl.ok?`<p class="sev warn">The bank won't cover the whole lot yet. A development motor is still within reach.</p>`:""}</div>`:"";
  const lead=fixedT?(c.slot==="hut"?`This contract is a qualification firing: the climate plant holds the motor at ${degC(slotT("hut"))}.`
      :"This contract fires at "+BURN_SIM.SLOTS[c.slot].name.toLowerCase()+".")
    :`Pick when to ${fly?"launch":"fire"}. Nothing is heated, so it ${fly?"flies":"fires"} at the air's temperature${hutOpen()?", unless the climate plant holds it at your setting":""}.`;
  const windNote=fly?` The wind on the rail is light, but it changes every day: you'll only know it on the morning.`:"";
  openSheet(fly?"Launch slot":"Firing slot",`<p class="hint"><button type="button" class="gl" data-g="firingSlot">${fly?"Launch":"Firing"} slots</button>: ${lead} <button type="button" class="gl" data-g="grainTemp">Why the temperature matters</button>. Each line is the predictor at that temperature${fly?", with no wind":""}; the real motor won't match it exactly.${windNote}</p>
    <div class="pick">${cards}</div>${dial}${bill}${tender?`<p class="hint">A tender is delivered as a lot: ${LT.n} motors from this design on one range day, and ${LT.need} must pass. One failure still delivers at ${Math.round(LT.failPay*100)}% of the pay; two or more lose the tender for ${LT.retender} days. A development motor first shows how this design fires, but the client doesn't take it.</p>
      <button type="button" class="btn pri big wide" data-go="lot"${bl&&!bl.ok?" disabled":""}>Fire the lot of ${LT.n}</button><button type="button" class="btn big wide" data-go="1"${b&&!b.ok?" disabled":""}>Fire one development motor</button>`
    :`<button type="button" class="btn pri big wide" data-go="1"${b&&!b.ok?" disabled":""}>${fly?"Clear the range and launch":"Clear the range and fire"}</button>`}`);}
document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.take){takeContract(b.dataset.take);return;}
  if(b.id==="dzFire"){toStand();return;}
  if(b.id==="dzTemp"){cycleTemp();return;}
  if(b.id==="dzCks"||b.id==="dzJob"){jobSheet();return;}
  if(!b.closest("#sheet"))return;
  if(b.dataset.hut){stepHut(+b.dataset.hut);return;}
  if(b.dataset.slot){const was=GAME.slot;GAME.slot=b.dataset.slot;if(was!==GAME.slot&&(was==="hut"||GAME.slot==="hut")&&firingBill()){slotSheet();return;}document.querySelectorAll("#sheet [data-slot]").forEach(x=>{const on=x.dataset.slot===GAME.slot;x.classList.toggle("on",on);x.setAttribute("aria-pressed",on);});}
  else if(b.dataset.go){closeSheet();startFiring(GAME.slot,b.dataset.go==="lot");}});

/* a flight job launches the motor in its rocket; everything else fires on the stand */
/* a job's motor fires against its stand's back-pressure (sim/career.js standCond: the altitude chamber's near-vacuum) */
const shoot=(c,d,cond,seed)=>c&&c.flight?BURN_SIM.launch(d,cond,seed,{payload:c.flight.payload}):BURN_SIM.fire(d,BURN_SIM.standCond(c,cond),seed);
/* fire one motor: draw it, grade it, charge and pay (career), log it, save, then run the firing screen. undoFiring takes it
   back (an abort during the countdown): the career goes back to how it was, so the next attempt fires the same motor */
function startFiring(slot,lot){
  const c=GAME.contract,tG=slotT(slot),d=clone(DZ.d);
  if(inCareer()&&c){
    const car=S.career,job=car.jobs[c.id];if(!job){toast("This job is finished. Pick another from the work orders.");return;}
    const r=DZ.res;if(!r||!r.ok){toast("This motor can't be built.");return;}
    lot=!!(lot&&c.lot);
    const bill=BURN_SIM.firingCost(c.stand,r.motor,d,slot,!!c.flight,lot?BURN_SIM.CAREER.lot.n:1);
    if(!BURN_SIM.canAfford(car,bill.total)){toast("The bank won't cover this firing.");return;}
    const before=clone(car),n=job.n+1,seed=BURN_SIM.nextSeed(car,c.id),rate=BURN_SIM.CAREER.logRate[car.bunker]||BURN_SIM.CAREER.logRate[0];
    const fires=lot?BURN_SIM.fireLot(d,BURN_SIM.standCond(c,{tGrain:tG,logRate:rate}),seed):[shoot(c,d,{tGrain:tG,logRate:rate},seed)],f=fires[0];
    if(!f.ok){toast("This motor can't be built.");return;}
    const g=lot?BURN_SIM.gradeLot(c,fires):BURN_SIM.grade(c,f),out=BURN_SIM.settle(car,c,g,bill.total,{lot});
    const entry=BURN_SIM.logFiring(car,{day:out.day,key:c.id,n,slot,tGrain:tG,seed,rate,design:d,letter:g.pass?g.letter:null,why:g.pass?null:g.why,
      fee:bill.fee,cost:bill.total,paid:out.paid,late:out.late,lot:lot?BURN_SIM.CAREER.lot.n:undefined,fails:lot?g.fails:undefined,dev:out.dev?1:undefined});
    /* a delivery goes on this phone's personal bests (app/save.js, brn-library): the grade, and the fewest firings */
    const best=out.done?recordBest(c.id,g.letter,out.firings):null;
    save(true);
    GAME.last={f,g,c,slot,tGrain:tG,n,key:c.id,no:entry.no,design:d,bill,out,before,best,money:car.money,bunker:car.bunker,lot:lot?lotView(fires,g):null};
  }else if(isSandbox()){
    /* the Sandbox: no money, no deadline, graded (app/sandbox.js) */
    const n=(S.sandbox.n|0)+1,f=shoot(c,d,{tGrain:tG},"sandbox/"+n);if(!f.ok){toast("This motor can't be built.");return;}
    S.sandbox.n=n;save();
    GAME.last={f,g:BURN_SIM.grade(c,f),c,slot,tGrain:tG,n,key:"sandbox",no:n,design:d,bunker:1,sandbox:true};
  }else if(isDaily()){
    /* the Daily Spec: free to fire, the best grade kept (app/daily.js) */
    const before={daily:clone(dailyState(c)),hist:S.dailyHist&&S.dailyHist[c.daily]?clone(S.dailyHist[c.daily]):null};
    const n=S.daily.n+1,seed=`daily/${c.daily}/${n}`,f=BURN_SIM.fire(d,{tGrain:tG},seed);if(!f.ok){toast("This motor can't be built.");return;}
    const g=BURN_SIM.grade(c,f),st=dailyRecord(c,g);save(true);
    GAME.last={f,g,c,slot,tGrain:tG,n,key:"daily",no:n,design:d,bunker:1,daily:{before,best:st.best,bestN:st.bestN,isBest:g.pass&&st.bestN===n}};
  }else{
    const n=(S.freeN|0)+1;S.freeN=n;save();
    const f=BURN_SIM.fire(d,{tGrain:tG},"free/"+n);if(!f.ok){S.freeN=n-1;toast("This motor can't be built.");return;}
    GAME.last={f,g:null,c:null,slot,tGrain:tG,n,key:"free",no:n,design:d,bunker:1};}
  openFiring();}
function undoFiring(){const L=GAME.last;if(!L)return;
  if(L.before){const designs=S.career.designs;S.career=L.before;S.career.designs=designs;if(L.best)unrecordBest(L.c.id,L.best.prev);}
  else if(L.sandbox)S.sandbox.n=Math.max(0,(S.sandbox.n|0)-1);
  else if(L.daily){const b=L.daily.before,design=S.daily.design;S.daily=b.daily;S.daily.design=design;
    if(b.hist)S.dailyHist[b.daily.date]=b.hist;else delete S.dailyHist[b.daily.date];}
  else S.freeN=Math.max(0,(S.freeN|0)-1);
  save(true);GAME.last=null;}
/* a lot on the report: the five firings, their grades, and which one the report's details show (the first failure, or
   the first motor) */
function lotView(fires,gl){const i=gl.grades.findIndex(g=>!g.pass);return{fires,gl,sel:i<0?0:i};}
/* a logbook entry's report: the same motor, conditions and seed fire the same, so the report comes back exactly */
function replayFiring(e){
  if(!logOk(e))return;   // a slot the game has and a lot no bigger than a tender's (app/save.js, 1.7.1.1)
  const c=BURN_SIM.contractById(e.key),tG=e.tGrain??BURN_SIM.SLOTS[e.slot].tGrain,cond={tGrain:tG,logRate:e.rate};
  const fires=e.lot&&c?BURN_SIM.fireLot(e.design,BURN_SIM.standCond(c,cond),e.seed,e.lot):[shoot(c,e.design,cond,e.seed)],f=fires[0];if(!f.ok)return;
  const gl=e.lot&&c?BURN_SIM.gradeLot(c,fires):null;
  GAME.last={f,g:gl||(c?BURN_SIM.grade(c,f):null),lot:gl?lotView(fires,gl):null,c,slot:e.slot,tGrain:tG,n:e.n,key:e.key,no:e.no,design:e.design,entry:e,replay:true,bunker:e.rate>=BURN_SIM.CAREER.logRate[1]?1:0};
  openReport();}
