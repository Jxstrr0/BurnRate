
/* ===================== CLOUD BACKUP (1.7.3.0) =====================
   A copy of the backup code (app/savecode.js, the same BRN1: text Back up gives) kept online, so a career survives a lost
   phone or a cleared browser. Off until the player switches it on (Saves and backups, from the title). Adapted from
   Scrapline src/app/cloud.js (8 December 2026).
   Server: Longlight's cloud saves Worker at saves.longlight.games (source and tests in Jxstrr0/Kelbo.Website,
   .github/worker/saves.js). PUT /v1/burnrate/<cloud code> with {savedAt, code}; GET the same address brings it back.
   The cloud code: 16 letters and numbers made on this phone (about 79 bits, so nobody can guess one). It is the only key
   to the copy, so it lives in its own key, "brn-cloud" = {code, on, last, fp}, on this phone only, like the Passport
   stamp: never in a backup code, a slot or the save (so not in buMake/buWrite), and never sent in a body.
   Sending: save() (app/state.js) calls clSoon(); the copy goes up once things go quiet (CL_WAIT), never during a firing, and not at all when nothing changed since the last copy (fp, a fingerprint of the backup without its
   time). When the page is hidden a pending copy goes with keepalive if it is small enough to.
   Two phones on one code (1.9.1.3, the same as PEW's): the copy holds one game, and the last phone to send used to win, so an old
   phone could put day 10 back over day 60. Now a send looks first (clLook). When the copy up there isn't the one this phone last
   sent (its fingerprint matches neither fp nor tryFp, a send whose answer never came), nothing goes up: clErr is "newer" and the
   block shows both games with Get that game and Keep this one. A send as the page closes can't wait for an answer, so it only
   goes if a look in the last five minutes (CL_LOOKED) was fine. A look stops counting when one fails, and when the page has
   been put away and comes back (another phone may have played since); whatever still waits then goes the usual way, with a
   look first (1.9.1.4).
   Two phones sending in the same moment (1.9.1.5): every send says which copy it means to replace, `over`: the service's own
   receivedAt from the last look or send (clOver), or 0 for "there was none". If another copy got there first the service
   writes nothing and answers 409. Then this looks again, and the rules above decide. tryFp holds the last few sends whose
   answer never came, newest first, and clKin adds what another tab of this phone sent, so its own copies never look like
   another phone's. An answer with no receivedAt in it (a very old copy) means the next send goes without `over`.
   Restoring: the code typed on another phone fetches the copy, which then goes through the Restore sheet like a pasted
   code: every check (buRead, cleanText, hydrate) and the same confirm. Only then does this phone take on
   the cloud code and back up to it.
   UI: clHtml() is the Cloud backup block in the Saves sheet; every part carries a data-cl-* attribute, read by one
   clRender() and one click handler. Tests: `node check-savecode.js` (the cloud checks at its end). */
const CL_URL="https://saves.longlight.games/v1/burnrate/",CL_KEY="brn-cloud";
const CL_ABC="23456789ABCDEFGHJKMNPQRSTUVWXYZ";   // no 0, 1, I, L or O to misread
const CL_WAIT=15000,CL_RETRY=60000,CL_KEEPALIVE=60000;   // a keepalive request may carry about 64 KB at most
const CL_LOOKED=3e5;   // how long one look at the cloud is trusted when the page closes
const CL_TRIES=4;   // sends without an answer to remember
let CL=null,clTimer=0,clBusy=false,clErr="",clDirty=false,clForce=false,clOkAt=0,clAway=0,clThere=null,clOver=null;   // clOver: receivedAt of the copy up there when last seen, 0 none, null not known; clAway: times the page has come back into view; clThere: the other phone's backup, while the player decides
const clHex=v=>typeof v==="string"?v.replace(/[^0-9a-f]/g,"").slice(0,32):"";
const clFps=v=>[...new Set(String(v).split(/[ ,]/))].filter(x=>/^[0-9a-f]{32}$/.test(x)).slice(0,CL_TRIES).join(" ");   // a list of fingerprints, as one text
const clSeen=a=>a&&Number.isSafeInteger(a.receivedAt)&&a.receivedAt>0?a.receivedAt:null;
const clNum=v=>typeof v==="number"&&isFinite(v)&&v>=0&&v<=8.64e15;
function clClean(t){const c=String(t==null?"":t).toUpperCase().replace(/[^0-9A-Z]/g,"");
  return c.length===16&&[...c].every(ch=>CL_ABC.includes(ch))?c:null;}
const clShow=c=>c.replace(/(.{4})(?=.)/g,"$1-");   // K7QF2MXP9WCDHT4R -> K7QF-2MXP-9WCD-HT4R
function clNew(){let out="";while(out.length<16){const b=crypto.getRandomValues(new Uint8Array(24));
  for(const x of b)if(x<248&&out.length<16)out+=CL_ABC[x%31];}return out;}   // 248 = 8 x 31: every letter equally likely
