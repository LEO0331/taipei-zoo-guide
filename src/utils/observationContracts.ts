export type ObservationDate={year:number|null;month:number|null;day:number|null;datePrecision:'day'|'month'|'unknown'};
const integer=(raw:unknown)=>typeof raw==='string'&&/^\d+$/.test(raw.trim())?Number(raw):null;
export function observationDate(y:unknown,m:unknown,d:unknown):ObservationDate{
 const year=integer(y),month=integer(m),day=integer(d);
 if(year===null||year<1900||year>2100||month===null||month<1||month>12)return {year:year!==null&&Number.isSafeInteger(year)&&year>=1900&&year<=2100?year:null,month:null,day:null,datePrecision:'unknown'};
 const date=new Date(Date.UTC(year,month-1,day??0));
 const valid=day!==null&&day>=1&&date.getUTCFullYear()===year&&date.getUTCMonth()===month-1&&date.getUTCDate()===day;
 return {year,month,day:valid?day:null,datePrecision:valid?'day':'month'};
}
export function observationQuantity(raw:unknown):number|null{
 if(typeof raw!=='string'||!/^\d+(?:\.\d+)?$/.test(raw.trim()))return null;
 const value=Number(raw);return Number.isFinite(value)&&value>=0?value:null;
}
