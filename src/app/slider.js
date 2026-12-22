/* ===================== app/slider.js: a finger on a slider (1.9.0.2) =====================
   A phone browser moves a slider the moment a finger lands on it, so scrolling the page from a slider used to change the
   motor. Here every slider in the game waits to see what the finger does:
     up or down   the page scrolls and the slider stays where it was
     sideways     the slider follows the finger, as before
     a tap        sets the slider when the finger lifts
   The mouse and the keyboard never come through here. The browser is told the same thing by touch-action (style.css). */
(()=>{
  const SLOP=6;        // pixels a finger may wander and still be a tap
  let g=null;          // this touch: the slider, where it began, the value before and the value the browser wants
  const send=(el,type)=>el.dispatchEvent(new Event(type,{bubbles:true}));
  const take=(t,...types)=>{t.what="drag";t.el.value=t.want;types.forEach(x=>send(t.el,x));};
  /* the browser sends its own last "change" just after the finger lifts, so the touch is forgotten a moment later */
  const done=t=>setTimeout(()=>{if(g!==t)return;g=null;
    if(t.what==="drag"&&!t.kept&&t.el.isConnected)send(t.el,"change");});
  document.addEventListener("pointerdown",e=>{
    if(!e.isPrimary)return;
    g=e.pointerType==="touch"&&e.target.type==="range"?{el:e.target,x:e.clientX,y:e.clientY,was:e.target.value,want:e.target.value,what:"wait",kept:false}:null;},true);
  document.addEventListener("pointermove",e=>{
    if(!g||g.what!=="wait"||!e.isPrimary)return;
    const dx=Math.abs(e.clientX-g.x),dy=Math.abs(e.clientY-g.y);if(Math.max(dx,dy)<SLOP)return;
    if(dx>dy)take(g,"input");else g.what="scroll";},true);
  document.addEventListener("pointerup",e=>{if(g&&e.isPrimary&&g.what==="wait"&&g.want!==g.was)take(g,"input");},true);
  document.addEventListener("pointercancel",e=>{if(g&&e.isPrimary&&g.what==="wait")g.what="scroll";},true);   // the browser took the finger to scroll
  for(const ev of["touchend","touchcancel"])document.addEventListener(ev,()=>{if(g)done(g);},true);
  for(const ev of["input","change"])document.addEventListener(ev,e=>{
    if(!g||e.target!==g.el)return;
    if(g.what==="drag"){if(ev==="change")g.kept=true;return;}
    if(ev==="input"&&g.what==="wait")g.want=g.el.value;
    g.el.value=g.was;e.stopImmediatePropagation();},true);
})();
