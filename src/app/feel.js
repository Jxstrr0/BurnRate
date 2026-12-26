/* ===================== app/feel.js: how the big moments feel (1.9) =====================
   Looks, sound, touch and timing on the firing screen only: nothing here changes a firing, a grade or the money, which
   are all settled before the countdown starts. app/firing.js calls in once a frame.
     flKick / flShake   the view jolts at ignition, at a burst and when the stamp lands, and trembles with the thrust
     flLoad             the pressure gauge as a share of the case's burst rating, with a heartbeat when it gets close
     flSpec, flReveal   the client's spec under the gauges: each line gets its tick or cross after the burn, then the
                        stamp lands on the stand with the pay
   With reduced motion there is no jolt and no wait: the checks and the stamp are simply there. */
const FEEL={
  kick:{ignite:[1.5,6],cato:15,eject:9,burnthrough:6,lost:12,stamp:4},   // pixels; ignition goes from the smallest motor to the biggest
  fade:6,                      // how fast a jolt dies away, per second
  tremble:2.4,rough:3,         // pixels of shake at full thrust on the biggest motor, and from a jumpy pressure trace
  warn:0.7,crit:0.85,          // share of the burst rating where the gauge turns amber, then red
  heart:[0.8,0.42],            // seconds between heartbeats at warn, and at the rating itself
  first:0.4,step:0.28,         // after burnout: seconds to the first check, and between checks
  stamp:0.4,boom:0.8};         // seconds from the last check, or from a burst, to the stamp
const FL={kick:0,at:0,beat:0,rows:[],shown:0,from:0,stamped:false,armed:""};
/* a motor's size, 0 to 1 on a log scale: the same yardstick as the roar's */
const flSize=()=>Math.max(0,Math.min(1,(Math.log10(FR.fPk)-1.3)/3.2));
function flKick(key,k){if(reduced())return;const v=FEEL.kick[key];FL.kick=Math.max(FL.kick,(Array.isArray(v)?v[0]+(v[1]-v[0])*flSize():v)*(k||1));}
/* once a frame: move the stand's picture by what is left of the jolt plus the motor's own tremble */
function flShake(now,share,rough){
  const dt=Math.min(0.1,Math.max(0,(now-FL.at)/1000)),cv=FR.d3?$("frStand3"):$("frStand");FL.at=now;FL.kick*=Math.exp(-FEEL.fade*dt);
  const a=reduced()?0:FL.kick+(share>0.02?FEEL.tremble*share*flSize()+FEEL.rough*rough:0);
  cv.style.transform=a<0.2?"":`translate(${((Math.random()*2-1)*a).toFixed(1)}px,${((Math.random()*2-1)*a).toFixed(1)}px) scale(${(1+a*0.006).toFixed(3)})`;}
/* the pressure gauge against the case's burst rating (a launch's first gauge is its height, so it has none) */
function flLoad(now,p,limit){
  const box=$("frP").parentNode,k=limit>0?p/limit:0,on=k>0.02;
  box.style.setProperty("--load",Math.min(1,k).toFixed(3));box.classList.toggle("warn",k>=FEEL.warn&&k<FEEL.crit);box.classList.toggle("crit",k>=FEEL.crit);
  if(!(GAME.last&&GAME.last.f.flight))$("frPL").textContent=on?`${Math.min(999,Math.round(k*100))}% of burst`:"Pressure";
  if(k>=FEEL.warn&&k<1&&now>=FL.beat){const u=(k-FEEL.warn)/(1-FEEL.warn);
    FL.beat=now+1000*(FEEL.heart[0]+(FEEL.heart[1]-FEEL.heart[0])*u);BURN_SOUND.heart(u);if(k>=FEEL.crit)BURN_SOUND.buzz("heart");}}
/* the countdown number lands: a pop, a thump and a tap on the phone */
function flCount(){const e=$("frCount");e.classList.remove("pop");void e.offsetWidth;e.classList.add("pop");BURN_SOUND.thump();BURN_SOUND.buzz("tick");}

/* ---- the result ---- */
/* what the firing is checked on: the client's spec, or a lot's five motors */
function flRows(L){
  if(L.lot)return L.lot.gl.grades.map((g,i)=>({name:`Motor ${i+1}`,ask:"",got:g.pass?g.letter:"",ok:g.pass}));
  if(!L.c)return[];
  const ks=L.g&&L.g.checks&&L.g.checks.length?L.g.checks:BURN_SIM.specCheck(L.c.spec,L.f.meas.sum,L.f.motor);
  return ks.map(k=>({name:ks.length<3?k.info.name:k.info.short,ask:bandText(k),got:fmtSpec(k.k,k.v,k)+(k.info.unit==="%"||k.info.unit==="×"?"":" ")+k.info.unit,ok:k.ok}));}
/* a new firing: the spec listed, nothing checked, no stamp */
function flSpec(L){
  Object.assign(FL,{kick:0,at:performance.now(),beat:0,rows:flRows(L),shown:0,from:0,stamped:false});
  const e=$("frChecks");e.hidden=!FL.rows.length;
  e.innerHTML=FL.rows.map(r=>`<li><i aria-hidden="true">○</i><b>${esc(r.name)}</b> <span class="mono">${esc(r.ask)}</span></li>`).join("");
  $("frStamp").hidden=true;$("frStand").style.transform=$("frStand3").style.transform="";}
function flRow(i){const r=FL.rows[i],li=$("frChecks").children[i];if(!r||!li)return;
  li.className=r.ok?"ok":"no";li.firstChild.textContent=r.ok?"✓":"✗";li.lastChild.textContent=r.got;}
/* now: the frame's time; all: show everything at once and in silence (reduced motion, or the player moved on) */
function flReveal(now,all){
  const L=GAME.last,fl=L.f.failure,burst=!L.lot&&fl&&(fl.destructive||fl.key==="hangfire");   // a burst motor measured nothing worth checking
  if(!FL.from)FL.from=now;const s=(now-FL.from)/1000,n=burst?0:FL.rows.length;
  while(FL.shown<n&&(all||s>=FEEL.first+FL.shown*FEEL.step)){const r=FL.rows[FL.shown];flRow(FL.shown);
    if(!all){r.ok?BURN_SOUND.tick(FL.shown):BURN_SOUND.miss();BURN_SOUND.buzz("tick");}FL.shown++;}
  if(!FL.stamped&&(all||s>=(burst?FEEL.boom:FEEL.first+Math.max(0,n-1)*FEEL.step+FEEL.stamp))){
    FL.stamped=true;const st=stampOf(L),e=$("frStamp"),paid=L.out&&L.out.paid?`+${fmtCr(L.out.paid)}`:"";
    e.innerHTML=`<span class="stamp big ${st.pass?"pass":"fail"}"${st.text.length>14?` style="font-size:1.4rem"`:""}>${esc(st.text)}</span>${paid?`<b class="mono">${paid}</b>`:""}`;e.hidden=false;e.classList.toggle("land",!all);
    if(!all){flKick("stamp");BURN_SOUND.stamp();BURN_SOUND.buzz("stamp");
      if(st.pass)BURN_SOUND.win(L.lot?L.lot.gl.letter:L.g?L.g.letter:"C");else if(!burst)BURN_SOUND.lose();}}}
