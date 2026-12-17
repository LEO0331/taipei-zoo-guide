import { mkdir, mkdtemp } from 'node:fs/promises';
import path from 'node:path';
import { atomicWrite,boundedOfficialFetch,sha256,validatePage } from './sourceAdmission';

const resourceId=process.env.RESOURCE_ID??'6afa114d-38a2-4e3c-9cfd-29d3bd26b65b';
const apiBase=process.env.TAIPEI_OPEN_DATA_API??'https://data.taipei/api/v1/dataset';
const limit=Number(process.env.PAGE_LIMIT??1000);
if(!Number.isSafeInteger(limit)||limit<1||limit>1000)throw Error('Invalid PAGE_LIMIT');
async function main(){
  const parent=path.resolve('data/pending/zoo-animals');
  await mkdir(parent,{recursive:true});
  const dir=await mkdtemp(path.join(parent,'candidate-'));
  const pages:Array<{file:string;count:number;offset:number;sha256:string;bytes:number}>=[];
  let offset=0,total=0,expected:number|undefined;
  for(let iteration=0;iteration<200;iteration++){
    const url=new URL(apiBase+'/'+encodeURIComponent(resourceId));
    url.searchParams.set('scope','resourceAquire');url.searchParams.set('limit',String(limit));url.searchParams.set('offset',String(offset));
    const bytes=await boundedOfficialFetch(url.href);
    const page=validatePage(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)),offset,limit);
    const r=page.result;
    if(expected!==undefined&&expected!==r.count)throw Error('Source count changed during pagination');
    expected=r.count;
    const file='page-'+String(offset).padStart(5,'0')+'.json';
    await atomicWrite(path.join(dir,file),bytes);
    pages.push({file,count:r.results.length,offset,sha256:sha256(bytes),bytes:bytes.length});
    total+=r.results.length;
    if(total===expected){
      if(!total)throw Error('Empty candidate requires explicit source review');
      await atomicWrite(path.join(dir,'resource-index.json'),JSON.stringify({resourceId,apiBase,fetchedAt:new Date().toISOString(),total,pages},null,2)+'\n');
      console.log('Staged complete animal candidate ('+total+' records): '+dir+'; retained sources unchanged.');
      return;
    }
    if(r.results.length!==r.limit)throw Error('Unexpected short page before end of source');
    offset+=r.limit;
  }
  throw Error('Pagination limit exceeded');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
