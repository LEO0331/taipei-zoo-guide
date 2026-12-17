
import ts from 'typescript';
import {readdirSync,readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
const files=readdirSync('src',{recursive:true}).filter(p=>/\.tsx?$/.test(p)&&!p.endsWith('.test.ts')&&!p.endsWith('.d.ts'));
const graph=new Map(),errors=[];let edges=0;
for(const file of files){
 const full=resolve('src',file),ast=ts.createSourceFile(full,readFileSync(full,'utf8'),ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS),targets=[];
 for(const s of ast.statements){
  if(!(ts.isImportDeclaration(s)||ts.isExportDeclaration(s))||!s.moduleSpecifier||!ts.isStringLiteral(s.moduleSpecifier))continue;
  edges++;const target=s.moduleSpecifier.text;
  if(!target.startsWith('.'))continue;
  const base=resolve(dirname(full),target),match=files.find(f=>[base,base+'.ts',base+'.tsx'].includes(resolve('src',f)));
  if(!match)continue;targets.push(match);
  if((file.startsWith('utils/')||file==='models.ts')&&match.endsWith('.tsx'))errors.push(file+' imports presentation');
 }
 graph.set(file,targets);
}
const done=new Set(),stack=new Set();
function visit(f){if(stack.has(f)){errors.push('Cycle: '+f);return;}if(done.has(f))return;done.add(f);stack.add(f);for(const t of graph.get(f)??[])visit(t);stack.delete(f);}
for(const f of files)visit(f);
if(files.length<10||edges<20)errors.push('Architecture inspection incomplete');
if(errors.length)throw Error(errors.join('\n'));console.log('Architecture: '+files.length+' modules, '+edges+' edges');
