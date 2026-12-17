
import ts from 'typescript';
import {readdirSync,readFileSync} from 'node:fs';
const files=[...readdirSync('src',{recursive:true}).filter(p=>/\.tsx?$/.test(p)).map(p=>'src/'+p),...readdirSync('scripts').filter(p=>p.endsWith('.ts')).map(p=>'scripts/'+p)];
const names=new Map(),exports=[];
for(const path of files){const source=ts.createSourceFile(path,readFileSync(path,'utf8'),ts.ScriptTarget.Latest,true,path.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 function visit(n){if(ts.isIdentifier(n))names.set(n.text,(names.get(n.text)??0)+1);ts.forEachChild(n,visit);}visit(source);
 for(const n of source.statements){if(!n.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword))continue;if(n.name&&ts.isIdentifier(n.name))exports.push({path,name:n.name.text});}
}
if(files.length<20||exports.length<20)throw Error('Incomplete unused-export inspection');
console.log('Potential unused exports (advisory; review re-exports/dynamic consumers):');
for(const e of exports.filter(e=>names.get(e.name)===1))console.log(e.path+': '+e.name);
