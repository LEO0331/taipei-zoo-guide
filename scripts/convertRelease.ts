
import {mkdtemp,rename,rm,readFile,readdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {sha256,atomicWrite} from './sourceAdmission';
import {validateDataset,datasetPaths,type DatasetKey} from '../src/data/datasetRepository';
const output=resolve('public/data'),stage=await mkdtemp(resolve('public/.data-candidate-')),backup=stage+'-prior';
const names=['convertZooAnimalData','convertZooExhibitAreas','convertZooEvents','convertZooPlants','buildZooPlantSummary','convertTaipeiBiodiversitySpeciesSurveyPoints','buildTaipeiBiodiversitySpeciesSurveyPointSummary','convertRiverfrontBirdObservations','convertRiverfrontReptileObservations','buildZooGuideSummary'];
let retained=false;
try{
 const sourceCheck=spawnSync(process.execPath,['scripts/verifyRetainedSources.mjs'],{stdio:'inherit'});
 if(sourceCheck.status!==0)throw Error('Retained source admission failed');
 for(const name of names){
  const result=spawnSync(process.execPath,['--import','tsx','scripts/'+name+'.ts'],{stdio:'inherit',env:{...process.env,ZOO_OUTPUT_DIR:stage}});
  if(result.status!==0)throw Error('Conversion failed: '+name);
 }
 for(const [key,path] of Object.entries(datasetPaths)){
  const data=validateDataset(key as DatasetKey,JSON.parse(await readFile(join(stage,path.slice(5)),'utf8')));
  if(Array.isArray(data)&&!data.length)throw Error('Unexpected empty dataset: '+key);
 }
 const policy=JSON.parse(await readFile('config/publication-allowlist.json','utf8'));
 const walk=async(dir:string,prefix=''):Promise<string[]>=>{
  const result:string[]=[];
  for(const e of await readdir(dir,{withFileTypes:true})){const path=prefix+e.name;if(e.isDirectory())result.push(...await walk(join(dir,e.name),path+'/'));else if(e.isFile())result.push(path);else throw Error('Unexpected conversion entry');}
  return result.sort();
 };
 if(JSON.stringify(await walk(stage))!==JSON.stringify([...policy.allowed].sort()))throw Error('Incomplete staged output');
 const accepted=JSON.parse(await readFile('config/retained-sources.json','utf8'));
 const report=JSON.parse(await readFile(join(stage,'conversion-report.json'),'utf8'));
 report.retainedSourceHashes=Object.fromEntries(await Promise.all(Object.keys(accepted.blobs).map(async path=>[path,sha256(await readFile(path))])));
 await atomicWrite(join(stage,'conversion-report.json'),JSON.stringify(report,null,2)+'\n');
 await rename(output,backup);retained=true;
 try{await rename(stage,output);}catch(error){await rename(backup,output);retained=false;throw error;}
 await rm(backup,{recursive:true,force:true});retained=false;
 console.log('Validated complete candidate conversion; working directory replaced.');
}finally{
 await rm(stage,{recursive:true,force:true});
 if(retained)console.error('Prior output retained at '+backup+'; restore manually if needed.');
}
