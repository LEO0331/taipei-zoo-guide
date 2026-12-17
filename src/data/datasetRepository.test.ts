import {describe,it,expect,vi} from 'vitest';
import {createDatasetRepository,validateDataset,validCoordinate} from './datasetRepository';
const animal={id:'a',nameZh:'synthetic',source:'fixture',coordinateStatus:'missing',keywords:[],taxonomy:{},media:[],isAdoptionFocusSpecies:false};
describe('dataset admission',()=>{
 it('distinguishes unavailable, malformed and empty data; permits retry',async()=>{
  const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(new Response('',{status:503})).mockResolvedValueOnce(new Response('{}')).mockResolvedValueOnce(new Response('[]'));
  const repo=createDatasetRepository(fetcher,p=>p);
  await expect(repo.load('animals')).rejects.toThrow();await expect(repo.load('animals')).rejects.toThrow();await expect(repo.load('animals')).resolves.toEqual([]);
 });
 it('deduplicates requests and rejects invalid records',async()=>{
  const fetcher=vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify([animal])));
  const repo=createDatasetRepository(fetcher,p=>p);await Promise.all([repo.load('animals'),repo.load('animals')]);expect(fetcher).toHaveBeenCalledTimes(1);
  expect(()=>validateDataset('animals',[{...animal,coordinateStatus:'valid',latitude:null,longitude:121}])).toThrow();
  expect(()=>validateDataset('animals',[{...animal,topicPageUrl:'javascript:bad'}])).toThrow();
  expect(()=>validateDataset('animals',[{...animal,taxonomy:{className:123}}])).toThrow();
  expect(()=>validateDataset('animals',[{...animal,isAdoptionFocusSpecies:undefined}])).toThrow();
 });
 it('requires finite coordinate bounds',()=>{expect(validCoordinate(25,121)).toBe(true);expect(validCoordinate(91,121)).toBe(false);expect(validCoordinate(NaN,121)).toBe(false);});
});
