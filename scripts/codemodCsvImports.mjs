
import ts from 'typescript';
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
let count=0;
for(const file of readdirSync('scripts').filter(x=>x.endsWith('.ts'))){
 const path='scripts/'+file,source=readFileSync(path,'utf8'),ast=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true),edits=[];
 for(const n of ast.statements){
  if(!ts.isImportDeclaration(n)||!ts.isStringLiteral(n.moduleSpecifier)||n.moduleSpecifier.text!=='../src/utils/zooGuideData')continue;
  const bindings=n.importClause?.namedBindings;if(!bindings||!ts.isNamedImports(bindings)||n.importClause?.name)continue;
  const migrated=bindings.elements.filter(e=>['parseCsv','decodeCsvBuffer'].includes((e.propertyName??e.name).text));
  if(!migrated.length)continue;
  const retained=bindings.elements.filter(e=>!migrated.includes(e));
  const code=(retained.length?'import { '+retained.map(e=>e.getText(ast)).join(', ')+" } from '../src/utils/zooGuideData';\n":'')+'import { '+migrated.map(e=>e.getText(ast)).join(', ')+" } from '../src/utils/sourceCsv';";
  edits.push({start:n.getStart(ast),end:n.end,code});count+=migrated.length;
 }
 if(edits.length&&process.argv.includes('--write')){let next=source;for(const e of edits.reverse())next=next.slice(0,e.start)+e.code+next.slice(e.end);writeFileSync(path,next);}
}
console.log('AST CSV imports eligible for migration: '+count);