/* this phone's cloud settings, read once; anything odd in the key reads as "off, no code" */
function clState(){if(CL)return CL;let o=null;try{o=JSON.parse(localStorage.getItem(CL_KEY)||"null");}catch(e){}
  if(!o||typeof o!=="object"||Array.isArray(o))o={};
  CL={code:clClean(o.code),on:o.on===true,last:clNum(o.last)?o.last:0,fp:clHex(o.fp)};
  if(o.tryFp)CL.tryFp=clFps(o.tryFp);
  return CL;}
/* another tab of this phone may have sent since this one read the key: its copies are this phone's own too */
function clKin(){const c=clState();let o=null;try{o=JSON.parse(localStorage.getItem(CL_KEY)||"null");}catch(e){}
  if(!o||!c.code||clClean(o.code)!==c.code)return;
  const t=clFps([o.fp===c.fp?"":o.fp,c.tryFp,o.tryFp]);if(t)c.tryFp=t;}
/* alone: this phone's copy is the one up there now, so older sends can be forgotten */
function clStore(alone){if(!alone)clKin();try{localStorage.setItem(CL_KEY,JSON.stringify(clState()));}catch(e){}}
/* cyrb128 of the backup without its time: spots a change, nothing more (the server checks every copy on its own) */
function clFp(str){let h1=1779033703,h2=3144134277,h3=1013904242,h4=2773480762;
  for(let i=0;i<str.length;i++){const k=str.charCodeAt(i);h1=h2^Math.imul(h1^k,597399067);h2=h3^Math.imul(h2^k,2869860233);h3=h4^Math.imul(h3^k,951274213);h4=h1^Math.imul(h4^k,2716044179);}
  h1=Math.imul(h3^(h1>>>18),597399067);h2=Math.imul(h4^(h2>>>22),2869860233);h3=Math.imul(h1^(h3>>>17),951274213);h4=Math.imul(h2^(h4>>>19),2716044179);
  h1^=h2^h3^h4;h2^=h1;h3^=h1;h4^=h1;return[h1,h2,h3,h4].map(h=>(h>>>0).toString(16).padStart(8,"0")).join("");}
const clFpOf=d=>clFp(JSON.stringify(Object.assign({},d,{at:0})));
/* is the copy up there still the one this phone sent? true: yes, or there is none, or it can't be read (nothing to lose).
   An answer cut off half way throws, so the send tries again later */
async function clLook(c){clOkAt=0;const r=await fetch(CL_URL+c.code,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});
  if(r.status===404){clOver=0;clOkAt=Date.now();return true;}
  if(!r.ok)throw new Error("cloud "+r.status);
  const a=await r.json();let d=null;try{const b=buRead(a&&a.code);d=b.kind==="full"?b.data:null;}catch(e){}
  if(d){const f=clFpOf(d);clKin();if(f!==c.fp&&!(c.tryFp||"").includes(f)){clThere=d;return false;}}
  clOver=clSeen(a);clOkAt=Date.now();return true;}
const clBusyNow=()=>typeof buFiring==="function"&&buFiring();
/* the save on this phone is being left alone (app/save.js savHeld): what's in memory isn't the game to send */
const clHeld=()=>typeof savHeld==="function"&&savHeld();
/* true when cloud backup is on and its last copy is newer than `days` (the backup reminder stays quiet then) */
function clFresh(days){const c=clState();return c.on&&!!c.code&&c.last>0&&Date.now()-c.last<days*864e5;}

function clSoon(){const c=clState();if(!c.on||clErr==="newer")return;
  clDirty=true;if(!clTimer)clTimer=setTimeout(()=>clSend(false),CL_WAIT);}
