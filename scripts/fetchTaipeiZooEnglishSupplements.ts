import { mkdir, mkdtemp, readFile } from 'node:fs/promises';
import { atomicWrite,boundedOfficialFetch,sha256 } from './sourceAdmission';
import { decodeCsvBuffer,strictCsv } from '../src/utils/sourceCsv';
import path from 'node:path';

const resources = [
  { name: 'animal', url: 'https://data.taipei/api/frontstage/tpeod/dataset/resource.download?rid=a27b1124-b19a-400d-a019-cb3c896c231e', output: path.resolve('data/raw/zoo-animals/english-supplement.csv') },
  { name: 'displayAreas', url: 'https://data.taipei/api/frontstage/tpeod/dataset/resource.download?rid=7a87e031-239c-4367-a88f-de8bafdfe2bc', output: path.resolve('data/raw/zoo-exhibit-areas/english-supplement.csv') },
];

async function main() {
  const parent=path.resolve('data/pending/zoo-english-supplements');await mkdir(parent,{recursive:true});
  const dir=await mkdtemp(path.join(parent,'candidate-')),metadata=[];
  for(const resource of resources){
    const headers=Object.keys(strictCsv(decodeCsvBuffer(await readFile(resource.output)).text)[0]);
    const bytes=await boundedOfficialFetch(resource.url),decoded=decodeCsvBuffer(bytes),rows=strictCsv(decoded.text,headers);
    const file=resource.name+'.csv';await atomicWrite(path.join(dir,file),bytes);
    metadata.push({file,source:resource.url,sha256:sha256(bytes),bytes:bytes.length,rows:rows.length,encoding:decoded.encoding});
  }
  await atomicWrite(path.join(dir,'source-metadata.json'),JSON.stringify({resources:metadata,downloadedAt:new Date().toISOString()},null,2)+'\n');
  console.log('Staged supplement candidate: '+dir+'; retained sources unchanged.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
