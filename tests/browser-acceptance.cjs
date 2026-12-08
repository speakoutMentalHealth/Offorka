"use strict";
const assert = require("node:assert/strict");
const { chromium, webkit, devices } = require("playwright");
const BASE = process.env.PORTFOLIO_TEST_URL || "http://127.0.0.1:8080/";
const expectedWorlds = ["signature","holographic","emerald","platinum"];
const paymentLinks = ["https://paystack.shop/pay/public","https://paystack.shop/pay/institute","https://paystack.shop/pay/lets-talk"];
async function assertHomeLayout(page, contextLabel) {
  const failures=await page.evaluate(()=>{
    const bad=[];
    const q=s=>document.querySelector(s);
    const box=e=>e.getBoundingClientRect();
    const bounds=box(q(".os"));
    const header=box(q(".topbar"));
    const quick=box(q(".quick-actions"));
    const ai=box(q(".ask-jerry"));
    const dock=box(q(".dock"));
    const face=box(q(".joy-face"));
    const center=box(q(".joystick"));
    const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
    const inside=(a,b)=>a.left>=b.left-1&&a.top>=b.top-1&&a.right<=b.right+1&&a.bottom<=b.bottom+1;
    const textRects=e=>{const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);const out=[];for(let n; n=walker.nextNode();){if(!n.textContent.trim())continue;const range=document.createRange();range.selectNodeContents(n);out.push(...range.getClientRects());}return out;};
    if(overlap(quick,ai)||overlap(quick,dock)||overlap(ai,dock))bad.push("Bottom controls overlap");
    for(const element of [q(".topbar"),q(".quick-actions"),q(".ask-jerry"),q(".dock")])if(!inside(box(element),bounds))bad.push(element.className+" outside home");
    if(getComputedStyle(q(".identity p")).display==="none")bad.push("Professional subtitle hidden");
    const caption=box(q(".joy-label"));
    if(caption.height>center.height*.44)bad.push("Central caption too large");
    if(!inside(caption,center))bad.push("Central caption outside joystick");
    if(!inside(face,center))bad.push("Portrait outside joystick");
    for(const orb of document.querySelectorAll(".orb")){
      const orbBox=box(orb),label=orb.querySelector("b"),icon=orb.querySelector("svg");
      if(!inside(orbBox,bounds))bad.push(orb.dataset.orb+" outside home");
      if(overlap(orbBox,header)||overlap(orbBox,quick)||overlap(orbBox,ai)||overlap(orbBox,dock))bad.push(orb.dataset.orb+" overlaps interface");
      if(overlap(box(label),face)||overlap(box(icon),face))bad.push(orb.dataset.orb+" obscured by portrait");
      for(const rect of textRects(label)){
        if(!inside(rect,orbBox))bad.push(orb.dataset.orb+" text outside sphere bounds");
        if(document.documentElement.dataset.world==="signature"){
          const cx=(orbBox.left+orbBox.right)/2,cy=(orbBox.top+orbBox.bottom)/2,rx=orbBox.width/2,ry=orbBox.height/2;
          for(const x of [rect.left,rect.right])for(const y of [rect.top,rect.bottom]){
            if(((x-cx)/rx)**2+((y-cy)/ry)**2>1.04)bad.push(orb.dataset.orb+" label crosses circular edge");
          }
        }
      }
    }
    return [...new Set(bad)];
  });
  assert.deepEqual(failures,[],contextLabel+" layout integrity");
}
async function run(engine, device) {
  const browser = await engine.launch({headless:true});
  const context = await browser.newContext({...device,reducedMotion:"reduce",serviceWorkers:"block"});
  const errors = [];
  await context.route("**/*", route => {
    const url = route.request().url();
    if (url.startsWith(BASE)) return route.continue();
    if (url === "https://us-central1-speaakout-portal.cloudfunctions.net/askJerry") {
      return route.fulfill({status:200,contentType:"application/json",headers:{"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type"},body:JSON.stringify({answer:"Test response; no external AI request made."})});
    }
    return route.abort();
  });
  const observe = page => page.on("pageerror",e=>errors.push(e.message));
  try {
    for (const world of expectedWorlds) {
      const page = await context.newPage();observe(page);
      await page.goto(BASE+"index.html",{waitUntil:"domcontentloaded"});
      await page.locator("#intro.done").waitFor({state:"attached"});
      assert.equal(await page.locator("html").getAttribute("data-world"),world);
      assert.equal(await page.locator("html").getAttribute("data-motion"),"paused");
      assert.equal(await page.locator("[data-orb]").count(),4);
      for (const dir of ["up","left","right","down"]) {
        const orb = page.locator('[data-orb="'+dir+'"]');
        assert.ok(await orb.isVisible(),world+" "+dir+" visible");
        const bounds=await orb.boundingBox(), viewport=page.viewportSize();
        assert.ok(bounds&&bounds.width>=44&&bounds.height>=44,world+" "+dir+" touch target");
        assert.ok(bounds.x>=-1&&bounds.y>=-1&&bounds.x+bounds.width<=viewport.width+1&&bounds.y+bounds.height<=viewport.height+1,world+" "+dir+" stays in viewport");
      }
      await assertHomeLayout(page,world+" paused");
      await page.emulateMedia({reducedMotion:"no-preference"});
      await page.waitForFunction(()=>document.documentElement.dataset.motion==="active");
      for(const phase of [0,3500,7000,10500,14000,17500,21000,24500]) {
        await page.evaluate(time=>{for(const orb of document.querySelectorAll(".orb"))for(const animation of orb.getAnimations()){animation.pause();animation.currentTime=time;}},phase);
        await assertHomeLayout(page,world+" orbit phase "+phase);
      }
      await page.emulateMedia({reducedMotion:"reduce"});
      await page.waitForFunction(()=>document.documentElement.dataset.motion==="paused");
      await page.reload({waitUntil:"domcontentloaded"});
      assert.equal(await page.locator("html").getAttribute("data-world"),world);
      await page.locator("#themeBtn").click();
      assert.equal(await page.locator("html").getAttribute("data-theme"),"day");
      await assertHomeLayout(page,world+" day");
      await page.locator("#themeBtn").click();
      assert.equal(await page.locator("html").getAttribute("data-theme"),"");
      await page.locator("#openMenu").click();
      await page.locator("#menu.open").waitFor();
      assert.ok(await page.locator("#worldPreference").isVisible());
      await page.keyboard.press("Escape");
      await page.locator("#menu.open").waitFor({state:"detached"});
      await page.locator('[data-orb="left"]').click();
      await page.waitForURL("**/technology.html");
      assert.equal(await page.locator("html").getAttribute("data-world"),world);
      await page.goto(BASE+"human-development.html",{waitUntil:"domcontentloaded"});
      assert.ok(await page.getByRole("heading",{name:"Professional services"}).isVisible());
      await page.close();
    }
    const page=await context.newPage();observe(page);
    await page.goto(BASE+"contact.html?service=human-development#engagement-brief");
    assert.equal(await page.locator("#engagementService").inputValue(),"human-development");
    await page.locator("#engagementName").fill("Mock visitor");
    await page.locator("#engagementDetails").fill("A sample professional enquiry.");
    await page.locator("#engagementForm button[type=submit]").click();
    await page.locator("#engagementHandoff").waitFor();
    assert.ok((await page.locator("#engagementWhatsApp").getAttribute("href")).includes("Mock%20visitor"));
    await page.locator("#engagementDetails").fill("Edited sample");
    assert.equal(await page.locator("#engagementHandoff").isVisible(),false);
    await page.goto(BASE+"index.html");
    await page.locator("#intro.done").waitFor({state:"attached"});
    await page.locator(".ask-jerry[data-open-ai]").click();
    await page.locator("#aiModal.open").waitFor();
    assert.ok(await page.locator(".ai-privacy-note").isVisible());
    await page.locator("#aiQuestion").fill("What are the two career pathways?");
    await page.locator("#aiForm button[type=submit]").click();
    await page.getByText("Test response; no external AI request made.",{exact:true}).waitFor();
    await page.keyboard.press("Escape");
    await page.locator("#aiModal.open").waitFor({state:"detached"});
    await page.goto(BASE+"booking.html");
    const paid=page.locator("[data-paid-booking]");
    assert.equal(await paid.count(),3);
    for(let i=0;i<3;i++){
      await paid.nth(i).click();
      await page.locator("#bookingModal.open").waitFor();
      const configured=await paid.nth(i).getAttribute("data-paylink");
      assert.ok(paymentLinks.includes(configured));
      assert.equal(await page.locator("#bookingPayButton").getAttribute("href"),configured);
      const close=page.locator(".booking-close");
      const closeBox=await close.boundingBox(), view=page.viewportSize();
      assert.ok(closeBox&&closeBox.x>=0&&closeBox.y>=0&&closeBox.width>=44&&closeBox.height>=44&&closeBox.x+closeBox.width<=view.width+1&&closeBox.y+closeBox.height<=view.height+1,"Booking close control stays reachable within the viewport");
      await page.locator(".booking-panel-content").evaluate(el=>{el.scrollTop=el.scrollHeight});
      const afterScroll=await close.boundingBox();
      assert.ok(afterScroll&&Math.abs(afterScroll.y-closeBox.y)<2,"Booking close control remains stationary while content scrolls");
      await close.click();
      await page.locator("#bookingModal.open").waitFor({state:"detached"});
    }
    await page.goto(BASE+"booking-confirmation.html");
    assert.ok(await page.getByText("This page does not verify a payment.",{exact:false}).isVisible());
    for(const name of ["resume.html","resume-ict.html","resume-human-development.html"]){
      await page.goto(BASE+name);
      await page.evaluate(()=>{window.print=()=>{window.__printRequested=true}});
      await page.locator("#printCV").click();
      assert.ok(await page.evaluate(()=>window.__printRequested));
      await page.emulateMedia({media:"print"});
      assert.equal(await page.locator(".tools").isVisible(),false);
      await page.emulateMedia({media:"screen"});
    }
    assert.deepEqual(errors,[],"Uncaught browser JavaScript errors");
    console.log("Passed: "+engine.name()+" "+JSON.stringify(device.viewport)+" — four worlds, navigation, enquiry drafts, payment destinations, CV print hooks");
  } finally {await context.close();await browser.close();}
}
(async()=>{
  await run(chromium,{viewport:{width:1280,height:900}});
  await run(chromium,{viewport:{width:360,height:640},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await run(webkit,devices["iPhone 13"]);
  await run(webkit,{...devices["iPhone 13"],viewport:{width:390,height:665}});
  await run(chromium,{viewport:{width:320,height:600},isMobile:true,hasTouch:true,deviceScaleFactor:2});
})().catch(error=>{console.error(error);process.exitCode=1});
