
import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const sha = bytes=>createHash('sha256').update(bytes).digest('hex');
async function walk(dir,prefix=''){
 const result=[];
 for(const entry of await readdir(dir,{withFileTypes:true})){
  const path=prefix+entry.name;
  if(entry.isDirectory())result.push(...await walk(dir+'/'+entry.name,path+'/'));
  else if(entry.isFile())result.push(path);
  else throw Error('Unexpected publication entry: '+path);
 }
 return result.sort();
}
const policy=JSON.parse(await readFile('config/publication-allowlist.json','utf8'));
const actual=await walk('dist/data');
if(JSON.stringify(actual)!==JSON.stringify([...policy.allowed].sort()))throw Error('Publication allowlist mismatch: '+actual.join(', '));
for(const [file,field] of [['riverfront-bird-observations/observations.json','surveyorRaw'],['riverfront-reptile-observations/observations.json','sourceRow']]){
 const path='dist/data/'+file,rows=JSON.parse(await readFile(path,'utf8'));
 if(!Array.isArray(rows))throw Error('Invalid observation data');
 // Keep the frontend contract, remove source identifiers/extra raw fields.
 for(const row of rows)row[field]=field==='sourceRow'?{}:'';
 await writeFile(path,JSON.stringify(rows)+'\n');
}
const files=(await walk('dist')).filter(p=>p!=='service-worker.js'&&p!=='release-manifest.json');
const assets={};
for(const path of files){
 if(/\.(?:jpe?g|gif|webp|mp3|mp4|wav|pdf|ogg)$/i.test(path))throw Error('Unreviewed media asset: '+path);
 const bytes=await readFile('dist/'+path);
 if(path.startsWith('data/')&&bytes.subarray(0,43).toString().startsWith('version https://git-lfs.github.com/spec/v1'))throw Error('Unresolved Git LFS object: '+path);
 assets[path]={sha256:sha(bytes),bytes:bytes.length};
}
let worker=await readFile('dist/service-worker.js','utf8');
const release=sha(JSON.stringify(assets)+worker);
const required=files.filter(p=>p==='index.html'||p==='manifest.webmanifest'||p==='icons/icon.svg'||p.startsWith('assets/')||p==='data/zoo-animals.json');
if(!required.includes('index.html')||!required.includes('data/zoo-animals.json')||!required.some(p=>p.endsWith('.js')))throw Error('Incomplete offline shell');
const manifest={release,required,assets};
await writeFile('dist/release-manifest.json',JSON.stringify(manifest)+'\n');
worker=worker.replace('/* RELEASE_MANIFEST */ null',()=>JSON.stringify(manifest));
await writeFile('dist/service-worker.js',worker);
console.log('Release '+release+'; '+actual.length+' approved data paths; '+required.length+' required assets');
