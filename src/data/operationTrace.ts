
/** Fixed local counters only; no coordinates, species, identifiers, URLs, or remote telemetry. */
type Operation='dataset'|'offline-registration';
type Outcome='ready'|'unavailable';
const counters:Record<Operation,Record<Outcome,number>>={'dataset':{ready:0,unavailable:0},'offline-registration':{ready:0,unavailable:0}};
export function recordOperation(operation:Operation,outcome:Outcome){counters[operation][outcome]=Math.min(Number.MAX_SAFE_INTEGER,counters[operation][outcome]+1);}
export function localDiagnostics(){return Object.fromEntries(Object.entries(counters).map(([key,value])=>[key,{...value}]));}
