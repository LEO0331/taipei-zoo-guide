
import {mkdir,mkdtemp,readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {atomicWrite,boundedOfficialFetch,sha256} from './sourceAdmission';
import {decodeCsvBuffer,strictCsv} from '../src/utils/sourceCsv';
export async function fetchZooCsv(options:{outputDir:string;datasetPage:string;defaultFileName:string;localCsv?:string;resourceUrl?:string}){
 const existing=(await readdir(options.outputDir)).filter(file=>file.toLowerCase().endsWith('.csv')&&file!=='english-supplement.csv').sort();
 if(!options.localCsv&&!options.resourceUrl){
  if(!existing.length)throw Error('No retained CSV; specify LOCAL_CSV or RESOURCE_URL');
  console.log('Retained source unchanged. Supply an explicit resource to stage a candidate.');
  return;
 }
 if(!existing.length)throw Error('No retained header contract; review new source manually');
 const previous=decodeCsvBuffer(await readFile(path.join(options.outputDir,existing[0]))).text;
 const header=Object.keys(strictCsv(previous)[0]);
 const bytes=options.localCsv?await readFile(options.localCsv):await boundedOfficialFetch(options.resourceUrl!);
 if(bytes.length>25_000_000)throw Error('CSV source oversized');
 const decoded=decodeCsvBuffer(bytes),rows=strictCsv(decoded.text,header);
 const parent=path.resolve('data/pending',path.basename(options.outputDir));
 await mkdir(parent,{recursive:true});
 const dir=await mkdtemp(path.join(parent,'candidate-'));
 await atomicWrite(path.join(dir,options.defaultFileName),bytes);
 await atomicWrite(path.join(dir,'source-metadata.json'),JSON.stringify({datasetPage:options.datasetPage,source:options.resourceUrl??'explicit local file',sourceType:options.resourceUrl?'download':'local-file',downloadedAt:new Date().toISOString(),file:options.defaultFileName,fileSize:bytes.length,sha256:sha256(bytes),encoding:decoded.encoding,rows:rows.length,notes:'Candidate only; media references retain original licensing limitations.'},null,2)+'\n');
 console.log('Staged CSV candidate: '+dir+'; retained source unchanged.');
}
