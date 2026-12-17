
type RequestMessage={url:string;limit:number};
const worker=globalThis as unknown as {onmessage:((event:MessageEvent<RequestMessage>)=>void)|null;postMessage:(value:unknown)=>void};
worker.onmessage=async ({data})=>{
 try{
  const response=await fetch(data.url,{signal:AbortSignal.timeout(60000)});
  if(!response.ok||!response.body||Number(response.headers.get('content-length')??0)>data.limit)throw Error('Partition unavailable');
  const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true}),chunks:string[]=[];let size=0;
  try{for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>data.limit)throw Error('Partition oversized');chunks.push(decoder.decode(part.value,{stream:true}));}chunks.push(decoder.decode());worker.postMessage({ok:true,value:JSON.parse(chunks.join(''))});}
  finally{await reader.cancel();}
 }catch{worker.postMessage({ok:false});}
};
export {};
