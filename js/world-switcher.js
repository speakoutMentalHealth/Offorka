/* JO Adaptive Experience — tab-scoped worlds; no unload listeners or tracking. */
(function () {
  "use strict";
  const WORLDS = ["signature", "holographic", "emerald", "platinum"];
  const SESSION = "offorka-active-world-v1";
  const LAST = "offorka-last-world-v1";
  const LOCK = "offorka-world-lock-v1";
  const root = document.documentElement;
  const valid = value => WORLDS.includes(value);
  const read = (kind, key) => { try { return window[kind].getItem(key); } catch { return null; } };
  const write = (kind, key, value) => {
    try { window[kind].setItem(key, value); return window[kind].getItem(key) === value; }
    catch { return false; }
  };
  const remove = (kind, key) => {
    try { window[kind].removeItem(key); return window[kind].getItem(key) === null; }
    catch { return false; }
  };
  const lock = read("localStorage", LOCK);
  const current = read("sessionStorage", SESSION);
  let world = valid(lock) ? lock : valid(current) ? current : WORLDS[(WORLDS.indexOf(read("localStorage", LAST)) + 1) % WORLDS.length];
  if (!valid(lock) && !valid(current)) {
    // Advance only if we can retain the choice across refreshes.
    if (write("sessionStorage", SESSION, world)) write("localStorage", LAST, world);
    else world = "signature";
  }
  if (valid(lock)) write("sessionStorage", SESSION, world);
  function apply(value) {
    world = value;
    root.dataset.world = value;
  }
  apply(world);
  function initSelector() {
    const select = document.getElementById("worldPreference");
    const status = document.getElementById("worldStatus");
    if (!select || !status) return;
    const names = {signature:"Original Signature",holographic:"Digital Universe",emerald:"Emerald Prestige",platinum:"Platinum Edition"};
    function sync(message) {
      const fixed = read("localStorage", LOCK);
      select.value = valid(fixed) ? fixed : "auto";
      status.textContent = message || "Current: " + names[world] + (valid(fixed) ? " · fixed" : " · rotates on new visits");
    }
    sync();
    select.addEventListener("change", () => {
      const value = select.value;
      if (value === "auto") {
        const ok = remove("localStorage", LOCK);
        write("sessionStorage", SESSION, world);
        sync(ok ? "Automatic rotation resumes on the next new visit." : "Preference storage is unavailable.");
      } else if (valid(value)) {
        const ok = write("localStorage", LOCK, value);
        write("sessionStorage", SESSION, value);
        apply(value);
        sync(ok ? undefined : "Preview only — preference storage is unavailable.");
      }
    });
    window.addEventListener("pageshow", () => {
      const fixed = read("localStorage", LOCK);
      const saved = read("sessionStorage", SESSION);
      if (valid(fixed)) apply(fixed);
      else if (valid(saved)) apply(saved);
      sync();
    });
  }
  // Restore the same world when returning via the browser's back/forward cache.
  window.addEventListener("pageshow", () => {
    const fixed = read("localStorage", LOCK);
    const saved = read("sessionStorage", SESSION);
    if (valid(fixed)) apply(fixed);
    else if (valid(saved)) apply(saved);
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initSelector, {once:true});
  else initSelector();
}());

/* Shared UX refinements: accessible motion and overlay management. */
(function(){
  "use strict";
  if(typeof document.querySelectorAll!=="function")return;
  const root=document.documentElement, motionKey="offorka-motion-paused";
  const mq=window.matchMedia("(prefers-reduced-motion: reduce)");
  let paused=false;
  try{paused=localStorage.getItem(motionKey)==="true"}catch{}
  function reflect(){
    root.dataset.motion=paused||mq.matches?"paused":"active";
    document.querySelectorAll("[data-motion-toggle]").forEach(b=>{
      b.setAttribute("aria-pressed",String(paused||mq.matches));
      b.textContent=mq.matches?"Motion off (system)":paused?"Resume motion":"Pause motion";
      b.disabled=mq.matches;
    });
  }
  reflect();
  mq.addEventListener?.("change",reflect);
  function init(){
    const interior=document.querySelector("main.inner-app");
    const header=interior?.querySelector(".page-top");
    if(interior&&header){
      const dock=interior.querySelector(":scope > .dock,:scope > .bottom-dock");
      const pageContent=interior.querySelector(".page-shell,.page-wrap");
      if(!interior.querySelector("[data-motion-toggle]")){
        const row=document.createElement("div");
        row.className="ux-page-actions interior-preferences";
        const b=document.createElement("button");
        b.type="button";b.dataset.motionToggle="";b.className="ux-motion";
        row.append(b);(pageContent||interior).append(row);
      }
      if(dock){
        const footer=document.createElement("div");
        footer.className="interior-bottom";
        dock.setAttribute("aria-label","Main navigation");
        for(const item of interior.querySelectorAll(":scope > .ask-jerry,:scope > .donate-float"))footer.append(item);
        footer.append(dock);interior.after(footer);
        document.body.classList.add("interior-shell");
      }
      const ai=interior.querySelector("#aiModal");
      const card=ai?.querySelector(".ai-card");
      if(ai&&card){
        const close=card.querySelector(".modal-close"),avatar=card.querySelector(".ai-avatar"),title=card.querySelector("h2"),intro=card.querySelector(":scope > p"),messages=card.querySelector("#aiMessages"),form=card.querySelector("#aiForm");
        if(close&&avatar&&title&&intro&&messages&&form){
          const top=document.createElement("header");top.className="interior-chat-header";
          const body=document.createElement("div");body.className="interior-chat-body";
          intro.textContent="Explore ICT projects, professional services, wellbeing education and SpeakOut.";
          top.append(avatar,title,close);
          body.append(intro,messages);
          card.prepend(top,body);
          card.append(form);
          ai.classList.add("interior-ai");
          document.body.append(ai);
          const viewport=window.visualViewport;
          function fitChat(){
            if(!viewport)return;
            ai.style.setProperty("--chat-viewport-height",viewport.height+"px");
            ai.style.setProperty("--chat-viewport-top",viewport.offsetTop+"px");
          }
          fitChat();viewport?.addEventListener("resize",fitChat);viewport?.addEventListener("scroll",fitChat);
        }
      }
    }
    document.querySelectorAll("[data-motion-toggle]").forEach(b=>b.addEventListener("click",()=>{
      paused=!paused;try{localStorage.setItem(motionKey,String(paused))}catch{}reflect();
    }));
    reflect();
    const focusable='a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
    const dialogs=[...document.querySelectorAll("#menu,#profileSheet,#aiModal,#drawer,#bookingModal")];
    let active=null,returnFocus=null,blocked=[];
    function release(){for(const el of blocked)el.inert=false;blocked=[]}
    function sync(){
      const next=dialogs.find(el=>el.classList.contains("open")&&el.getAttribute("aria-hidden")!=="true")||null;
      for(const el of dialogs)el.inert=el!==next;
      if(next===active)return;
      release();
      if(next){
        if(!active)returnFocus=document.activeElement;
        active=next;
        next.setAttribute("role","dialog");next.setAttribute("aria-modal","true");
        next.setAttribute("aria-label",({menu:"Portfolio navigation",profileSheet:"Professional profile",aiModal:"Jerry Plus assistant",drawer:"Navigation",bookingModal:"Confirm service"})[next.id]);
        for(let node=next;node&&node!==document.body;node=node.parentElement){
          for(const sibling of node.parentElement?.children||[]){
            if(sibling!==node&&!sibling.inert&&!["SCRIPT","STYLE","LINK"].includes(sibling.tagName)){sibling.inert=true;blocked.push(sibling)}
          }
        }
        const target=(next.classList.contains("interior-ai")?next.querySelector(".modal-close"):next.querySelector("textarea"))||next.querySelector(".menu-panel a,.sheet-close,.modal-close,.drawer-panel a,.booking-close")||next.querySelector(focusable);
        target?.focus({preventScroll:true});
      }else{
        active=null;
        if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
        returnFocus=null;
      }
    }
    if(dialogs.length){
      const observer=new MutationObserver(sync);
      for(const el of dialogs)observer.observe(el,{attributes:true,attributeFilter:["class","aria-hidden"]});
      sync();
      document.addEventListener("keydown",e=>{
        if(!active)return;
        if(e.key==="Escape"){
          e.preventDefault();
          active.classList.remove("open");active.setAttribute("aria-hidden","true");return;
        }
        if(e.key!=="Tab")return;
        const items=[...active.querySelectorAll(focusable)].filter(x=>!x.inert&&x.getClientRects().length);
        if(!items.length){e.preventDefault();return}
        const first=items[0],last=items[items.length-1];
        if(e.shiftKey&&(document.activeElement===first||!active.contains(document.activeElement))){e.preventDefault();last.focus()}
        else if(!e.shiftKey&&(document.activeElement===last||!active.contains(document.activeElement))){e.preventDefault();first.focus()}
      });
    }
    document.querySelectorAll("#aiQuestion").forEach(el=>{el.setAttribute("aria-label","Question for Jerry Plus");el.maxLength=2000;const form=el.closest("form");if(form&&!form.querySelector(".ai-privacy-note")){const note=document.createElement("p");note.className="ai-privacy-note";note.textContent=form.closest(".interior-ai")?"Sent to external AI. Avoid medical details, private identifiers, payment or confidential client data. Educational guidance only.":"Your question is sent to an external AI service. Do not share medical details, private identifiers, payment information or confidential client data. Educational and portfolio guidance only.";note.id="aiPrivacyNotice";form.prepend(note);el.setAttribute("aria-describedby",note.id)}});
    document.querySelectorAll("#aiMessages").forEach(el=>{el.setAttribute("role","log");el.setAttribute("aria-live","polite");el.setAttribute("aria-relevant","additions text")});
    document.querySelectorAll(".ai-close,.modal-close,.ai-backdrop,.modal-backdrop").forEach(el=>{if(!el.getAttribute("aria-label"))el.setAttribute("aria-label","Close Jerry Plus")});
    document.querySelectorAll(".back-btn").forEach(el=>{if(!el.getAttribute("aria-label"))el.setAttribute("aria-label","Back to home")});
    document.querySelectorAll(".page-theme,.theme-action").forEach(el=>el.setAttribute("aria-label","Switch light or dark appearance"));
    document.querySelectorAll(".dock,.bottom-dock").forEach(nav=>{
      const path=location.pathname.split("/").pop()||"index.html";
      nav.querySelectorAll("a[href]").forEach(link=>{
        const current=link.getAttribute("href")===path;link.classList.toggle("active",current);
        if(current)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current");
      });
    });
    function visibility(){root.dataset.pageHidden=String(document.hidden)}
    document.addEventListener("visibilitychange",visibility);visibility();
    window.addEventListener("pageshow",reflect);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
}());
