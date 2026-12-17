
import {readFile} from 'node:fs/promises';
const m=JSON.parse(await readFile('dist/release-manifest.json','utf8'));
const sum=paths=>paths.reduce((n,p)=>n+m.assets[p].bytes,0);
const js=Object.keys(m.assets).filter(p=>p.startsWith('assets/')&&p.endsWith('.js'));
if(!js.length||sum(js)>450000)throw Error('JS budget exceeded');
if(m.assets['data/zoo-animals.json'].bytes>1500000||m.assets['data/taipei-biodiversity-species-survey-point-summary.json'].bytes>50000||sum(m.required)>2500000)throw Error('Startup budget exceeded');
const partitions=Object.keys(m.assets).filter(p=>/^data\/biodiversity-partitions\/(?:19\d{2}|20\d{2}|2100|unknown)\.json$/.test(p));
if(!partitions.length||partitions.some(p=>m.assets[p].bytes>35000000)||m.assets['data/biodiversity-partitions/index.json'].bytes>50000)throw Error('Partition budget exceeded');
console.log('Partitions: '+partitions.length+'; maximum '+Math.max(...partitions.map(p=>m.assets[p].bytes))+' bytes');
console.log('Bundle '+sum(js)+' bytes; required offline assets '+sum(m.required)+' bytes; detailed biodiversity remains optional');
