import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import { installRequestCoordinator } from '../src/services/requestCoordinator.js';

function fixture() {
  const calls = [];
  const api = axios.create({ baseURL:'http://example.test/api', adapter:(config) => new Promise((resolve,reject) => calls.push({config,resolve:(data={rows:[1]})=>resolve({data,status:200,statusText:'OK',headers:{},config}),reject})) });
  const metrics=[];
  const coordinator=installRequestCoordinator(api,{apiBase:'http://example.test/api',onMetric:(m)=>metrics.push(m)});
  return {api,calls,metrics,coordinator};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('shares pending identical GETs, isolates returned objects and never stores completed data', async()=>{
 const {api,calls,metrics}=fixture();const a=api.get('/users'),b=api.get('/users');await tick();assert.equal(calls.length,1);calls[0].resolve();const [x,y]=await Promise.all([a,b]);x.data.rows.push(2);assert.deepEqual(y.data.rows,[1]);assert.equal(metrics.filter(m=>m.type==='shared').length,1);
 const c=api.get('/users');await tick();assert.equal(calls.length,2);calls[1].resolve();await c;
});
test('separates identities, filters and timeouts',async()=>{
 const {api,calls}=fixture();const requests=[api.get('/users',{headers:{Authorization:'Bearer A'}}),api.get('/users',{headers:{Authorization:'Bearer B'}}),api.get('/users',{params:{page:2}}),api.get('/users',{timeout:1000})];await tick();assert.equal(calls.length,4);calls.forEach(c=>c.resolve());await Promise.all(requests);
});
test('does not share calls with an AbortSignal or binary responses',async()=>{
 const {api,calls}=fixture();const requests=[api.get('/users',{signal:new AbortController().signal}),api.get('/users',{signal:new AbortController().signal}),api.get('/users',{responseType:'blob'}),api.get('/users',{responseType:'blob'})];await tick();assert.equal(calls.length,4);calls.forEach(c=>c.resolve());await Promise.all(requests);
});
test('mutation invalidates pending reads without cancelling other callers',async()=>{
 const {api,calls}=fixture();const first=api.get('/users');await tick();const write=api.put('/users/1',{name:'Nuevo'});await tick();const next=api.get('/users');await tick();assert.equal(calls.length,3);calls.forEach(c=>c.resolve());await Promise.all([first,write,next]);
});
test('errors are not cached and can be retried',async()=>{
 const {api,calls}=fixture();const first=api.get('/users');const rejected=assert.rejects(first,/falló/);await tick();calls[0].reject(new Error('falló'));await rejected;const next=api.get('/users');await tick();assert.equal(calls.length,2);calls[1].resolve();await next;
});
test('ignores external APIs and can be disposed',async()=>{
 const {api,calls,coordinator}=fixture();const requests=[api.get('http://external.test/api/users'),api.get('http://external.test/api/users')];await tick();assert.equal(calls.length,2);calls.forEach(c=>c.resolve());await Promise.all(requests);coordinator.dispose();const a=api.get('/users'),b=api.get('/users');await tick();assert.equal(calls.length,4);calls.slice(2).forEach(c=>c.resolve());await Promise.all([a,b]);
});
