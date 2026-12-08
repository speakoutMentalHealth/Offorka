"use strict";
const assert = require("node:assert/strict");
const { chromium, webkit, devices } = require("playwright");
const BASE = process.env.PORTFOLIO_TEST_URL || "http://127.0.0.1:8080/";
const expectedWorlds = ["signature","holographic","emerald","platinum"];
const paymentLinks = ["https://paystack.shop/pay/public","https://paystack.shop/pay/institute","https://paystack.shop/pay/lets-talk"];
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
      await page.reload({waitUntil:"domcontentloaded"});
      assert.equal(await page.locator("html").getAttribute("data-world"),world);
      await page.locator("#themeBtn").click();
      assert.equal(await page.locator("html").getAttribute("data-theme"),"day");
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
      await page.locator(".booking-close").click();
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
})().catch(error=>{console.error(error);process.exitCode=1});
