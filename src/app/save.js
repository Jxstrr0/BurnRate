/* ===================== app/save.js: the save, the autosave and the three slots (plan section 11.3) =====================
   S is everything Burn Rate keeps for a player:
     S = {v, career (sim/career.js's object, plus career.designs: the bench's design per job) | null,
          free (the free bench's design) | null, freeN (free firings so far, so each one rolls new dice), lastBackup (ms),
          hutT (the conditioning hut's setting, °C), daily and dailyHist (the Daily Spec, app/daily.js), sandbox (app/sandbox.js)}
   save() writes it to "brn-save" (debounced, and at once when the page hides). The three slots "brn-slot1".."brn-slot3"
   hold copies the player saves by hand, each with savedAt. Settings stay apart in "brn-settings" (this phone only), and the
   motor library and personal bests in "brn-library" (below; shared by every save, so the slots don't copy it).
   hydrate(o) checks a save's shape and runs the migrations before it becomes S; it returns false for anything it can't
   load, and leaves S alone then. Every storage call is in try/catch; nothing outside "brn-" is ever touched. */
const SAVE_V=1,SAVE_KEY="brn-save",SLOTS=3,slotKey=i=>"brn-slot"+i;
const freshSave=()=>({v:SAVE_V,career:null,free:null,freeN:0,lastBackup:0,hutT:20,daily:null,dailyHist:{},sandbox:{designs:{},n:0}});
let S=freshSave();
/* MIGRATE[v](o) turns a version-v save into a version v+1 one. None yet: SAVE_V is 1. */
const MIGRATE={};
const isObj=o=>!!o&&typeof o==="object"&&!Array.isArray(o);
const isNum=v=>typeof v==="number"&&isFinite(v);
function snapshot(){return JSON.parse(JSON.stringify({v:SAVE_V,career:S.career,free:S.free,freeN:S.freeN|0,lastBackup:S.lastBackup||0,hutT:S.hutT,daily:S.daily,dailyHist:S.dailyHist,sandbox:S.sandbox}));}
/* is this a career object the game can run? (the shape newCareer makes) */
function careerOk(c){
  if(!isObj(c))return false;
  for(const k of["day","money","tier","rep","bunker","no","broke"])if(!isNum(c[k]))return false;
  for(const k of["stands","jobs","done"])if(!isObj(c[k]))return false;
  if(!Array.isArray(c.log)||typeof c.seed!=="string"||typeof c.name!=="string")return false;
  if("designs"in c&&!isObj(c.designs))return false;
  if("retender"in c&&!isObj(c.retender))return false;
  if("won"in c&&!isNum(c.won))return false;
  if("shots"in c&&!(isObj(c.shots)&&Object.values(c.shots).every(isNum)))return false;
  if("dropped"in c&&!(isObj(c.dropped)&&Object.values(c.dropped).every(j=>isObj(j)&&isNum(j.due)&&isNum(j.n))))return false;
  for(const id in c.jobs){const j=c.jobs[id];if(!isObj(j)||!isNum(j.due)||!isNum(j.pay)||!isNum(j.n))return false;}
  /* the stands it leases and each logbook line name things the game has (1.7.1.1): a stand that isn't one stopped the
     work orders opening, a slot that isn't one stopped the logbook, and a line's lot is how many firings its report
     replays, so it is never more than a tender's own lot */
  for(const k in c.stands)if(!ownKey(BURN_SIM.STANDS,k))return false;
  for(const e of c.log)if(!logOk(e))return false;
  return true;}
const ownKey=(o,k)=>typeof k==="string"&&Object.prototype.hasOwnProperty.call(o,k);
const logOk=e=>isObj(e)&&ownKey(BURN_SIM.SLOTS,e.slot)&&(e.lot==null||Number.isInteger(e.lot)&&e.lot>=1&&e.lot<=BURN_SIM.CAREER.lot.n);
/* the Daily Spec's state (app/daily.js): today's run and the last 60 days' best grades (s: the streak that day) */
function dailyOk(o){return o==null||isObj(o)&&/^\d{4}-\d{2}-\d{2}$/.test(o.date)&&isNum(o.n)&&isNum(o.bestN)&&typeof o.marks==="string"&&
  (o.best==null||/^[ABC]$/.test(o.best))&&isObj(o.design)&&designOk(o.design);}
