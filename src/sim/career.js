/* ===================== sim/career.js: the career's rules (plan sections 4 and 5) =====================
   Pure functions on a career object (the save holds it as JSON; app/save.js keeps it). Nothing random here: the board
   is the contract list in order, filtered by tier and what's done; each firing's dice come from fire()'s seed.
     car = {seed, name, day, money, tier, rep, stands:{s3:true}, bunker, jobs:{id:job}, done:{id:{letter,day,paid,times,again}},
            log:[entry], no (report counter), broke (tier restarts), hut (the hush house's climate plant owned: 1; it was the conditioning hut),
            retender:{id:day} (lost tenders, back on the board from that day),
            shots:{id:motors} (every motor ever fired for a job, however often it was taken: the dice come from it),
            dropped:{id:{taken,due,n,f}} (jobs dropped before they were delivered: taken again, they carry on from there),
            won (the day the capstone was first won), wonSeen (1 once its card has been read)}
     job = {taken, due, pay, n (motors fired), f (firings: a lot of five is one; from 1.7, for the personal bests)}
   A tier 4 tender (contract.lot) is delivered by a lot: fireLot fires CAREER.lot.n motors of one design, gradeLot judges
   them (four of five to pass; one failure cuts the pay; the lot's grade is its worst passing motor's), and settle with
   {lot:true} pays or loses the tender. A single firing on a tender is a development motor: settle with {dev:true}.
   buildCost / firingCost price a motor; slotTemp gives a slot's grain temperature; board lists the work orders on offer; takeJob, settle and buy change the career. */
const CR=v=>Math.round(v);
function newCareer(seed,name){
  return{seed:String(seed),name:String(name||"").slice(0,28)||"Saltpan Propulsion",day:1,money:CAREER.startMoney[1],tier:1,rep:0,
    stands:{s3:true},bunker:0,hut:0,compute:0,jobs:{},done:{},log:[],no:0,broke:0};}
/* a firing slot's grain temperature: the climate plant fires at the contract's temperature, or the one the player set (hutT) */
function slotTemp(slot,c,hutT){const s=SLOTS[slot]||SLOTS.dusk;if(!s.hut)return s.tGrain;
  if(c&&c.tGrain!=null)return c.tGrain;return Math.max(HUT.min,Math.min(HUT.max,hutT!=null?hutT:s.tGrain));}
/* the motor's build cost, item by item: [{k, label, cr}] and the total */
function buildCost(m,d){
  const C=CAREER,M=m.mass,P=PROPELLANTS[d.grain.prop],K=CASES[d.case.mat],L=LINERS[d.case.liner],T=THROATS[d.nozzle.mat],I=IGNITERS[d.igniter];
  const kg=v=>(v<1?(v*1000).toFixed(0)+" g":v.toFixed(2)+" kg");
  const items=[
    {k:"prop",label:`${P.name}, ${kg(M.prop)}`,cr:CR(M.prop*P.cost*C.matMul)},
    {k:"case",label:`${K.name}, ${kg(M.case)}`,cr:CR(M.case*K.cost*C.matMul)},
    {k:"liner",label:`${L.name}, ${kg(M.liner)}`,cr:CR(M.liner*L.cost*C.matMul)},
    {k:"nozzle",label:`${T.name} nozzle, ${kg(M.nozzle)}`,cr:CR(M.nozzle*T.cost*C.matMul)},
    {k:"igniter",label:I.name,cr:CR(I.cost)},
    {k:"shop",label:"Machining and closures",cr:CR(C.shopBase+C.shopPerMm*d.case.id+(d.case.closure==="bolts"?C.perBolt*d.case.bolts:0))}];
  return{items,total:items.reduce((s,x)=>s+x.cr,0)};}
function firingCost(standId,m,d,slot,launch,count){const st=STANDS[standId],b=buildCost(m,d);
  /* a launch pays the rail's fee and the rocket's build instead of the stand's fee (sim/flight.js airframeCost) */
  const fee=launch?FLIGHT.fee:st.fee,air=launch?airframeCost(d,m):0,n=Math.max(1,count|0);
  /* a tender's lot: one fee for the day, n motors' materials (the climate plant charges nothing) */
  return{fee,air,build:b,n,motors:b.total*n,total:fee+air+b.total*n};}
