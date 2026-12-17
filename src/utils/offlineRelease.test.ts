import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash,webcrypto} from 'node:crypto';

function simulator(){
 const source=readFileSync('public/service-worker.js','utf8'),body='synthetic verified bytes',path='index.html',scope='https://example.test/zoo/';
 const hash=createHash('sha256').update(body).digest('hex');
 const release='a'.repeat(64),current='taipei-zoo-guide-release-'+release,prior='taipei-zoo-guide-v7';
 const manifest={release,required:[path],assets:{[path]:{sha256:hash,bytes:Buffer.byteLength(body)}}};
 const stores=new Map<string,Map<string,Response>>([[prior,new Map()],['sibling-pages-app',new Map()]]);
 const handlers:Record<string,(event:unknown)=>void>={};
 let valid=false,claimed=false;
 runInNewContext(source.replace('/* RELEASE_MANIFEST */ null',JSON.stringify(manifest)),{
  URL,Response,Uint8Array,crypto:webcrypto,
  self:{registration:{scope},clients:{claim:async()=>{claimed=true;}},addEventListener:(name:string,handler:(event:unknown)=>void)=>{handlers[name]=handler;}},
  caches:{open:async(name:string)=>{if(!stores.has(name))stores.set(name,new Map());const store=stores.get(name)!;return {put:async(key:string,response:Response)=>{store.set(key,response.clone());},match:async(key:string)=>store.get(key)?.clone()};},delete:async(name:string)=>stores.delete(name),keys:async()=>[...stores.keys()]},
  fetch:async()=>new Response(valid?body:'corrupt')
 });
 const dispatch=(name:string)=>{let promise:Promise<unknown>|undefined;handlers[name]({waitUntil:(p:Promise<unknown>)=>{promise=p;}});return promise!;};
 return {stores,current,prior,dispatch,setValid:()=>{valid=true;},claimed:()=>claimed,body};
}
describe('offline release state machine',()=>{
 it('failed installation leaves prior release and sibling app untouched',async()=>{
  const sim=simulator();
  await expect(sim.dispatch('install')).rejects.toThrow();
  expect(sim.stores.has(sim.prior)).toBe(true);
  expect(sim.stores.has(sim.current)).toBe(false);
  expect(sim.claimed()).toBe(false);
 });
 it('activates only after verified installation and cleans only own old cache',async()=>{
  const sim=simulator();sim.setValid();
  await sim.dispatch('install');expect(sim.stores.has(sim.prior)).toBe(true);
  expect(await sim.stores.get(sim.current)?.get('https://example.test/zoo/index.html')?.text()).toBe(sim.body);
  await sim.dispatch('activate');expect(sim.stores.has(sim.prior)).toBe(false);
  expect(sim.stores.has('sibling-pages-app')).toBe(true);expect(sim.claimed()).toBe(true);
 });
});