function dailyHistOk(h){if(h==null)return true;if(!isObj(h))return false;
  for(const k in h){const e=h[k];if(!/^\d{4}-\d{2}-\d{2}$/.test(k)||!isObj(e)||!isNum(e.n)||e.s!=null&&!isNum(e.s)||!(e.l==null||/^[ABC]$/.test(e.l)))return false;}return true;}
function sandboxOk(o){if(o==null)return true;if(!isObj(o)||!isObj(o.designs)||!isNum(o.n))return false;
  for(const k in o.designs)if(!isObj(o.designs[k])||!designOk(o.designs[k]))return false;return true;}
/* a design holds numbers and table ids, nothing else (1.7.0.1): a number saved as text ("2" plus anything) is refused,
   because the designer writes these values into the page and into slider attributes */
const isTok=v=>typeof v==="string"&&/^[\w.-]{1,32}$/.test(v);
function partOk(p){if(!isObj(p))return false;for(const k in p){const v=p[k];if(!(isNum(v)||isTok(v)))return false;}return true;}
function designOk(d){return d==null||isObj(d)&&partOk(d.grain)&&partOk(d.case)&&partOk(d.nozzle)&&isTok(d.igniter)&&(d.airframe==null||partOk(d.airframe));}
/* ---- nothing from a save may reach the page as markup (1.7.0.1) ----
   A save, a slot or a backup code can come from anyone. cleanText(o) walks it and swaps the five characters that can
   open a tag or close an attribute (< > " ' `) for look-alikes, in every piece of text and every key, so a spot that
   forgets esc() still only ever shows words. Numbers, true/false and null pass through. It changes o and returns it;
   a save the game wrote itself comes through unchanged unless the player typed one of those characters in a name. */
