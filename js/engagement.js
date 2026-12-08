/* Prepare a local enquiry; no tracking, storage, or automatic transmission. */
(function(){
"use strict";
const form=document.getElementById("engagementForm");
if(!form)return;
const service=form.elements.namedItem("service");
const allowed=["technology","human-development","speaking","training","partnership","media","consulting","concierge"];
const requested=new URLSearchParams(location.search).get("service");
if(allowed.includes(requested))service.value=requested;
else if(location.hash==="#technology-enquiries")service.value="technology";
const preview=document.getElementById("engagementPreview"),panel=document.getElementById("engagementHandoff"),email=document.getElementById("engagementEmail"),wa=document.getElementById("engagementWhatsApp"),status=document.getElementById("engagementStatus");
function invalidate(){panel.hidden=true;preview.textContent="";email.removeAttribute("href");wa.removeAttribute("href");status.textContent=""}
form.addEventListener("input",invalidate);
form.addEventListener("submit",event=>{
event.preventDefault();
if(!form.reportValidity())return;
const name=String(form.elements.namedItem("name").value).trim(),organization=String(form.elements.namedItem("organization").value).trim(),details=String(form.elements.namedItem("details").value).trim(),timeline=String(form.elements.namedItem("timeline").value).trim();
if(!name||!details){status.textContent="Please enter your name and a brief description.";return}
if(!allowed.includes(service.value)){status.textContent="Choose an engagement type.";return}
const label=service.options[service.selectedIndex].text;
const body=["Hello Jerry,","I would like to discuss "+label.toLowerCase()+".","Name: "+name,organization?"Organisation: "+organization:"",timeline?"Preferred timeline: "+timeline:"","Brief: "+details].filter(Boolean).join("\n");
preview.textContent=body;
email.href="mailto:speaaakout@gmail.com?subject="+encodeURIComponent("Portfolio enquiry — "+label)+"&body="+encodeURIComponent(body);
wa.href="https://wa.me/2348118103510?text="+encodeURIComponent(body);
panel.hidden=false;status.textContent="Your draft is ready. Choose email or WhatsApp to review and send it yourself.";
preview.focus({preventScroll:false});
});
document.getElementById("engagementCopy")?.addEventListener("click",async()=>{
try{await navigator.clipboard.writeText(preview.textContent);status.textContent="Draft copied."}catch{status.textContent="Copy is unavailable. Select the draft text manually or use email or WhatsApp."}
});
form.hidden=false;
})();
