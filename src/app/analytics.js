// Adapted from Prairie Engine Works src/app/analytics.js (11 December 2026)
/* ===================== app/analytics.js: anonymous play counts (1.7.6.0, Kelbo, 11 December 2026) =====================
   Kelbo wants to see how his games are really played, the same way Prairie Engine Works does it. This file sends short
   anonymous notes to PostHog (the studio's analytics service, stored in the United States) in its cookieless mode:
   nothing is stored on the phone for it, no id is made here, and PostHog throws the IP address away and tells visits
   apart with a code that changes every day. There is no SDK: each batch of notes is one small POST this file builds
   itself, so what leaves the phone is exactly what is written here. No screen recordings, no autocapture.
     What a note may carry: its name, the game version, the open screen, seconds played, the kind of device, and a few
   plain facts about what just happened (how the player started, did the motor pass, what broke it). anClean lets
   through numbers, true or false and short plain words only. Never a save, a backup or cloud code, a startup or motor
   name, or anything typed.
     Off on itch.io (AN_ITCH), off on any address but burnrate.longlight.games (a local copy, a preview), and off when
   the player switches it off in Settings, Help and about, Play counts. That choice lives in brn-analytics on this phone
   ("off" only; nothing is stored while it is on): like brn-cloud it is not a save key (never in a backup code, a slot
   or the cloud copy; not in buMake or buWrite).
     anTrack(name, props)  queue a note (sent a moment later, several at once)
     anReady()             start(): the title is up (game_ready), and whether this phone had a career before
     anScreen(from, to)    showScreen: leaving the title into play (game_started)
     anFired()             openReport: a firing finished (motor_fired)
     anOn / anSet          is it on; the Settings switch
   The privacy page (https://longlight.games/privacy.html) says all of this in plain words: keep the two in step. ===================== */
const AN_TOKEN="phc_pu8YscfDveLzvjrL9YFFZUVsnMKpKj5unJZwBQKvpbAP",   // PostHog's public project token: it can only send notes, never read them
  AN_URL="https://us.i.posthog.com/i/v0/e/",AN_HOST="burnrate.longlight.games",AN_KEY="brn-analytics",
  AN_WAIT=1500,AN_MAX=400,   // notes go out together 1.5 s after the first; at most 400 a visit, so a loop can't flood the free plan
  AN_ITCH=/(^|\.)(itch\.zone|itch\.io|hwcdn\.net)$/.test(location.hostname);
const AN_Q=[],AN_T0=Date.now();let AN_N=0,AN_TIMER=0,AN_BASE=null,AN_HAD=null,AN_SEED="",AN_STARTED=false;
function anPref(){try{return localStorage.getItem(AN_KEY)==="off"?"off":"on";}catch(e){return"on";}}
function anOn(){return location.hostname===AN_HOST&&!AN_ITCH&&anPref()!=="off";}
/* only plain facts leave: a finite number, true or false, or a short word made of letters, digits, spaces and . : + - _ */
function anClean(p){const o={};if(!p||typeof p!=="object")return o;
  for(const k of Object.keys(p)){const v=p[k];if(!/^[a-z_]{1,24}$/.test(k))continue;
    if(typeof v==="boolean"||(typeof v==="number"&&isFinite(v)))o[k]=v;
    else if(typeof v==="string"&&/^[\w .:+-]{1,40}$/.test(v))o[k]=v;}
  return o;}
/* an address with everything after the path cut off, so nothing in a query or a # can ride along */
function anUrl(u){try{const x=new URL(u);return x.origin+x.pathname;}catch(e){return"";}}
/* the facts every note shares, worked out once: where the game is, the kind of device, how it was reached */
function anBase(){if(AN_BASE)return AN_BASE;const ua=navigator.userAgent||"",ref=anUrl(document.referrer);let tz="";
  try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||"";}catch(e){}
  let pwa=false;try{pwa=!!(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true;}catch(e){}
  AN_BASE={distinct_id:"$posthog_cookieless",$cookieless_mode:true,$process_person_profile:false,$lib:"longlight-lite",token:AN_TOKEN,   // cookieless: PostHog makes the daily code itself
    $host:location.host,$pathname:location.pathname,$current_url:location.origin+location.pathname,
    $raw_user_agent:ua,$timezone:tz,$browser_language:navigator.language||"",   // PostHog needs the browser's own description to make the daily code, then drops it
    $device_type:/iPad|Tablet/i.test(ua)?"Tablet":/Mobi|iPhone|iPod|Android/i.test(ua)?"Mobile":"Desktop",
    $os:/iPhone|iPad|iPod/.test(ua)?"iOS":/Android/.test(ua)?"Android":/Windows/.test(ua)?"Windows":/CrOS/.test(ua)?"Chrome OS":/Mac OS X/.test(ua)?"Mac OS X":/Linux/.test(ua)?"Linux":"",
    $browser:/Edg\//.test(ua)?"Microsoft Edge":/Firefox\/|FxiOS/.test(ua)?"Firefox":/Chrome\/|CriOS/.test(ua)?"Chrome":/Safari\//.test(ua)?"Safari":"",
    $screen_width:screen.width,$screen_height:screen.height,$viewport_width:innerWidth,$viewport_height:innerHeight,
    $referrer:ref||"$direct",$referring_domain:ref?new URL(ref).hostname:"$direct",
    site:AN_HOST,version:VERSION,pwa};
  return AN_BASE;}
