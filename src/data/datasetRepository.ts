import { generatedSchemas } from './generatedSchemas';
import { matchesSchema } from './schemaRuntime';
import { recordOperation } from './operationTrace';
import type { ZooAnimal, ZooPlantRecord, ZooExhibitArea, ZooEvent, TaipeiBiodiversitySpeciesSurveyPointRecord, TaipeiBiodiversitySpeciesSurveyPointSummary, RiverfrontBirdObservation, RiverfrontReptileObservation } from '../models';
import { assetPath } from '../utils/assets';
export type Datasets = {animals:ZooAnimal[];plants:ZooPlantRecord[];exhibits:ZooExhibitArea[];events:ZooEvent[];biodiversity:TaipeiBiodiversitySpeciesSurveyPointRecord[];biodiversitySummary:TaipeiBiodiversitySpeciesSurveyPointSummary;birds:RiverfrontBirdObservation[];reptiles:RiverfrontReptileObservation[]};
export type DatasetKey = keyof Datasets;
export const datasetPaths: Record<DatasetKey,string> = {animals:'data/zoo-animals.json',plants:'data/zoo-plants.json',exhibits:'data/zoo-exhibit-areas.json',events:'data/zoo-events.json',biodiversity:'data/taipei-biodiversity-species-survey-points.json',biodiversitySummary:'data/taipei-biodiversity-species-survey-point-summary.json',birds:'data/riverfront-bird-observations/observations.json',reptiles:'data/riverfront-reptile-observations/observations.json'};
export type DatasetState<T> = {status:'idle'|'loading'|'unavailable'} | {status:'ready';value:T};
const object = (x:unknown): x is Record<string,unknown> => x !== null && typeof x==='object' && !Array.isArray(x);
const finite = (x:unknown): x is number => typeof x==='number' && Number.isFinite(x);
const count = (x:unknown) => finite(x)&&x>=0;
const strings = (x:unknown) => Array.isArray(x)&&x.every(v=>typeof v==='string');
export function validCoordinate(latitude:unknown, longitude:unknown): boolean {return finite(latitude)&&finite(longitude)&&Math.abs(latitude)<=90&&Math.abs(longitude)<=180;}
const validLink = (x:unknown) => {if(typeof x!=='string')return false;try{const url=new URL(x);return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password;}catch{return false;}};
export function validateDataset<K extends DatasetKey>(key:K, value:unknown): Datasets[K] {
  const invalid=()=>{throw Error('Invalid dataset: '+key);};
  if(!matchesSchema(generatedSchemas[key],value))return invalid();
  if(key==='biodiversitySummary'){
    if(!object(value))return invalid();
    for(const field of ['totalRecords','uniqueSpeciesNameCount','recordsWithinTaipeiBounds','recordsNearZooArea'])if(!count(value[field]))return invalid();
    for(const field of ['bySurveyYear','bySpeciesClassGroup','bySurveyMethodCategory','topSpeciesByRecordCount','topSpeciesByObservationCount'])if(!Array.isArray(value[field])||!value[field].every(r=>object(r)&&count(r.recordCount)))return invalid();
  }else{
    if(!Array.isArray(value))return invalid();
    const required: Record<string,string[]>={animals:['nameZh','source'],plants:['chineseName','source'],exhibits:['areaName','areaCategory','source'],events:['title','eventCategory','source'],biodiversity:['coordinateSystem','speciesClassGroup','surveyMethodCategory','source','sourceRecordHash'],birds:['commonNameZh','scientificName','familyName','region','statusRaw','endemicType'],reptiles:['commonNameZh','scientificName','familyName','region','group','endemicType']};
    const modules:Partial<Record<DatasetKey,string>>={plants:'plants',exhibits:'exhibit_areas',events:'events',biodiversity:'taipei_biodiversity_species_survey_points',birds:'riverfront_bird_observations',reptiles:'riverfront_reptile_observations'};
    for(const row of value){
      if(!object(row)||typeof row.id!=='string'||!row.id||required[key].some(f=>typeof row[f]!=='string'))return invalid();
      if(modules[key]&&row.module!==modules[key])return invalid();
      if(['animals','plants','exhibits','events'].includes(key)){
        if(!['valid','missing','outlier','unparsed'].includes(String(row.coordinateStatus)))return invalid();
        if(row.coordinateStatus==='valid'&&!validCoordinate(row.latitude,row.longitude))return invalid();
      }
      if(key==='animals'&&(!strings(row.keywords)||!object(row.taxonomy)||!Array.isArray(row.media)||!row.media.every(m=>object(m)&&validLink(m.url))))return invalid();
      if(key==='plants'&&(!strings(row.keywords)||!strings(row.alsoKnown)||!strings(row.locationAreas)||!Array.isArray(row.mediaReferences)||!row.mediaReferences.every(m=>object(m)&&m.licenseScope==='source_reference_only'&&(m.url===undefined||validLink(m.url)))))return invalid();
      if(key==='events'&&!strings(row.keywords))return invalid();
      for(const f of ['officialUrl','imageUrl','topicPageUrl'])if(row[f]!==undefined&&!validLink(row[f]))return invalid();
      if(key==='biodiversity'&&(typeof row.isWithinTaipeiBounds!=='boolean'||(row.isWithinTaipeiBounds&&!validCoordinate(row.latitude,row.longitude))))return invalid();
      if(key==='birds'||key==='reptiles'){
        if(typeof row.hasValidCoordinates!=='boolean'||(row.hasValidCoordinates&&!validCoordinate(row.latitude,row.longitude)))return invalid();
        if(row.observedCount!==null&&!count(row.observedCount))return invalid();
        if(key==='birds'&&(!strings(row.residencyTags)||!strings(row.abundanceStatusTags)))return invalid();
      }
    }
  }
  return value as Datasets[K];
}
export function createDatasetRepository(fetcher:typeof fetch=fetch, pathFor:(path:string)=>string=assetPath){
  const pending=new Map<DatasetKey,Promise<unknown>>();
  function load<K extends DatasetKey>(key:K):Promise<Datasets[K]>{
    const existing=pending.get(key);if(existing)return existing as Promise<Datasets[K]>;
    const request=(async()=>{
      const response=await fetcher(pathFor(datasetPaths[key]),{signal:AbortSignal.timeout(60000)});
      const limit=key==='biodiversity'?130_000_000:20_000_000;
      if(!response.ok||!response.body||Number(response.headers.get('content-length')??0)>limit)throw Error('Dataset unavailable');
      const reader=response.body.getReader();let size=0;const chunks:string[]=[];const decoder=new TextDecoder('utf-8',{fatal:true});
      try{for(;;){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>limit)throw Error('Dataset too large');chunks.push(decoder.decode(part.value,{stream:true}));}chunks.push(decoder.decode());const value=validateDataset(key,JSON.parse(chunks.join('')));recordOperation('dataset','ready');return value;}
      finally{await reader.cancel();}
    })().catch(error=>{pending.delete(key);recordOperation('dataset','unavailable');throw error;});
    pending.set(key,request);return request;
  }
  return {load};
}
