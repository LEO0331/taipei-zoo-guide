
import {assetPath} from '../utils/assets';
import {validateDataset} from './datasetRepository';
import type {TaipeiBiodiversitySpeciesSurveyPointRecord} from '../models';
export async function loadBiodiversityYear(year:string,signal?:AbortSignal):Promise<TaipeiBiodiversitySpeciesSurveyPointRecord[]>{
 if(!/^(?:19\d{2}|20\d{2}|2100|unknown)$/.test(year))throw Error('Invalid survey year');
 if(signal?.aborted)throw Error('Cancelled');
 const worker=new Worker(new URL('./biodiversityWorker.ts',import.meta.url),{type:'module'});
 return new Promise((resolve,reject)=>{
  const finish=()=>{clearTimeout(timer);signal?.removeEventListener('abort',cancel);worker.terminate();};
  const cancel=()=>{finish();reject(Error('Cancelled'));};
  const timer=setTimeout(()=>{finish();reject(Error('Partition timed out'));},65000);
  signal?.addEventListener('abort',cancel,{once:true});
  worker.onerror=()=>{finish();reject(Error('Partition worker unavailable'));};
  worker.onmessage=({data})=>{finish();try{
   if(!data?.ok)throw Error('Partition unavailable');
   const rows=validateDataset('biodiversity',data.value);
   if(!rows.length||rows.some(r=>year==='unknown'?Number.isInteger(r.surveyYear)&&r.surveyYear!>=1900&&r.surveyYear!<=2100:String(r.surveyYear)!==year))throw Error('Partition scope mismatch');
   resolve(rows);
  }catch(error){reject(error);}};
  worker.postMessage({url:assetPath('data/biodiversity-partitions/'+year+'.json'),limit:35_000_000});
 });
}