/* a tender's lot: n motors of one design, fired one after another from one seed (motor i rolls seed/m<i>) */
function fireLot(d,cond,seed,n){const out=[];for(let i=1;i<=(n||CAREER.lot.n);i++)out.push(fire(d,cond,seed+"/m"+i));return out;}
/* judge a lot: {pass, letter (worst passing motor's), fails, payMul, grades (one per motor)} */
function gradeLot(c,fires){const L=CAREER.lot,grades=fires.map(f=>grade(c,f)),ok=grades.filter(g=>g.pass);
  const fails=grades.length-ok.length,pass=ok.length>=L.need;
  const letter=pass?ok.map(g=>g.letter).sort().pop():"–";
  return{pass,letter,fails,payMul:pass&&fails?L.failPay:1,grades,why:pass?null:"lot"};}
/* what a job pays before the grade: a repeat order pays its share of the first fee */
const contractById=id=>CONTRACTS.find(c=>c.id===id)||null;
function basePay(car,c){const d=car.done[c.id];return CR(d&&c.repeat?c.pay*c.repeat.pay:c.pay);}
/* the work orders on offer, minus jobs in hand and finished ones (a repeat order comes back once its days have passed).
   New work at your own tier comes first, then older tiers' leftovers, each in list order; then repeat orders, the best
   paid first (late in a career, the big clients' repeats come before the club's). */
/* the capstone (contract.final) only comes on the board once every other tender has been won */
const finalOpen=car=>CONTRACTS.every(c=>!c.lot||c.final||car.done[c.id]);
const offered=(car,c)=>(c.tier||1)<=car.tier&&!car.jobs[c.id]&&(!c.final||finalOpen(car));
/* what the firing that delivers a job costs with the game's own sample motor (contract.solution): the yardstick for "could
   this job be paid for?" */
const JOB_COST={};
function jobCost(c){return JOB_COST[c.id]||(JOB_COST[c.id]=firingCost(c.stand,motorFromDesign(c.solution),c.solution,c.slot||"dusk",!!c.flight,c.lot?CAREER.lot.n:1).total);}
const payable=(car,c)=>!!c&&!!car.stands[c.stand]&&!(c.slot==="hut"&&!car.hut)&&canAfford(car,jobCost(c));
/* short: the money covers no job in hand and none of these. New work alone can fill the board right after a lease, all of
   it on the dear new stand; then the last card goes to the first older job the money does cover, so there is always a
   way on (1.9.1.3). If that job isn't back yet, waiting (nextWork) goes to the day it is. */
const short=(car,list)=>!Object.keys(car.jobs).some(id=>payable(car,contractById(id)))&&!list.some(c=>payable(car,c));
function board(car){
  const all=allOffers(car),top=all.slice(0,CAREER.boardMax);
  if(all.length>top.length&&short(car,top)){const c=all.slice(CAREER.boardMax).find(x=>payable(car,x));if(c)top[top.length-1]=c;}
  return top;}
function allOffers(car){
  const rank=c=>car.done[c.id]?2:(c.tier||1)===car.tier?0:1;
  return CONTRACTS.filter(c=>{if(!offered(car,c))return false;const d=car.done[c.id];
    if(car.retender&&car.retender[c.id]>car.day)return false;
    return!d||(c.repeat&&car.day>=d.again);}).map((c,i)=>[rank(c),i,c]).sort((a,b)=>a[0]-b[0]||(a[0]===2?b[2].pay-a[2].pay:0)||a[1]-b[1]).map(x=>x[2]);}
/* the next day something comes back on the board (a repeat order or a lost tender), or null if nothing ever will.
   An empty board offers to wait until then, free, so a player short of money for the next lease is never stuck. So does a
   board with nothing on it the money covers (boardShort): then only a job it does cover counts. */