const UNSAFE_CH=/[<>"'`]/g,SAFE_CH={"<":"\u2039",">":"\u203A",'"':"\u201D","'":"\u2019","`":"\u2019"};
const safeStr=s=>s.replace(UNSAFE_CH,c=>SAFE_CH[c]);
function cleanText(o){
  if(Array.isArray(o)){for(let i=0;i<o.length;i++){const v=o[i];if(typeof v==="string")o[i]=safeStr(v);else if(v&&typeof v==="object")cleanText(v);}return o;}
  if(!o||typeof o!=="object")return o;
  for(const k of Object.keys(o)){let v=o[k];
    if(typeof v==="string")v=o[k]=safeStr(v);else if(v&&typeof v==="object")cleanText(v);
    const k2=safeStr(k);if(k2!==k){delete o[k];if(k2!=="__proto__")o[k2]=v;}}
  return o;}
function hydrate(o){
  if(!isObj(o)||!isNum(o.v)||o.v>SAVE_V||o.v<1)return false;
  o=JSON.parse(JSON.stringify(o));
  for(let v=o.v;v<SAVE_V;v++){if(!MIGRATE[v])return false;o=MIGRATE[v](o);o.v=v+1;}
  cleanText(o);
  if(o.career!=null&&!careerOk(o.career))return false;
  if(!designOk(o.free)||!dailyOk(o.daily)||!dailyHistOk(o.dailyHist)||!sandboxOk(o.sandbox))return false;
  if(o.career){o.career.designs=o.career.designs||{};if(!isNum(o.career.hut))o.career.hut=0;if(!isNum(o.career.compute))o.career.compute=0;for(const k in o.career.designs)if(!designOk(o.career.designs[k]))return false;}
  S=Object.assign(freshSave(),{career:o.career||null,free:o.free||null,freeN:isNum(o.freeN)?o.freeN:0,lastBackup:isNum(o.lastBackup)?o.lastBackup:0,hutT:isNum(o.hutT)?o.hutT:20,daily:o.daily||null,dailyHist:o.dailyHist||{},sandbox:o.sandbox||{designs:{},n:0}});
  return true;}
function readKey(k){try{const j=localStorage.getItem(k);if(!j)return null;const o=JSON.parse(j);return isObj(o)?cleanText(o):null;}catch(e){return null;}}
/* what's in brn-save as text, and the text this tab last read or wrote there. When the two differ, another tab has saved
   since; when the save couldn't be read at all, savBad. Either way save() leaves it alone and asks first (savAsk), so an
   old tab never puts a career back, and an unreadable save isn't written over by the next tap (1.9.1.3). */
let savSeen=null,savBad=false,savAsked=false;
const savText=()=>{try{return localStorage.getItem(SAVE_KEY);}catch(e){return null;}};
function savHeld(){const t=savText();return t!==null&&(savBad||t!==savSeen);}
/* this tab's game is the one to keep from here on (a slot, a restored backup, or the player's answer) */
function savTake(){savSeen=savText();savBad=savAsked=false;}
function savAsk(){if(document.hidden)return;
  if(savAsked){toast(savBad?"Not saved: the save on this phone couldn't be read. See Saves.":"Not saved: the game is open in another tab.",4000);return;}
  savAsked=true;setTimeout(savSheet,0);}   // after the tap that saved is done: it may be closing a sheet of its own
function savSheet(){
  openSheet(savBad?"The save couldn't be read":"Open in another tab",savBad
    ?`<p>There is a save on this phone, but the game can't read it. It hasn't been touched, and this game isn't saved yet.</p><p>If you have a backup, restore it from Saves.</p>
      <div class="row wrap"><button type="button" class="btn pri" data-sav="saves">Saves</button><button type="button" class="btn" data-sav="keep">Replace it with this game</button></div>`
    :`<p>Burn Rate has saved from another tab since this one was opened. To keep that game safe, this tab isn't saving.</p>
      <div class="row wrap"><button type="button" class="btn pri" data-sav="load">Load the newer save</button><button type="button" class="btn" data-sav="keep">Keep this one instead</button></div>`);}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-sav]");if(!b)return;const a=b.dataset.sav;
  if(a==="load"){clearTimeout(saveT);saveT=0;location.reload();}
  else if(a==="saves")savesSheet();
  else{savTake();closeSheet();if(save(true))toast("Saved.");}});
function loadSave(){const t=savText(),o=readKey(SAVE_KEY);savSeen=t;savBad=!!t&&!(o&&hydrate(o));
  if(savBad)toast("The save on this phone couldn't be read. Restore a backup from Saves.",5000);}
let saveT=0;   // the timer of a save that is waiting, 0 when there is none
function save(now){clearTimeout(saveT);saveT=0;if(!now){saveT=setTimeout(()=>save(true),400);return true;}
  if(savHeld()){savAsk();return false;}
  try{const t=JSON.stringify(snapshot());localStorage.setItem(SAVE_KEY,t);savSeen=t;}catch(e){toast("This browser wouldn't save the game (storage full or blocked).");return false;}
  if(typeof buSaved==="function")buSaved();if(typeof ppSync==="function")ppSync();if(typeof clSoon==="function")clSoon();return true;}   // clSoon: app/cloud.js   // ppSync: app/passport.js keeps the Longlight Passport stamp
document.addEventListener("visibilitychange",()=>{if(document.hidden&&saveT)save(true);});
addEventListener("pagehide",()=>{if(saveT)save(true);});

/* ---- the motor library and personal bests (1.7, Kelbo 16 November 2026): "brn-library", this phone's, shared by every
   career, the free bench, the Sandbox and the Daily Spec.
     LIB = {v:1, motors:[{name, d (a design), des (its designation), at (ms)}],
            bests:{job id:{l (the best grade, "A" "B" or "C"), n (the fewest firings it took to deliver), at (ms)}}}
   Up to LIB_MAX motors. Backup codes carry it (app/savecode.js), and a restore merges it into this phone's rather than
   replacing it: a motor saved here is never lost to an older code. Every storage call is in try/catch. ---- */
const LIB_KEY="brn-library",LIB_MAX=12,LIB_NAME=40,LIB_DES=24;   // LIB_DES: a designation is a class letter and a number
const freshLib=()=>({v:1,motors:[],bests:{}});
let LIB=freshLib();
function libOk(o){if(!isObj(o)||o.v!==1||!Array.isArray(o.motors)||o.motors.length>LIB_MAX*2||!isObj(o.bests))return false;
  for(const m of o.motors)if(!isObj(m)||typeof m.name!=="string"||libLong(m)||!isObj(m.d)||!designOk(m.d)||!isNum(m.at))return false;
  for(const k in o.bests){const b=o.bests[k];if(!isObj(b)||!/^[ABC]$/.test(b.l)||!isNum(b.n)||b.n<1)return false;}
  return true;}
/* a motor named longer than the game ever names one (1.7.1.1). A code holding one is refused; a library that already
   took some in keeps its other motors: libTrim drops the long ones and says how many went */
const libLong=m=>isObj(m)&&(typeof m.name==="string"&&m.name.length>LIB_NAME||m.des!=null&&(typeof m.des!=="string"||m.des.length>LIB_DES));
function libTrim(o){if(!isObj(o)||!Array.isArray(o.motors))return 0;const n=o.motors.length;o.motors=o.motors.filter(m=>!libLong(m));return n-o.motors.length;}
function loadLib(){const o=readKey(LIB_KEY),cut=libTrim(o),ok=!!o&&libOk(o);LIB=ok?cleanText(o):freshLib();if(cut&&ok)saveLib();}
function saveLib(){try{localStorage.setItem(LIB_KEY,JSON.stringify(LIB));return true;}
  catch(e){toast("This browser wouldn't save your motors (storage full or blocked).");return false;}}
const gradeBetter=(a,b)=>"ABC".indexOf(a)<"ABC".indexOf(b);
/* two libraries made one: a's motors first, then b's that a doesn't have, up to LIB_MAX; each job's best grade and
   fewest firings from either */
function libMerge(a,b){const o=freshLib(),seen=new Set();
  for(const m of a.motors.concat(b.motors)){if(libLong(m))continue;const k=m.name+"|"+JSON.stringify(m.d);if(seen.has(k)||o.motors.length>=LIB_MAX)continue;seen.add(k);o.motors.push(JSON.parse(JSON.stringify(m)));}
  for(const L of[a,b])for(const id in L.bests){const x=L.bests[id],y=o.bests[id];
    o.bests[id]=y?{l:gradeBetter(x.l,y.l)?x.l:y.l,n:Math.min(x.n,y.n),at:Math.max(x.at||0,y.at||0)}:Object.assign({},x);}
  return cleanText(o);}
/* a delivery on a career job: keep the best grade and the fewest firings. Returns what's new, and the old record so an
   aborted firing can put it back (app/game.js undoFiring) */
function recordBest(id,l,n){const b=LIB.bests[id],out={first:!b,grade:!!b&&gradeBetter(l,b.l),fewer:!!b&&n<b.n,prev:b?Object.assign({},b):null,l,n};
  LIB.bests[id]={l:b&&!gradeBetter(l,b.l)?b.l:l,n:b?Math.min(b.n,n):n,at:Date.now()};saveLib();
  out.best=LIB.bests[id];return out;}
function unrecordBest(id,prev){if(prev)LIB.bests[id]=prev;else delete LIB.bests[id];saveLib();}

/* ---- the slots ---- */
function slotInfo(i){const o=readKey(slotKey(i));if(!o)return null;const c=o.career;
  return{savedAt:isNum(o.savedAt)?o.savedAt:0,text:c&&isObj(c)?`${c.name} · day ${c.day} · ${fmtCr(c.money)}`:"No career, free bench only"};}
function saveSlot(i){const o=snapshot();o.savedAt=Date.now();try{localStorage.setItem(slotKey(i),JSON.stringify(o));return true;}catch(e){return false;}}
/* the Daily Spec has nothing to do with the career, so a slot never takes this phone's back to an older day: the newer
   day's run stays, and the two histories are put together (1.9.1.3) */
function loadSlot(i){const o=readKey(slotKey(i));if(!o)return false;const was=S;if(!hydrate(o))return false;S.lastBackup=Math.max(was.lastBackup,S.lastBackup);
  if(was.daily&&!(S.daily&&S.daily.date>was.daily.date))S.daily=was.daily;
  const h=S.dailyHist;for(const k in was.dailyHist){const a=was.dailyHist[k],b=h[k];h[k]=b&&(!a.l||b.l&&gradeBetter(b.l,a.l))?b:a;}
  savTake();return save(true);}
function clearSlot(i){try{localStorage.removeItem(slotKey(i));}catch(e){}}
/* after a restore or a slot load: pick up the new S everywhere */
function applyLoaded(msg){GAME.contract=null;GAME.last=null;renderTitle();showScreen("title");if(msg)toast(msg);}