async function clSend(leaving){clearTimeout(clTimer);clTimer=0;const c=clState();
  if(!c.on||(!clDirty&&!clForce)||clErr==="newer"||clHeld())return;
  if(!leaving&&(clBusy||clBusyNow())){clTimer=setTimeout(()=>clSend(false),CL_WAIT);return;}   // never during a firing
  if(leaving&&clBusyNow())return;
  let d,code;try{d=buMake();code=buCode(d);}catch(e){return;}
  const fp=clFpOf(d);
  if(fp===c.fp&&!clForce){clDirty=false;return;}
  if(leaving&&(code.length>CL_KEEPALIVE||clBusy||Date.now()-clOkAt>CL_LOOKED))return;   // too big to go as the page closes, or not sure whose copy is up there: it goes next time
  if(!c.code){c.code=clNew();clStore();}
  clDirty=false;clBusy=true;const was=clForce,away=clAway;clForce=false;
  const other=()=>{clErr="newer";toast("Another phone has a different game in your cloud backup. See Saves.",5000);};
  try{if(!leaving&&!await clLook(c)){other();return;}
    c.tryFp=clFps([fp,c.tryFp]);clStore();
    const r=await fetch(CL_URL+c.code,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.assign({savedAt:Date.now(),code},clOver===null?null:{over:clOver})),keepalive:leaving,cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});
    /* another copy got there first, and nothing was written: look again now, or once the page is back */
    if(r.status===409){clOkAt=0;if(!leaving&&!await clLook(c)){other();return;}}
    if(r.status===413){clErr="big";}
    else if(!r.ok)throw new Error("cloud "+r.status);
    else{c.last=Date.now();c.fp=fp;delete c.tryFp;clErr="";clStore(true);
      clOkAt=0;try{clOver=clSeen(await r.json());clOkAt=Date.now();}catch(e){}}}   // stored, but the answer was cut off: the next send looks first
  catch(e){clDirty=true;clForce=was;clErr=navigator.onLine===false?"offline":"failed";if(!leaving||away!==clAway)clTimer=setTimeout(()=>clSend(false),CL_RETRY);}
  finally{clBusy=false;if(away!==clAway)clOkAt=0;clRender();}}   // answered after the page was away: not a fresh look

/* ---- the Cloud backup block (the Saves and backups sheet) ---- */
function clAgo(t){const m=Math.round((Date.now()-t)/6e4);if(m<1)return"just now";if(m<60)return m+" min ago";
  const h=Math.round(m/60);if(h<24)return h+(h===1?" hour ago":" hours ago");
  return new Date(t).toLocaleDateString("en-GB",{month:"short",day:"numeric"});}
function clStatus(){const c=clState();
  return !c.on?"Off":clErr==="offline"?"Offline":clErr==="newer"?"Paused":clErr?"Not sent":c.last?"Backed up "+clAgo(c.last):"On";}
const clTwo=()=>clState().on&&clErr==="newer"&&!!clThere;
function clInfo(){const c=clState();
  return !c.on?(c.code?"Off. Your cloud code below still holds the last copy that went up."
      :"Keeps a copy of your backup code online, so it survives a lost phone. Only the game is sent, under a private cloud code, with nothing about you.")
    :clErr==="offline"?"Offline. It backs up once you're connected again."
    :clTwo()?`Backup is paused, because another phone sent a different game. In the cloud: ${buWhat(clThere.save)}${clNum(clThere.at)&&clThere.at?`, sent ${clAgo(clThere.at)}`:""}. On this phone: ${buWhat(S)}. Which one do you want to keep?`
    :clErr==="big"?"This game is too big for cloud backup. Use Save backup file instead."
    :clErr?"The last copy didn't go through. It tries again by itself."
    :c.code?"Keep your cloud code somewhere safe, like a note or a screenshot. It's the only way to bring this game back on a new phone."
    :"It starts with your next save.";}
function clHtml(){const c=clState();
  return`<p class="clst"><b data-cl-lbl>${clStatus()}</b></p><p class="hint" data-cl-info>${esc(clInfo())}</p>
<div class="row wrap" data-cl-two${clTwo()?"":" hidden"}><button type="button" class="btn pri" data-cl-get>Get that game</button><button type="button" class="btn" data-cl-keep>Keep this one</button></div>
<div class="segbar" role="group" data-cl-seg><button type="button" data-cl="1" class="${c.on?"on":""}" aria-pressed="${c.on}">On<small>backs up as you play</small></button><button type="button" data-cl="0" class="${c.on?"":"on"}" aria-pressed="${!c.on}">Off</button></div>
<div class="clcode" data-cl-box${c.code?"":" hidden"}><span class="lb">Your cloud code</span><code data-cl-code>${c.code?clShow(c.code):""}</code><button type="button" class="btn sm" data-cl-copy>Copy</button></div>
<div class="row wrap"><button type="button" class="btn" data-cl-now${c.on&&!clTwo()?"":" hidden"}>Back up now</button><button type="button" class="btn" data-cl-restore>Restore from cloud</button></div>`;}
function clRender(){if(typeof document==="undefined")return;const c=clState();
  document.querySelectorAll("[data-cl-lbl]").forEach(el=>{el.textContent=clStatus();});
  document.querySelectorAll("[data-cl-info]").forEach(el=>{el.textContent=clInfo();});
  document.querySelectorAll("[data-cl-seg] button").forEach(b=>{const on=(b.dataset.cl==="1")===c.on;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);});
  document.querySelectorAll("[data-cl-box]").forEach(el=>{el.hidden=!c.code;});
  document.querySelectorAll("[data-cl-code]").forEach(el=>{el.textContent=c.code?clShow(c.code):"";});
  document.querySelectorAll("[data-cl-two]").forEach(el=>{el.hidden=!clTwo();});
  document.querySelectorAll("[data-cl-now]").forEach(el=>{el.hidden=!c.on||clTwo();});}
