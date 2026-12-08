"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const domain="https://offorka.speakoutmentalhealth.org/";
test("sitemap pages, canonical metadata, internal links and cache assets exist",()=>{
  const urls=[...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
  assert.equal(urls.length,24);assert.equal(new Set(urls).size,urls.length);
  const pages=new Map(urls.map(url=>[url.slice(domain.length)||"index.html",read(url.slice(domain.length)||"index.html")]));
  for(const [file,html] of pages){
    const canonical=domain+(file==="index.html"?"":file);
    assert.ok(html.includes('rel="canonical" href="'+canonical+'"'),file+" canonical");
    assert.ok(html.includes('name="description"'),file+" description");
    for(const m of html.matchAll(/<(?:a|link|img|script|source)\b[^>]*?\s(?:href|src)=["']([^"']+)["']/gi)){
      const value=m[1];
      if(value==="#")assert.fail(file+" placeholder link");
      const url=new URL(value,domain+file);
      if(url.origin!==new URL(domain).origin)continue;
      const target=url.pathname.slice(1)||"index.html";
      assert.ok(fs.existsSync(path.join(root,target)),file+" → "+target);
      if(url.hash&&pages.has(target)){
        const id=decodeURIComponent(url.hash.slice(1));
        const escaped=id.replace(/[.*+?^$\{\}()|[\]\\]/g,"\\$&");
        assert.match(pages.get(target),new RegExp('id=["\']'+escaped+'["\']'),file+" → "+target+"#"+id);
      }
    }
  }
  const cache=[...read("sw.js").matchAll(/'\.\/([^']*)'/g)].map(m=>m[1]||"index.html");
  for(const p of cache)assert.ok(fs.existsSync(path.join(root,p)),p);
  for(const p of ["js/home.js","js/main.js","js/world-switcher.js","js/booking-paid.js","js/engagement.js","functions/index.js","sw.js"])new vm.Script(read(p),{filename:p});
});
test("payment cards use existing distinct allowlisted destinations; no false payment success",()=>{
  const html=read("booking.html"),js=read("js/booking-paid.js"),confirmation=read("booking-confirmation.html");
  const urls=[...html.matchAll(/data-paylink="([^"]+)"/g)].map(x=>x[1]);
  assert.deepEqual(urls.sort(),["https://paystack.shop/pay/institute","https://paystack.shop/pay/lets-talk","https://paystack.shop/pay/public"]);
  assert.ok(js.includes("bookingPayButton.href = paylink"));
  assert.ok(js.includes("ALLOWED_PAYMENT_LINKS.has(paylink)"));
  assert.ok(confirmation.includes("This page does not verify a payment."));
  assert.ok(!confirmation.includes("Your payment has been confirmed."));
});
function makeAI({key="test",fetchImpl}={}){
  let handler,config,calls=0,last;
  const functions={runWith:c=>{config=c;return {https:{onRequest:h=>{handler=h;return h}}}}};
  const fetch=async(url,opts)=>{calls++;last=JSON.parse(opts.body);if(fetchImpl)return fetchImpl(url,opts);return {ok:true,json:async()=>({output:[{type:"message",content:[{type:"output_text",text:"Mock reply"}]}]})}};
  const sandbox={require:()=>functions,exports:{},process:{env:{OPENAI_API_KEY:key}},fetch,AbortSignal:{timeout:()=>({})}};
  vm.runInNewContext(read("functions/index.js"),sandbox);
  async function request(overrides={}){
    const result={headers:{}};
    const res={set(k,v){result.headers[k]=v;return this},status(n){result.status=n;return this},json(x){result.body=x;return this},send(x){result.body=x;return this}};
    await handler({headers:{origin:"https://offorka.speakoutmentalhealth.org","content-type":"application/json"},method:"POST",body:{question:"What services are available?"},ip:"test-1",...overrides},res);
    return result;
  }
  return {request,calls:()=>calls,last:()=>last,config};
}
test("AI rejects invalid requests before upstream use",async()=>{
  const ai=makeAI();
  const cases=[
    [{headers:{origin:"https://untrusted.example","content-type":"application/json"}},403],
    [{headers:{"content-type":"application/json"}},403],
    [{method:"OPTIONS"},204],[{method:"GET"},405],
    [{headers:{origin:domain.slice(0,-1),"content-type":"text/plain"}},415],
    [{rawBody:{length:17000}},413],[{body:{question:" "}},400],[{body:{question:"x".repeat(2001)}},400]
  ];
  for(const [req,status] of cases)assert.equal((await ai.request(req)).status,status);
  assert.equal(ai.calls(),0);
});
test("AI bounded requests, privacy settings, and rate limiting",async()=>{
  const ai=makeAI();const result=await ai.request();assert.equal(result.status,200);assert.equal(result.body.answer,"Mock reply");
  assert.equal(ai.last().store,false);assert.equal(ai.last().max_output_tokens,450);assert.equal(ai.config.maxInstances,2);
  for(let i=0;i<5;i++)assert.equal((await ai.request()).status,200);
  assert.equal((await ai.request()).status,429);assert.equal(ai.calls(),6);
});
test("missing secret and upstream errors fail safely",async()=>{
  const noKey=makeAI({key:""});assert.equal((await noKey.request()).status,503);assert.equal(noKey.calls(),0);
  const failure=makeAI({fetchImpl:async()=>({ok:false})});assert.equal((await failure.request()).status,503);
  const exception=makeAI({fetchImpl:async()=>{throw Error("mock private failure")}});const r=await exception.request();assert.equal(r.status,503);assert.ok(!JSON.stringify(r.body).includes("mock private failure"));
});
