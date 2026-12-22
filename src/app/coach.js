/* ===================== app/coach.js: the coach cards (stage 8, plan section 10; 1.9) =====================
   A short card the first time a screen needs one, with a ring on what it talks about. The very first firing has its own
   coaching (app/first.js), so only two cards are left here: the full bench, and the work orders.
   coach(key) shows TOUR[key] if coach cards are on and it hasn't been seen; "Got it" marks it seen, "No more tips" turns
   them all off. Seen cards and the switch live in brn-settings (this phone):
     SETTINGS.coach (true/false), SETTINGS.seen ({key: 1}). Settings has the switch and "Show them again". */
const TOUR={
  bench:{at:"#dzTabs",t:"The whole bench",
    d:"The grain sets how it burns, the nozzle sets the pressure, the case has to hold it. Tap any number to read what it means. The Job button shows what the client asked for."},
  board:{at:"#bdList .wo",t:"The work orders",
    d:"Take a job, design its motor, fire it. Good grades build your reputation, and that opens bigger stands and parts under Facilities."}};
const coachSeen=k=>!!(SETTINGS.seen&&SETTINGS.seen[k]);
let COACH=null;   // the card on screen: {key, el (the ringed element)}
function coachOff(){if(!COACH)return;const c=$("coach");if(c)c.hidden=true;if(COACH.el)COACH.el.classList.remove("coach-on");COACH=null;}
/* show a card (after the screen has drawn); delay in ms */
function coach(key,delay){
  if(SETTINGS.coach===false||coachSeen(key)||!TOUR[key])return;
  setTimeout(()=>{const T=TOUR[key];if(coachSeen(key)||sheetOn())return;
    const el=document.querySelector(T.at);if(!el||el.closest("[hidden]"))return;
    coachOff();COACH={key,el};
    let c=$("coach");if(!c){c=document.createElement("div");c.id="coach";c.className="coach card";c.setAttribute("role","dialog");c.setAttribute("aria-live","polite");document.body.appendChild(c);
      c.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||!COACH)return;
        const k=COACH.key;SETTINGS.seen=Object.assign({},SETTINGS.seen,{[k]:1});
        if(b.dataset.coach==="off")SETTINGS.coach=false;saveSettings();coachOff();});}
    c.setAttribute("aria-label",T.t);
    c.innerHTML=`<b class="coach-t">${esc(T.t)}</b><p>${esc(T.d)}</p><div class="row"><button type="button" class="btn pri sm" data-coach="ok">Got it</button><button type="button" class="btn sm" data-coach="off">No more tips</button></div>`;
    c.hidden=false;
    el.classList.add("coach-on");
    const r=el.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight-c.offsetHeight-20)el.scrollIntoView({block:"center",behavior:reduced()?"auto":"smooth"});
    c.querySelector("[data-coach=ok]").focus({preventScroll:true});},delay??400);}
/* the app calls these as the screens open; the coached first firing keeps the bench to itself */
function coachBench(){if(inCareer()&&GAME.contract&&!FIRST.on)coach("bench",600);}
function coachBoard(){if(S.career&&S.career.day<=9)coach("board",500);}
/* leaving a screen takes its card away */
document.addEventListener("click",e=>{if(COACH&&e.target.closest("#dzBack,#rpBench,#rpBoard,#rpAgain,#bdBack,[data-take]"))coachOff();},true);
