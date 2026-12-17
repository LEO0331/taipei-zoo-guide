export function decodeCsvBuffer(bytes: Uint8Array): { text: string; encoding: 'utf-8-sig' | 'utf-8' | 'big5' } {
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return { text: new TextDecoder('utf-8').decode(bytes.subarray(3)), encoding: 'utf-8-sig' };
  }
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), encoding: 'utf-8' };
  } catch {
    return { text: new TextDecoder('big5').decode(bytes), encoding: 'big5' };
  }
}

export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (char === '"' && quoted && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === ',' && !quoted) {
      row.push(cell);
      cell = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && next === '\n') index += 1;
      row.push(cell);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }
  row.push(cell);
  if (row.some((value) => value.trim())) rows.push(row);
  const [rawHeaders = [], ...body] = rows;
  const headers = rawHeaders.map((header) => header.replace(/^\uFEFF/, '').trim());
  return body.map((values) =>
    Object.fromEntries(headers.map((header, index) => [header, values[index]?.trim() ?? ''])),
  );
}


/** Admission of new editions. Historical normalization retains its compatible parser. */
export function strictCsv(text:string,requiredHeaders:readonly string[]=[]): Record<string,string>[] {
  const normalized=text.replace(/^\uFEFF/,'');
  let state:'start'|'plain'|'quoted'|'closed'='start',width=1,headerWidth:number|undefined,header:string[]|undefined,fields:string[]=[],field='';
  const finishField=()=>{fields.push(field);field='';};
  const finishRow=()=>{
    finishField();
    if(fields.some(value=>value.trim())){
      if(headerWidth===undefined){headerWidth=width;header=fields.map(v=>v.trim());if(header.some(v=>!v)||new Set(header).size!==header.length)throw Error('Invalid CSV header');}
      else if(width!==headerWidth)throw Error('CSV width mismatch');
    }
    fields=[];width=1;state='start';
  };
  for(let i=0;i<normalized.length;i++){
    const c=normalized[i];
    if(state==='quoted'){
      if(c==='"'&&normalized[i+1]==='"'){field+='"';i++;}
      else if(c==='"')state='closed';
      else field+=c;
    }else if(c===','){finishField();width++;state='start';}
    else if(c==='\r'||c==='\n'){if(c==='\r'&&normalized[i+1]==='\n')i++;finishRow();}
    else if(c==='"'){if(state!=='start')throw Error('Invalid CSV quote');state='quoted';}
    else{if(state==='closed')throw Error('Invalid CSV quoted suffix');field+=c;state='plain';}
  }
  if(state==='quoted')throw Error('Unclosed CSV quote');
  finishRow();
  if(!header||requiredHeaders.some(h=>!header!.includes(h)))throw Error('Official source header mismatch');
  const rows=parseCsv(normalized);
  if(!rows.length)throw Error('Empty source edition');
  return rows;
}
