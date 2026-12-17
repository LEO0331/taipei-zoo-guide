
import ts from 'typescript';
import {readFileSync,writeFileSync} from 'node:fs';
const ast=ts.createSourceFile('models.ts',readFileSync('src/models.ts','utf8'),ts.ScriptTarget.Latest,true);
const aliases=new Map(ast.statements.filter(ts.isTypeAliasDeclaration).map(n=>[n.name.text,n.type]));
function schema(n){
 switch(n.kind){
  case ts.SyntaxKind.StringKeyword:return {kind:'string'};
  case ts.SyntaxKind.NumberKeyword:return {kind:'number'};
  case ts.SyntaxKind.BooleanKeyword:return {kind:'boolean'};
 }
 if(ts.isLiteralTypeNode(n)){
  const l=n.literal;
  if(ts.isStringLiteral(l))return {kind:'literal',value:l.text};
  if(l.kind===ts.SyntaxKind.NullKeyword)return {kind:'literal',value:null};
  if(l.kind===ts.SyntaxKind.TrueKeyword||l.kind===ts.SyntaxKind.FalseKeyword)return {kind:'literal',value:l.kind===ts.SyntaxKind.TrueKeyword};
 }
 if(ts.isUnionTypeNode(n))return {kind:'union',choices:n.types.map(schema)};
 if(ts.isArrayTypeNode(n))return {kind:'array',item:schema(n.elementType)};
 if(ts.isTypeReferenceNode(n)){
  const name=n.typeName.getText(ast);
  if(name==='Array'&&n.typeArguments?.length===1)return {kind:'array',item:schema(n.typeArguments[0])};
  if(name==='Record'&&n.typeArguments?.length===2&&n.typeArguments[0].kind===ts.SyntaxKind.StringKeyword)return {kind:'record',item:schema(n.typeArguments[1])};
  if(aliases.has(name))return schema(aliases.get(name));
 }
 if(ts.isTypeLiteralNode(n)){
  const fields={};
  for(const m of n.members){
   if(!ts.isPropertySignature(m)||!m.type||!m.name||!ts.isIdentifier(m.name))throw Error('Unsupported model field: '+m.getText(ast));
   fields[m.name.text]={optional:!!m.questionToken,schema:schema(m.type)};
  }
  return {kind:'object',fields};
 }
 throw Error('Unsupported schema type: '+n.getText(ast));
}
const mappings={animals:'ZooAnimal',plants:'ZooPlantRecord',exhibits:'ZooExhibitArea',events:'ZooEvent',biodiversity:'TaipeiBiodiversitySpeciesSurveyPointRecord',biodiversitySummary:'TaipeiBiodiversitySpeciesSurveyPointSummary',birds:'RiverfrontBirdObservation',reptiles:'RiverfrontReptileObservation'};
const schemas=Object.fromEntries(Object.entries(mappings).map(([k,v])=>{if(!aliases.has(v))throw Error('Missing model '+v);const item=schema(aliases.get(v));return [k,k==='biodiversitySummary'?item:{kind:'array',item}];}));
writeFileSync('src/data/generatedSchemas.ts',"// Generated from src/models.ts by scripts/generateSchemas.mjs. Do not edit.\nimport type { Schema } from './schemaRuntime';\nexport const generatedSchemas: Record<string,Schema> = "+JSON.stringify(schemas,null,2)+";\n");
console.log('Generated runtime schemas for '+Object.keys(schemas).length+' datasets');
