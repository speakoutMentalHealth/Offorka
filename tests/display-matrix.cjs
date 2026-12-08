"use strict";
const fs=require("node:fs");
const path=require("node:path");
const assert=require("node:assert/strict");
const {chromium,webkit,devices}=require("playwright");
const base="http://127.0.0.1:8080/";
const profiles={
  "compact":{engine:chromium,options:{viewport:{width:320,height:600},isMobile:true,hasTouch:true,deviceScaleFactor:1}},
  "iphone":{engine:webkit,options:{...devices["iPhone 13"],viewport:{width:390,height:665},deviceScaleFactor:1}},
  "tablet":{engine:webkit,options:{...devices["iPad Mini"],viewport:{width:768,height:1024},deviceScaleFactor:1}},
  "landscape":{engine:webkit,options:{...devices["iPhone 13"],viewport:{width:844,height:390},deviceScaleFactor:1}},
  "laptop":{engine:chromium,options:{viewport:{width:1024,height:768}}},
  "desktop":{engine:chromium,options:{viewport:{width:1440,height:900}}}
};
const name=process.env.DISPLAY_PROFILE||"compact";
const profile=profiles[name];assert.ok(profile,"Unknown display profile");
const worlds=["signature","holographic","emerald","platinum"];
const site=fs.readFileSync(path.join(__dirname,"../sitemap.xml"),"utf8");
const paths=[...site.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname.replace(/^\//,"")||"index.html");
paths.push("booking-confirmation.html");
const out=path.join(process.cwd(),"display-evidence",name);fs.mkdirSync(out,{recursive:true});
const safeName=s=>s.replace(/[^a-zA-Z0-9_-]/g,"_");
async function inspect(page,isHome){
  return page.evaluate(home=>{
    const problems=[];
    const width=document.documentElement.clientWidth;
    const root=document.querySelector(".os,.inner-app,.resume");
    const bound=root?.getBoundingClientRect();
    const visible=e=>{
      if(!e.getClientRects().length||e.closest('[hidden],[aria-hidden="true"],[inert],.intro.done,.boot.done'))return false;
      for(let p=e;p&&p!==document.documentElement;p=p.parentElement){
        const c=getComputedStyle(p);
        if(c.visibility==="hidden"||c.display==="none"||Number(c.opacity)===0)return false;
        if(p.matches(".ai-modal,.booking-modal,.drawer,.launcher,.profile-sheet,.menu")&&!p.classList.contains("open"))return false;
      }
      return true;
    };
    const check=(e,rect,desc)=>{
      if(rect.width&&rect.height&&(rect.left<-2||rect.right>width+2))problems.push(desc+" crosses horizontal viewport ("+Math.round(rect.left)+", "+Math.round(rect.right)+")");
      if(home&&bound&&rect.width&&rect.height&&(rect.top<bound.top-2||rect.bottom>bound.bottom+2))problems.push(desc+" crosses home stage");
    };
    if(!root||!visible(root))problems.push("Main content missing");
    if(document.documentElement.scrollWidth>width+2)problems.push("Document horizontal overflow");
    const selector=home?".topbar,.identity h1,.identity p,.orb,.joystick,.joy-label,.quick-actions,.ask-jerry,.dock":".page-top,.page-brand h1,.page-brand p,.portfolio-nav,.hero h2,.portfolio-hero h2,.page-hero h2,.section h3,.portfolio-card,.page-card,.card,.paid-card,.project-map,.project-map-label,.project-map-flow span,.actions .btn,.portfolio-nav a,.engagement-field input,.engagement-field select,.engagement-field textarea,.dock,.bottom-dock,.resume h1,.resume h2,.resume h3,.tools a,.tools button";
    for(const el of document.querySelectorAll(selector)){
      if(!visible(el))continue;
      const rect=el.getBoundingClientRect();
      const desc=(el.tagName+" "+(el.id||typeof el.className==="string"&&el.className||"")+" "+(el.innerText||"").slice(0,38)).trim();
      check(el,rect,desc);
      if(el.matches("h1,h2,h3,h4,.portfolio-nav a,.project-map-label,.project-map-flow span,.actions .btn,.tools a,.tools button,.identity p")){
        const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
        for(let n;n=walker.nextNode();){
          if(!n.textContent.trim())continue;
          const range=document.createRange();range.selectNodeContents(n);
          for(const text of range.getClientRects())check(el,text,desc+" text");
        }
      }
    }
    for(const img of document.images){
      if(visible(img)&&img.complete&&img.naturalWidth===0)problems.push("Image failed: "+img.getAttribute("src"));
    }
    if(document.body.classList.contains("interior-shell")){
      const main=document.querySelector("main.inner-app"),footer=document.querySelector(".interior-bottom"),dock=footer?.querySelector(".dock,.bottom-dock");
      const mr=main.getBoundingClientRect(),fr=footer?.getBoundingClientRect();
      if(!fr||mr.bottom>fr.top+1||fr.bottom>innerHeight+2)problems.push("Interior navigation overlaps content or leaves viewport");
      if(!dock||!visible(dock))problems.push("Interior navigation missing");
      else for(const item of dock.querySelectorAll("a,button")){
        const b=item.getBoundingClientRect(),i=item.querySelector("svg")?.getBoundingClientRect(),t=item.querySelector("span")?.getBoundingClientRect();
        if(b.height<43||b.width<43)problems.push("Dock touch target too small");
        if(i&&t&&(i.bottom>t.top+1||t.left<b.left-1||t.right>b.right+1||t.bottom>b.bottom+1))problems.push("Dock icon and label not vertically contained");
      }
      if(width<=500&&innerHeight>=600&&/\/(about|speakout|contact)\.html$/.test(location.pathname)){
        const primary=main.querySelector(".hero .actions .primary")?.getBoundingClientRect();
        if(primary&&primary.bottom>mr.bottom+1)problems.push("Key action below first mobile view");
      }
    }
    if(home){
      if(!visible(document.querySelector(".identity p")))problems.push("Career subtitle hidden");
      const items=[...document.querySelectorAll(".quick-actions,.ask-jerry,.dock")].map(e=>e.getBoundingClientRect());
      for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
        const a=items[i],b=items[j];
        if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)problems.push("Bottom controls overlap");
      }
    }
    return [...new Set(problems)];
  },isHome);
}

