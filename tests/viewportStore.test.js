import test from 'node:test';
import assert from 'node:assert/strict';
import { createViewportStore } from '../src/utils/viewportStore.js';

test('shares browser listeners, batches a resize burst and reports exact breakpoint changes',()=>{
 const listeners=new Map();let added=0,removed=0,scheduled;const target={innerWidth:769,innerHeight:800,devicePixelRatio:1,addEventListener:(name,fn)=>{listeners.set(name,fn);added++;},removeEventListener:(name)=>{listeners.delete(name);removed++;}};
 const store=createViewportStore(target,(fn)=>{scheduled=fn;return 1;},()=>{});let a=0,b=0;
 const offA=store.subscribe(()=>a++),offB=store.subscribe(()=>b++);assert.equal(added,2);
 const before=store.getSnapshot();listeners.get('resize')();listeners.get('resize')();target.innerWidth=768;scheduled();assert.equal(a,1);assert.equal(b,1);assert.equal(store.getSnapshot().ancho,768);assert.notEqual(store.getSnapshot(),before);
 const same=store.getSnapshot();listeners.get('resize')();scheduled();assert.equal(store.getSnapshot(),same);assert.equal(a,1);
 offA();assert.equal(removed,0);offB();assert.equal(removed,2);
});
