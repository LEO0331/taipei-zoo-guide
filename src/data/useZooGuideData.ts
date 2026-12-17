import {useCallback,useEffect,useMemo,useState} from 'react';
import {buildZooGuideSummary,getZooEventStatus} from '../utils/zooGuideData';
import {createDatasetRepository,type DatasetKey,type DatasetState,type Datasets} from './datasetRepository';
export type {DatasetKey} from './datasetRepository';
export type Tab = 'animals'|'plants'|'biodiversity'|'birds'|'reptiles'|'exhibits'|'events'|'map'|'overview'|'notes';
export const tabDatasets: Record<Tab, DatasetKey[]> = {
  animals: ['animals'],
  plants: ['plants'],
  biodiversity: ['biodiversitySummary'],
  birds: ['birds'],
  reptiles: ['reptiles'],
  exhibits: ['animals', 'exhibits'],
  events: ['events'],
  map: ['animals', 'plants', 'exhibits', 'events'],
  overview: ['animals', 'plants', 'biodiversitySummary', 'birds', 'reptiles', 'exhibits', 'events'],
  notes: [],
};


type States = {[K in DatasetKey]:DatasetState<Datasets[K]>};
const keys:DatasetKey[]=['animals','plants','exhibits','events','biodiversity','biodiversitySummary','birds','reptiles'];
const repository=createDatasetRepository();
export function useZooGuideData(activeTab:Tab){
  const [states,setStates]=useState<States>(()=>Object.fromEntries(keys.map(key=>[key,{status:'idle'}])) as States);
  const loadDataset=useCallback(async (key:DatasetKey)=>{
    setStates(prev=>prev[key].status==='ready'?prev:{...prev,[key]:{status:'loading'}});
    try{const value=await repository.load(key);setStates(prev=>({...prev,[key]:{status:'ready',value}}));}
    catch{setStates(prev=>({...prev,[key]:{status:'unavailable'}}));}
  },[]);
  useEffect(()=>{void Promise.all(tabDatasets[activeTab].map(loadDataset));},[activeTab,loadDataset]);
  const data=useMemo(()=>{
    const get=<K extends DatasetKey>(key:K,fallback:Datasets[K]|null):Datasets[K]|null=>{
      const state=states[key];return state.status==='ready'?state.value:fallback;
    };
    return {animals:get('animals',[])!,plants:get('plants',[])!,exhibitAreas:get('exhibits',[])!,events:get('events',[])!.map(event=>({...event,eventStatus:getZooEventStatus(event)})),biodiversity:get('biodiversity',[])!,biodiversitySummary:get('biodiversitySummary',null),birds:get('birds',[])!,reptiles:get('reptiles',[])!};
  },[states]);
  const summary=useMemo(()=>buildZooGuideSummary(data.animals,data.exhibitAreas,data.events,data.plants,[],data.birds,data.reptiles),[data]);
  return {...data,summary,loading:keys.filter(key=>states[key].status==='loading'||(states[key].status==='idle'&&tabDatasets[activeTab].includes(key))),failed:keys.filter(key=>states[key].status==='unavailable'),loadDataset};
}
