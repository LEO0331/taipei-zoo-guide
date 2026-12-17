import { createHash, randomUUID } from 'node:crypto';
import { mkdir, rename, writeFile, rm } from 'node:fs/promises';
import { dirname } from 'node:path';
export const sha256 = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex');
export function conversionTime(): Date {
  const epoch=process.env.SOURCE_DATE_EPOCH;
  if(epoch===undefined)return new Date();
  if(!/^\d+$/.test(epoch)||!Number.isSafeInteger(Number(epoch)))throw Error('Invalid SOURCE_DATE_EPOCH');
  const date=new Date(Number(epoch)*1000);
  if(!Number.isFinite(date.getTime()))throw Error('Invalid SOURCE_DATE_EPOCH');
  return date;
}
export async function atomicWrite(path:string,bytes:string|Uint8Array,publish=rename){
  await mkdir(dirname(path),{recursive:true});
  const temp=path+'.'+randomUUID()+'.tmp';
  try{await writeFile(temp,bytes,{flag:'wx'});await publish(temp,path);}
  finally{await rm(temp,{force:true});}
}
export async function boundedOfficialFetch(url:string,limit=25_000_000,fetcher:typeof fetch=fetch):Promise<Uint8Array>{
  const parsed=new URL(url);
  if(parsed.protocol!=='https:'||parsed.hostname!=='data.taipei'||parsed.username||parsed.password)throw Error('Unapproved official-source host');
  const response=await fetcher(parsed,{signal:AbortSignal.timeout(30000),redirect:'error'});
  if(!response.ok||!response.body||Number(response.headers.get('content-length')??0)>limit)throw Error('Official source unavailable or oversized');
  const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
  try{for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>limit)throw Error('Official source oversized');chunks.push(part.value);}return Buffer.concat(chunks);}
  finally{await reader.cancel();}
}
type Page={result:{count:number;limit:number;offset:number;results:Record<string,unknown>[]} };
export function validatePage(value:unknown,offset:number,maxLimit:number):Page {
  const root=value as Partial<Page>|null;
  const r=root?.result;
  if(!r||!Number.isSafeInteger(r.count)||r.count<0||!Number.isSafeInteger(r.limit)||r.limit<1||r.limit>maxLimit||r.offset!==offset||!Array.isArray(r.results)||r.results.length>r.limit||!r.results.every(row=>row&&typeof row==='object'&&!Array.isArray(row)))throw Error('Invalid official API page');
  if(offset>r.count||offset+r.results.length>r.count||(!r.results.length&&offset<r.count))throw Error('Inconsistent official API count');
  return root as Page;
}

/** Stable content identity plus duplicate occurrence; retained UI IDs remain backward-compatible. */
export function sourceIdentities<T extends Record<string,unknown>>(source:string,rows:readonly T[]):string[]{
 const occurrences=new Map<string,number>();
 return rows.map(row=>{const canonical=JSON.stringify(Object.keys(row).sort().map(key=>[key,row[key]]));const hash=sha256(JSON.stringify([source,canonical]));const occurrence=(occurrences.get(hash)??0)+1;occurrences.set(hash,occurrence);return hash+'-'+occurrence;});
}