function clRestoreOpen(){
  openSheet("Restore from cloud",`<p class="hint" style="margin-top:0">Type the cloud code from your other phone (Saves and backups there). It looks like K7QF-2MXP-9WCD-HT4R.</p>
<input class="clin" id="clIn" placeholder="XXXX-XXXX-XXXX-XXXX" maxlength="24" spellcheck="false" autocomplete="off" autocapitalize="characters" autocorrect="off" aria-label="Cloud code" aria-describedby="clErr">
<p class="hint buerr" id="clErr" role="alert"></p>
<div class="row"><button type="button" class="btn pri" id="clFind">Find my game</button></div>`);
  const inp=$("clIn"),err=$("clErr");inp.addEventListener("input",()=>{err.textContent="";});
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();clFind(inp.value,err);}});
  $("clFind").addEventListener("click",()=>clFind(inp.value,err));}
async function clFind(text,err){const code=clClean(text);
  if(!code){err.textContent="A cloud code has 16 letters and numbers, like K7QF-2MXP-9WCD-HT4R.";return;}
  if(buFiring()){err.textContent=BU_MSG.busy;return;}
  if(clBusy){err.textContent="A backup is on its way up. Try again in a moment.";return;}
  err.textContent="Looking…";clBusy=true;let data=null;   // clBusy: no send starts now, or its old copy could land after the restore
  try{const r=await fetch(CL_URL+code,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});
    if(r.status===404){err.textContent="No game is saved under that code. Check it against the other phone.";return;}
    if(!r.ok)throw new Error("cloud "+r.status);
    data=await r.json();}
  catch(e){err.textContent=navigator.onLine===false?"You're offline. Connect and try again.":"The cloud didn't answer. Try again in a minute.";return;}
  finally{clBusy=false;}
  const backup=data&&typeof data==="object"&&typeof data.code==="string"?data.code:"";
  err.textContent="";
  /* the copy is someone else's data until it passes every check: the Restore sheet reads it like a pasted code */
  buRestoreOpen();$("codeIn").value=backup;
  if(buRestore(backup||"\u0000",$("codeErr"))===true){const c=clState();
    c.code=code;c.on=true;c.last=clNum(data.savedAt)?Math.min(data.savedAt,Date.now()):Date.now();c.fp=clFpOf(buRead(backup).data);delete c.tryFp;clThere=null;clErr="";clOver=clSeen(data);clOkAt=Date.now();clStore(true);clRender();}}
if(typeof document!=="undefined"){   // (check-savecode.js loads this file in node, with no page)
  document.addEventListener("click",async e=>{const t=e.target.closest&&e.target.closest("[data-cl],[data-cl-now],[data-cl-copy],[data-cl-restore],[data-cl-get],[data-cl-keep]");if(!t)return;const c=clState();
    if(t.dataset.cl!=null&&t.closest("[data-cl-seg]")){c.on=t.dataset.cl==="1";clErr="";clThere=null;clStore();if(c.on){clDirty=true;clSend(false);}clRender();}
    else if(t.hasAttribute("data-cl-now")){clForce=true;clDirty=true;clSend(false);document.querySelectorAll("[data-cl-lbl]").forEach(el=>{el.textContent="Sending…";});}
    else if(t.hasAttribute("data-cl-copy")){if(!c.code)return;try{await navigator.clipboard.writeText(clShow(c.code));toast("Cloud code copied");}catch(_){toast("Long-press the code to copy it");}}
    else if(t.hasAttribute("data-cl-restore"))clRestoreOpen();
    /* the other phone's game goes through the Restore sheet like any code; keeping this one sends it up */
    else if(t.hasAttribute("data-cl-get")){if(!clThere)return;clRestoreOpen();$("clIn").value=clShow(c.code);clFind(c.code,$("clErr"));}
    else if(t.hasAttribute("data-cl-keep")){if(!clThere||!confirm("Put this phone's game in the cloud? It replaces the other phone's copy there."))return;
      c.fp=clFpOf(clThere);clThere=null;clErr="";clStore();clForce=clDirty=true;clSend(false);clRender();}});
  addEventListener("pagehide",()=>{if(clDirty)clSend(true);});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){clOkAt=0;clAway++;}   // back again: the last look is old news
    if(clDirty){if(document.hidden)clSend(true);else clSoon();}});   // and a send that waited is timed again
  addEventListener("online",()=>{if(clDirty)clSend(false);});}
