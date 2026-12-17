
export type Schema =
 | {kind:'string'|'number'|'boolean'}
 | {kind:'literal';value:string|boolean|null}
 | {kind:'union';choices:Schema[]}
 | {kind:'array'|'record';item:Schema}
 | {kind:'object';fields:Record<string,{optional:boolean;schema:Schema}>};
const object=(x:unknown):x is Record<string,unknown>=>x!==null&&typeof x==='object'&&!Array.isArray(x);
export function matchesSchema(schema:Schema,value:unknown):boolean{
 switch(schema.kind){
  case 'string':return typeof value==='string';
  case 'number':return typeof value==='number'&&Number.isFinite(value);
  case 'boolean':return typeof value==='boolean';
  case 'literal':return value===schema.value;
  case 'union':return schema.choices.some(s=>matchesSchema(s,value));
  case 'array':return Array.isArray(value)&&value.every(v=>matchesSchema(schema.item,v));
  case 'record':return object(value)&&Object.values(value).every(v=>matchesSchema(schema.item,v));
  case 'object':return object(value)&&Object.entries(schema.fields).every(([k,f])=>!Object.hasOwn(value,k)?f.optional:matchesSchema(f.schema,value[k]));
 }
}
