
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const tests=['node_modules/vitest/vitest.mjs','run','src/utils/engineeringAssurance.test.ts','--reporter=verbose'];
const run=args=>spawnSync(process.execPath,[...tests,...args],{encoding:'utf8',timeout:120000});
assert.equal(run([]).status,0,'Mutation baseline must pass');
for(const [path,before,after,test] of [
 ['src/data/datasetRepository.ts','Math.abs(latitude)<=90','Math.abs(latitude)<=180','differential coordinate conversion'],
 ['src/utils/observationContracts.ts',"month>12","month>13",'validates observation date'],
 ['src/utils/sourceCsv.ts',"new Set(header).size!==header.length","false",'generated CSV fields roundtrip']
]){
 const original=readFileSync(path,'utf8');assert.ok(original.includes(before),'Mutation target drift: '+path);
 try{writeFileSync(path,original.replace(before,after));const result=run(['-t',test]),output=result.stdout+result.stderr;assert.ok(result.status===1&&output.includes('AssertionError'),'Mutant survived or failed outside assertion: '+path+'\n'+output.slice(-2000));console.log('Killed: '+path);}
 finally{writeFileSync(path,original);}
}
console.log('3/3 targeted mutants killed');
