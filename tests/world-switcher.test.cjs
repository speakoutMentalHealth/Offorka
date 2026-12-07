const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname,'../js/world-switcher.js'),'utf8');
const storage = () => {
  const map = new Map();
  return {getItem:k=>map.has(k)?map.get(k):null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
};
function load(session, local, withMenu=false) {
  const events = {}, root = {dataset:{}};
  const select = {value:'',addEventListener:(key,fn)=>events.change=fn};
  const status = {textContent:''};
  const document = {documentElement:root,readyState:'complete',getElementById:id=>withMenu?(id==='worldPreference'?select:status):null};
  const window = {sessionStorage:session,localStorage:local,addEventListener:(key,fn)=>(events[key]??=[]).push(fn)};
  vm.runInNewContext(source,{window,document});
  return {world:()=>root.dataset.world,choose(value){select.value=value;events.change()},restore(){for(const fn of events.pageshow||[])fn()}};
}
test('new tabs rotate and refresh/navigation do not advance',()=>{
  const local=storage();
  for(const expected of ['signature','holographic','emerald','platinum','signature']){
    const session=storage();
    assert.equal(load(session,local).world(),expected);
    assert.equal(load(session,local).world(),expected);
    const page=load(session,local);
    page.restore();
    assert.equal(page.world(),expected);
  }
});
test('fixed world persists and auto resumes without changing the active tab',()=>{
  const local=storage(), session=storage(), page=load(session,local,true);
  page.choose('platinum');
  assert.equal(page.world(),'platinum');
  assert.equal(load(storage(),local).world(),'platinum');
  page.choose('auto');
  assert.equal(load(session,local).world(),'platinum');
  assert.equal(load(storage(),local).world(),'holographic');
});
test('unavailable storage keeps the signature fallback',()=>{
  const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')},removeItem(){throw Error('blocked')}};
  assert.equal(load(blocked,blocked).world(),'signature');
});
test('invalid stored values recover safely',()=>{
  const local=storage(), session=storage();
  local.setItem('offorka-last-world-v1','unknown');
  local.setItem('offorka-world-lock-v1','unknown');
  session.setItem('offorka-active-world-v1','unknown');
  assert.equal(load(session,local).world(),'signature');
});