const boardShort=car=>short(car,board(car));
function nextWork(car){let best=null;const now=board(car),need=now.length>0&&short(car,now);
  for(const c of CONTRACTS){if(!offered(car,c))continue;const d=car.done[c.id];
    if(d&&!c.repeat||need&&!payable(car,c))continue;
    const ready=Math.max(d?d.again:car.day,(car.retender&&car.retender[c.id])||0);
    if(ready>car.day&&(best===null||ready<best))best=ready;}
  return best;}
function waitForWork(car){const d=nextWork(car);if(d===null)return 0;const n=d-car.day;car.day=d;return n;}
/* the firing conditions for a job: the stand's back-pressure (the altitude chamber's near-vacuum) on top of cond.
   Every predict and fire for a job goes through this, so the bench predicts what the stand will measure. */
function standCond(c,cond){const st=c&&(typeof c.stand==="string"?STANDS[c.stand]:c.stand);return st&&st.pAmb!=null?Object.assign({},cond,{pAmb:st.pAmb}):cond;}
function canTake(car,id){
  const c=contractById(id);if(!c)return"No such work order.";
  if(car.jobs[id])return"You already have this job.";
  if(Object.keys(car.jobs).length>=CAREER.maxJobs)return`You can hold ${CAREER.maxJobs} jobs at once. Finish or drop one first.`;
  if(!car.stands[c.stand])return`This job needs ${STANDS[c.stand].name}.`;
  if(c.slot==="hut"&&!car.hut)return"This job fires at a set temperature: it needs the hush house's climate plant. Lease it from Facilities first.";
  if(!board(car).includes(c))return"That work order isn't on the board.";
  return"";}
function takeJob(car,id){const e=canTake(car,id);if(e)return e;const c=contractById(id);
  /* a job dropped before it was delivered keeps its first due day and its count (1.9.1.3) */
  const was=car.dropped&&car.dropped[id];if(was)delete car.dropped[id];
  car.jobs[id]=Object.assign({taken:car.day,due:car.day+c.days,pay:basePay(car,c),n:0,f:0},was);return"";}
function dropJob(car,id){const j=car.jobs[id];if(!j)return;
  car.dropped=car.dropped||{};car.dropped[id]={taken:j.taken,due:j.due,n:j.n,f:j.f|0};delete car.jobs[id];}
/* how many motors have ever been fired for a job, over every time it was taken (1.9.1.3: a job's own count starts again
   when it is taken again, and the dice used to start again with it). A save from before that has no count, so it comes from
   the job in hand and the logbook. */
function shotsOf(car,id){const s=car.shots&&car.shots[id];if(s>=0)return s;
  const j=car.jobs[id],d=car.done[id];let n=Math.max(j?j.n:0,d?d.times|0:0);
  for(const e of car.log)if(e.key===id)n=Math.max(n,(e.n|0)-1+(e.lot||1));
  return n;}
/* the share of the pay left on a given day: 1 on time, less each day late */
function lateShare(job,day){const late=Math.max(0,day-job.due);return{late,mul:Math.max(CAREER.lateFloor,1-CAREER.lateCut*late)};}
/* can this firing go ahead? the money may dip into the overdraft, no further */
function canAfford(car,cost){return car.money-cost>=-CAREER.overdraft;}
/* broke: not even the cheapest job on the stands you have could be paid for (jobCost, so a career can't sit just above
   the line with no job to fire and no restart, 1.9.1.3) */
function isBroke(car){return!canAfford(car,Math.min(...CONTRACTS.filter(c=>car.stands[c.stand]).map(jobCost)));}
function restartTier(car){car.money=CAREER.startMoney[car.tier]||CAREER.startMoney[1];car.jobs={};car.dropped={};car.broke++;}
/* settle one firing: charge it, then (on a contract pass) pay, earn reputation and finish the job. The day moves on.
   Returns what happened, for the report and the logbook. */
