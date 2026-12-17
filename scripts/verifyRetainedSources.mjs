
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const manifest=JSON.parse(readFileSync('config/retained-sources.json','utf8'));
const files=readdirSync('data/raw',{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>e.parentPath+'/'+e.name).sort();
const expected=Object.keys(manifest.blobs).sort();
if(JSON.stringify(files)!==JSON.stringify(expected))throw Error('Unreviewed retained-source path set');
for(const path of files){
 const actual=execFileSync('git',['hash-object','--no-filters','--',path],{encoding:'utf8'}).trim();
 if(actual!==manifest.blobs[path])throw Error('Retained source edition mismatch: '+path);
}
console.log('Verified '+files.length+' retained source Git blob identities.');
