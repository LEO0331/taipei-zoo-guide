import {describe,it,expect,vi} from 'vitest';
import fc from 'fast-check';
import {createRequire} from 'node:module';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {strictCsv} from './sourceCsv';
import {escapeCsvCell} from './csvExport';
import {observationDate,observationQuantity} from './observationContracts';
import {twd97ToWgs84,parseZooDate} from './zooGuideData';
import {validCoordinate,validateDataset} from '../data/datasetRepository';
import {atomicWrite,boundedOfficialFetch,validatePage,sourceIdentities} from '../../scripts/sourceAdmission';
import {localDiagnostics,recordOperation} from '../data/operationTrace';
import {birdSummary} from './riverfrontBirdData';
import type {RiverfrontBirdObservation} from '../models';
const require=createRequire(import.meta.url);
const proj4=require('proj4') as (from:string,to:string,point:[number,number])=>[number,number];
describe('engineering assurance',()=>{
 it('matches reviewed synthetic data golden and preserves source identity under reordering',()=>{
  const result={date:observationDate('2024','2','29'),invalidDay:observationDate('2023','2','29'),zero:observationQuantity('0'),unknown:observationQuantity('<5')};
  expect(result).toEqual(JSON.parse(readFileSync('test/goldens/domain.json','utf8')));
  const rows=[{x:'a',y:'b'},{x:'c',y:'d'},{x:'a',y:'b'}];
  expect(new Set(sourceIdentities('fixture',rows))).toEqual(new Set(sourceIdentities('fixture',[...rows].reverse())));
  expect(new Set(sourceIdentities('fixture',rows)).size).toBe(3);
 });
 it('generated CSV fields roundtrip with historical whitespace semantics',()=>{
  fc.assert(fc.property(fc.array(fc.string({unit:fc.constantFrom('a','中',',','"','\n',' '),maxLength:30}),{minLength:3,maxLength:3}),values=>{
   const safe=values.map(v=>'x'+v+'x');
   expect(strictCsv('a,b,c\r\n'+safe.map(escapeCsvCell).join(','),['a','b','c'])).toEqual([{a:safe[0],b:safe[1],c:safe[2]}]);
  }),{seed:1729,numRuns:300});
  for(const bad of ['a,b\n1','a,a\n1,2','a,b\n"x,2','a,b\n"x"z,2'])expect(()=>strictCsv(bad)).toThrow();
  expect(()=>strictCsv('a,b\n1,2',['required'])).toThrow();
 });
 it('validates observation date and quantity contracts without inventing values',()=>{
  expect(observationDate('2024','2','29').datePrecision).toBe('day');
  expect(observationDate('2023','2','29').datePrecision).toBe('month');
  expect(observationDate('2024','13','1').datePrecision).toBe('unknown');
  expect(observationQuantity('0')).toBe(0);
  expect(observationQuantity('-1')).toBeNull();
  expect(observationQuantity('<5')).toBeNull();
  expect(parseZooDate('2024-02-29')).toBe('2024-02-29');
  expect(parseZooDate('2023-02-29')).toBeUndefined();
  fc.assert(fc.property(fc.integer({min:-1000,max:-1}),n=>{expect(observationQuantity(String(n))).toBeNull();}),{seed:42});
 });
 it('differential coordinate conversion against independent PROJ4 implementation',()=>{
  const tm2='+proj=tmerc +lat_0=0 +lon_0=121 +k=0.9999 +x_0=250000 +y_0=0 +ellps=GRS80 +units=m +no_defs';
  fc.assert(fc.property(fc.integer({min:290000,max:320000}),fc.integer({min:2750000,max:2800000}),(x,y)=>{
   const actual=twd97ToWgs84(x,y),expected=proj4(tm2,'EPSG:4326',[x,y]);
   expect(Math.abs(actual.longitude-expected[0])).toBeLessThan(0.00001);
   expect(Math.abs(actual.latitude-expected[1])).toBeLessThan(0.00001);
   expect(validCoordinate(actual.latitude,actual.longitude)).toBe(true);
  }),{seed:73,numRuns:100});
  expect(validCoordinate(91,121)).toBe(false);
 });
 it('rejects malformed API pages and preserves prior bytes on injected rename failure',async()=>{
  expect(()=>validatePage({result:{count:2,limit:0,offset:0,results:[]}},0,10)).toThrow();
  expect(()=>validatePage({result:{count:2,limit:1,offset:1,results:[{}]}},0,10)).toThrow();
  expect(validatePage({result:{count:1,limit:10,offset:0,results:[{}]}},0,10).result.count).toBe(1);
  const fetcher=vi.fn<typeof fetch>().mockResolvedValue(new Response('123456'));
  await expect(boundedOfficialFetch('https://data.taipei/example',3,fetcher)).rejects.toThrow();
  await expect(boundedOfficialFetch('https://example.com/',100,fetcher)).rejects.toThrow();
  const dir=mkdtempSync(join(tmpdir(),'zoo-synthetic-')),file=join(dir,'pointer');
  try{writeFileSync(file,'prior');await expect(atomicWrite(file,'new',async()=>{throw Error('injected failure')})).rejects.toThrow();expect(readFileSync(file,'utf8')).toBe('prior');await atomicWrite(file,'new');expect(readFileSync(file,'utf8')).toBe('new');}
  finally{rmSync(dir,{recursive:true,force:true});}
 });
 it('validates exact retained observation artifacts and aggregation oracle',()=>{
  const data=validateDataset('birds',JSON.parse(readFileSync('public/data/riverfront-bird-observations/observations.json','utf8')));
  const actual=birdSummary(data);
  const independentSpecies=[...new Set(data.filter(r=>r.commonNameZh).map(r=>r.commonNameZh))].length;
  expect(actual.records).toBe(data.length);expect(actual.species).toBe(independentSpecies);
  expect(actual.individuals).toBe(data.filter(r=>r.observedCount!==null).map(r=>r.observedCount as number).reduce((a,b)=>a+b,0));
  const reversed=birdSummary([...data].reverse() as RiverfrontBirdObservation[]);
  expect([reversed.records,reversed.species,reversed.individuals]).toEqual([actual.records,actual.species,actual.individuals]);
 });
 it('diagnostics are fixed counters only',()=>{const before=localDiagnostics().dataset.ready;recordOperation('dataset','ready');expect(localDiagnostics().dataset.ready).toBe(before+1);});
});
