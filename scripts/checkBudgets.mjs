
import {readFile} from 'node:fs/promises';
const m=JSON.parse(await readFile('dist/release-manifest.json','utf8'));
const sum=paths=>paths.reduce((n,p)=>n+m.assets[p].bytes,0);
const js=Object.keys(m.assets).filter(p=>p.startsWith('assets/')&&p.endsWith('.js'));
if(!js.length||sum(js)>450000)throw Error('JS budget exceeded');
if(m.assets['data/zoo-animals.json'].bytes>1500000||m.assets['data/taipei-biodiversity-species-survey-point-summary.json'].bytes>50000||sum(m.required)>2500000)throw Error('Startup budget exceeded');
console.log('Bundle '+sum(js)+' bytes; required offline assets '+sum(m.required)+' bytes; detailed biodiversity remains optional');