function settle(car,c,g,cost,o){
  const day=car.day,out={day,cost,paid:0,late:0,lateMul:1,gradeMul:0,rep:0,done:false,lost:false};
  o=o||{};car.money-=cost;
  if(c){const job=car.jobs[c.id];
    if(job){car.shots=Object.assign({},car.shots,{[c.id]:shotsOf(car,c.id)+(o.lot?CAREER.lot.n:1)});
      job.n+=o.lot?CAREER.lot.n:1;job.f=(job.f|0)+1;out.firings=job.f;   // f: firings on this job (a lot is one), for the personal bests
      /* a tender: a single motor is development only; a lot that fails loses the tender for now */
      if(c.lot&&!o.lot)out.dev=true;
      else if(c.lot&&g&&!g.pass){delete car.jobs[c.id];car.retender=car.retender||{};car.retender[c.id]=day+CAREER.lot.retender;out.lost=true;}
      else if(g&&g.pass){const ls=lateShare(job,day),prev=car.done[c.id];
        out.late=ls.late;out.lateMul=ls.mul;out.gradeMul=CAREER.gradePay[g.letter];
        out.lotMul=g.payMul||1;out.paid=CR(job.pay*out.gradeMul*ls.mul*out.lotMul);car.money+=out.paid;
        out.rep=prev?Math.floor(CAREER.rep[g.letter]/2):CAREER.rep[g.letter];car.rep+=out.rep;
        car.done[c.id]={letter:prev&&"ABC".indexOf(prev.letter)<"ABC".indexOf(g.letter)?prev.letter:g.letter,day,paid:out.paid,
          times:(prev?prev.times:0)+1,again:c.repeat?day+c.repeat.every:null};
        /* the capstone, won for the first time: the story's end (the board shows "The range is yours" until seen) */
        if(c.final&&!car.won){car.won=day;out.won=true;}
        delete car.jobs[c.id];out.done=true;}}}
  car.day++;
  return out;}
/* facilities: can it be bought, and buy it */
function canBuy(car,id){const f=FACILITIES[id];if(!f)return"No such facility.";
  if(owns(car,id))return"Already yours.";
  if(f.after&&!owns(car,f.after))return`Lease ${FACILITIES[f.after].name.replace(/ lease$/,"")} first.`;
  if(car.rep<f.need)return`The range wants reputation ${f.need} first (you have ${car.rep}).`;
  if(car.money<f.cost)return`It costs ${f.cost} cr; you have ${Math.max(0,car.money)} cr.`;
  return"";}
function owns(car,id){const g=FACILITIES[id].give;return g.stand?!!car.stands[g.stand]:g.bunker?car.bunker>=g.bunker:g.hut?(car.hut|0)>=g.hut:g.compute?(car.compute|0)>=g.compute:g.tier?car.tier>=g.tier:false;}
function buy(car,id){const e=canBuy(car,id);if(e)return e;const f=FACILITIES[id],g=f.give;car.money-=f.cost;
  if(g.stand)car.stands[g.stand]=true;if(g.bunker)car.bunker=Math.max(car.bunker,g.bunker);if(g.hut)car.hut=Math.max(car.hut|0,g.hut);if(g.compute)car.compute=Math.max(car.compute|0,g.compute);if(g.tier)car.tier=Math.max(car.tier,g.tier);return"";}
/* the logbook keeps what's needed to fire the same motor again for its report: the dice come from the seed */
function logFiring(car,e){car.no++;e.no=car.no;car.log.push(e);if(car.log.length>CAREER.logMax)car.log.splice(0,car.log.length-CAREER.logMax);return e;}
function fireSeed(car,key,n){return car.seed+"/"+key+"/"+n;}
/* the seed for the next motor (or lot) fired for a job: a new one every time, however often the job is taken */
function nextSeed(car,id){return fireSeed(car,id,shotsOf(car,id)+1);}
Object.assign(SIM,{finalOpen,standCond,newCareer,slotTemp,buildCost,firingCost,fireLot,gradeLot,contractById,basePay,board,boardShort,nextWork,waitForWork,canTake,takeJob,dropJob,lateShare,canAfford,isBroke,
  restartTier,settle,canBuy,owns,buy,logFiring,fireSeed,shotsOf,nextSeed});
