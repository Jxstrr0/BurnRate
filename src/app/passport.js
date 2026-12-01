/* ===================== app/passport.js: LONGLIGHT PASSPORT (studio piece) =====================
   The Longlight Passport (https://longlight.games/passport) collects a small "stamp" from every Longlight game: the
   game's name, version and a few headline numbers. This file builds Burn Rate's stamp from the career and keeps it
   under its own localStorage key, "brn-passport", where the bridge page (passport-stamp.html at the repo root) can read
   it when the Passport opens that page in a hidden frame. The "Add to Longlight Passport" button in the Saves sheet
   (app/career.js) sends the same stamp by link instead.
   The stamp is not a save key: it is rebuilt from the save on every save(), so it stays out of the backups and the
   slots. Numbers only (contracts, grades, tier, reputation, firings): never the company name the player typed, a seed
   or anything about a propellant. career_complete: the capstone tender (the contract marked final) has been delivered.
   Uses LonglightPassport from app/passport-stamp.js (the studio kit, copied in unchanged).
   Hooks elsewhere: save() (app/save.js) -> ppSync; savesSheet() (app/career.js) -> ppOpen. ===================== */
const PP_KEY="brn-passport";
let ppLast="";
/* a whole number, or 0 when it isn't a real, positive one */
const ppNum=v=>{v=+v;return isFinite(v)&&v>0?Math.floor(v):0;};
/* the stamp for the career as it stands, or null before there is one */
function ppMake(){
  if(typeof LonglightPassport==="undefined"||!S||!S.career)return null;
  const car=S.career,done=car.done&&typeof car.done==="object"?car.done:{},ids=Object.keys(done);
  const A=ids.filter(k=>done[k]&&done[k].letter==="A").length;
  const final=BURN_SIM.CONTRACTS.some(c=>c.final&&done[c.id]);
  const stats=[{id:"delivered",label:"Contracts delivered",value:ids.length}];
  for(const m of [["a_grades","A grades",A],["tier","Tier",car.tier],["rep","Reputation",car.rep],["firings","Motors fired",car.no]])
    if(ppNum(m[2]))stats.push({id:m[0],label:m[1],value:ppNum(m[2])});
  return LonglightPassport.make({game:"burnrate",ver:VERSION,headline:`Tier ${ppNum(car.tier)||1}, day ${ppNum(car.day)||1}`,
    stats,flags:final?["career_complete"]:[]});
}
/* called by save(): keep the stamp for the bridge page, writing only when it changed */
function ppSync(){try{const s=ppMake();if(!s)return;const j=JSON.stringify(s);if(j===ppLast)return;if(LonglightPassport.save(PP_KEY,s))ppLast=j;}catch(e){}}
/* is the button worth showing on this browser */
const ppSupported=()=>typeof LonglightPassport!=="undefined"&&LonglightPassport.supported();
/* the button: open the Passport with the stamp, straight from the tap (the browser only allows a new tab from one) */
function ppOpen(){const s=ppMake();if(!s){toast("Start a career first");return;}ppSync();
  LonglightPassport.open(s).catch(()=>toast("Couldn't open the Passport"));}