async function checkInteriorChat(page,label){
  const issues=[];
  const trigger=page.locator(".interior-bottom [data-open-ai]").first();
  if(!await trigger.count())return issues;
  await trigger.click();
  const modal=page.locator(".interior-ai.open");
  await modal.waitFor({state:"visible"});
  const inspect=()=>page.evaluate(()=>{
    const bad=[],height=window.visualViewport?.height||innerHeight,width=window.visualViewport?.width||innerWidth,top=window.visualViewport?.offsetTop||0;
    const panel=document.querySelector(".interior-ai .ai-card");
    const rect=panel.getBoundingClientRect();
    for(const selector of [".modal-close","#aiQuestion",".send-btn",".ai-privacy-note"]){
      const el=panel.querySelector(selector),b=el?.getBoundingClientRect();
      if(!b||b.width<=0||b.height<=0||b.left<rect.left-1||b.right>rect.right+1||b.top<rect.top-1||b.bottom>rect.bottom+1||b.left<-1||b.right>width+1||b.top<top-1||b.bottom>top+height+1)bad.push(selector+" outside chat viewport");
      if(b&&selector!==".ai-privacy-note"&&(b.height<43||b.width<43))bad.push(selector+" undersized");
    }
    return bad;
  });
  issues.push(...await inspect());
  await page.evaluate(()=>{
    const messages=document.querySelector(".interior-chat-body #aiMessages");
    const sample=document.createElement("div");
    sample.className="ai-message assistant display-test-sample";
    sample.textContent="Simulated long reply. ".repeat(170);
    messages.append(sample);
    const body=messages.closest(".interior-chat-body");body.scrollTop=body.scrollHeight;
  });
  issues.push(...await inspect());
  if(["iphone","desktop","compact"].includes(name))await page.screenshot({path:path.join(out,safeName(label+" chat")+".png"),animations:"disabled"});
  await page.evaluate(()=>document.querySelector(".display-test-sample")?.remove());
  await modal.locator(".modal-close").click();
  await modal.waitFor({state:"hidden"});
  return [...new Set(issues)];
}

(async()=>{
  const browser=await profile.engine.launch({headless:true});
  const context=await browser.newContext({...profile.options,reducedMotion:"reduce",serviceWorkers:"block"});
  await context.route("**/*",route=>route.request().url().startsWith(base)?route.continue():route.abort());
  const page=await context.newPage();const errors=[],failures=[];
  page.on("pageerror",e=>errors.push(e.message));
  try{
    for(const file of paths){
      errors.length=0;
      const response=await page.goto(base+file,{waitUntil:"load"});
      assert.ok(response?.ok(),file+" load failure");
      if(file==="index.html")await page.locator("#intro.done").waitFor({state:"attached"});
      const cv=file.startsWith("resume");
      for(const world of cv?["signature"]:worlds){
        for(const theme of cv?["day"]:["night","day"]){
          // Set attributes directly for display testing; separate acceptance suite tests switching.
          await page.evaluate(({world,theme})=>{
            document.documentElement.dataset.world=world;
            document.documentElement.dataset.theme=theme==="day"?"day":"";
            document.documentElement.dataset.motion="paused";
            window.scrollTo(0,0);
            const main=document.querySelector("main.inner-app");if(main)main.scrollTop=0;
          },{world,theme});
          const label=file+" / "+world+" / "+theme;
          const bad=await inspect(page,file==="index.html");
          if(file==="about.html"||(["speakout.html","contact.html","booking.html","impact.html","media.html","speaking.html","consulting.html"].includes(file)&&world==="signature"&&theme==="night"))bad.push(...await checkInteriorChat(page,label));
          if(errors.length)bad.push(...errors.map(x=>"JavaScript: "+x));
          const capture=bad.length||(["iphone","desktop"].includes(name)&&["index.html","about.html","speakout.html","contact.html","careers.html","projects.html","booking.html"].includes(file));
          if(capture)await page.screenshot({path:path.join(out,safeName(label)+".png"),animations:"disabled",fullPage:!["index.html","about.html","speakout.html","contact.html","booking.html"].includes(file)});
          if(bad.length)failures.push({label,issues:bad});
        }
      }
      console.log(name+": "+file+" checked");
    }
    fs.writeFileSync(path.join(out,"report.json"),JSON.stringify({profile:name,pages:paths.length,failures},null,2));
    assert.deepEqual(failures,[],"Display regressions");
    console.log("PASS "+name+" — "+paths.length+" pages, four worlds, both appearances (CVs retain print design)");
  }finally{await context.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