function anSend(beacon){clearTimeout(AN_TIMER);AN_TIMER=0;if(!AN_Q.length)return;
  const body=JSON.stringify({api_key:AN_TOKEN,batch:AN_Q.splice(0),sent_at:new Date().toISOString()});
  try{if(beacon&&navigator.sendBeacon){navigator.sendBeacon(AN_URL,new Blob([body],{type:"text/plain"}));return;}   // the page is going away: a beacon outlives it
    fetch(AN_URL,{method:"POST",body,headers:{"Content-Type":"text/plain"},keepalive:true,credentials:"omit"}).catch(()=>{});}catch(e){}}   // offline or blocked: the notes are dropped, never kept
/* the screen showing now (title, board, design, fire, report, logbook), so the last note of a visit says where the player stopped */
function anShown(){try{for(const s of SCREENS){const el=$(s);if(el&&!el.hidden)return s;}}catch(e){}return"";}
function anTrack(name,props){try{if(!anOn()||AN_N>=AN_MAX||!/^\$?[a-z_]{1,32}$/.test(name))return;AN_N++;
    const p=Object.assign(anClean(props),anBase()),sc=anShown();
    if(sc)p.screen=sc;
    p.played_s=Math.round((Date.now()-AN_T0)/1000);
    AN_Q.push({event:name,properties:p,timestamp:new Date().toISOString()});
    if(!AN_TIMER)AN_TIMER=setTimeout(anSend,AN_WAIT);}catch(e){}}
/* start(): the title screen is up. Whether this phone had a career before is read here, before anything is played */
function anReady(){AN_HAD=!!(S&&S.career);AN_SEED=AN_HAD?String(S.career.seed):"";anTrack("game_ready",{load_s:Math.round(performance.now()/100)/10});}
/* showScreen: the first time a visit leaves the title, it goes into play (a career, the Daily Spec, the Sandbox or the free bench) */
function anScreen(from,to){if(AN_STARTED||from!=="title"||to==="title")return;AN_STARTED=true;
  const m=typeof GAME!=="undefined"&&GAME.mode,c=S&&S.career;
  const fresh=!!c&&String(c.seed)!==AN_SEED&&c.day===1&&!(c.log&&c.log.length);   // a career signed this visit (a loaded slot still counts as continue)
  const how=m==="career"?(fresh?"new":"continue"):(m==="daily"||m==="sandbox"||m==="free")?m:"other";
  anTrack("game_started",{how,first:!AN_HAD});}
/* openReport: a firing finished (never a logbook replay, and once per firing) */
function anFired(){const L=GAME.last;if(!L||L.replay||L.an)return;L.an=1;
  anTrack("motor_fired",{mode:GAME.mode,passed:!!(L.g&&L.g.pass),failure:L.f&&L.f.failure&&L.f.failure.key||"none",lot:!!L.lot});}
/* the Settings switch (Help and about): On is the default; Off is remembered on this phone and nothing more is sent */
function anSet(on){if(AN_ITCH)return;try{if(on)localStorage.removeItem(AN_KEY);else{AN_Q.length=0;clearTimeout(AN_TIMER);AN_TIMER=0;localStorage.setItem(AN_KEY,"off");}}catch(e){}}
(()=>{document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest('a[href^="https://longlight.games/support"]');   // the Support Longlight links (Settings' foot, the report)
    if(a)anTrack("support_tapped",{from:a.closest(".mfoot")?"settings":a.closest(".rp-sup")?"report":"other"});},true);
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")anSend(true);});   // a phone often never says goodbye: send what is waiting whenever the game is put away
  window.addEventListener("pagehide",()=>{anTrack("$pageleave");anSend(true);});
  anTrack("$pageview",{});})();
