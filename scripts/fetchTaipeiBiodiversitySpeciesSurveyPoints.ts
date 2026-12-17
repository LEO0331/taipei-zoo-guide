import {mkdir,mkdtemp,readFile} from 'node:fs/promises';
import path from 'node:path';
import {biodiversityResourceUrl,TAIPEI_BIODIVERSITY_DATASET_PAGE,TAIPEI_BIODIVERSITY_RESOURCES} from './biodiversityResources';
import {atomicWrite,boundedOfficialFetch,sha256} from './sourceAdmission';
import {decodeCsvBuffer,strictCsv} from '../src/utils/sourceCsv';
const retained=path.resolve('data/raw/taipei-biodiversity-species-survey-points');
async function main(){
 const parent=path.resolve('data/pending/taipei-biodiversity-species-survey-points');
 await mkdir(parent,{recursive:true});
 const dir=await mkdtemp(path.join(parent,'candidate-')),resources=[];
 for(const [name,rid,encoding] of TAIPEI_BIODIVERSITY_RESOURCES){
  const year=name.match(/\d{4}/)?.[0];if(!year)throw Error('Missing resource year');
  const file=year+'-'+name.replace(/[\\/:*?"<>|]/g,'-').trim()+'.csv',url=biodiversityResourceUrl(rid);
  const prior=decodeCsvBuffer(await readFile(path.join(retained,file))).text;
  const headers=Object.keys(strictCsv(prior)[0]);
  const bytes=await boundedOfficialFetch(url),decoded=decodeCsvBuffer(bytes),rows=strictCsv(decoded.text,headers);
  await atomicWrite(path.join(dir,file),bytes);
  resources.push({resourceName:name,resourceYear:Number(year),rid,url,file,fileSize:bytes.length,sha256:sha256(bytes),declaredEncoding:encoding,rows:rows.length});
 }
 await atomicWrite(path.join(dir,'source-metadata.json'),JSON.stringify({datasetPage:TAIPEI_BIODIVERSITY_DATASET_PAGE,sourceAgencyOfficial:'產業局動保處',downloadedAt:new Date().toISOString(),resources,notes:'Candidate only; historical surveys, not real-time wildlife locations.'},null,2)+'\n');
 console.log('Staged complete biodiversity candidate: '+dir+'; retained source unchanged.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
