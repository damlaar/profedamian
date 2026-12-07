const CACHE='ludchess-kids-5f05121f91eb';
const FILES=['./','./manifest.webmanifest','./icono-192.png','./icono-512.png','./icono-180.png','./recursos.json'];
const RESOURCES=[{"character":"conejo","action":"animar","file":"p2/conejo_animar.13dd9e5d7d89.webp","sha256":"13dd9e5d7d89c9c8df523d54a89c9bc49ca686b7ce8ad5012809fcbe4562496f","bytes":2170840},{"character":"conejo","action":"festejar","file":"p2/conejo_festejar.e3588a5f2b6a.webp","sha256":"e3588a5f2b6a6a443652a589e6580d25eed6bd768f9979242b5a705fe5359d39","bytes":2310116},{"character":"conejo","action":"hablar","file":"p2/conejo_hablar.382e7b89ca7d.webp","sha256":"382e7b89ca7d2c54f4fd42e91f813ab0b7678f19d85efd44097cae0773936364","bytes":2298138},{"character":"conejo","action":"pensar","file":"p2/conejo_pensar.999566a9f7e9.webp","sha256":"999566a9f7e9ca1971ffe83172599c98c721b7a9561967cc52cdc4b472dfd1c2","bytes":2161040},{"character":"conejo","action":"saludar","file":"p2/conejo_saludar.30c5c403a702.webp","sha256":"30c5c403a702a5d7badd265989929f866f645d5b3a355b7260f1d94141bc64d5","bytes":2325764},{"character":"profe_damian","action":"animar","file":"p2/profe_damian_animar.4cf714130edf.webp","sha256":"4cf714130edf8c5fc8e85ad1e0ac4f5e5859d32713bac576b2560057dce79f78","bytes":1998134},{"character":"profe_damian","action":"festejar","file":"p2/profe_damian_festejar.0ef922efdc11.webp","sha256":"0ef922efdc112bd12c23e9c6e517ade86710c4d786594bbca3e1137e1b286e3d","bytes":1575594},{"character":"profe_damian","action":"hablar","file":"p2/profe_damian_hablar.b3011482f524.webp","sha256":"b3011482f524d9bd49a4f254546cfa6fbb26ea3845a50ef3994c5d1d4f1e7b15","bytes":2056174},{"character":"profe_damian","action":"pensar","file":"p2/profe_damian_pensar.fb68e8c3b425.webp","sha256":"fb68e8c3b425ba963318a7def0639142bc7fe9b50f5c043ad8562c6bff70fec4","bytes":1848338},{"character":"profe_damian","action":"saludar","file":"p2/profe_damian_saludar.aab5895eda07.webp","sha256":"aab5895eda07fafd26f6a40f7acb63aa2f0655d909949cbd8545f6e82dc5faf9","bytes":2225542}];
const scope=new URL(self.registration.scope),assetURLs=new Set(RESOURCES.map(a=>new URL(a.file,scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ludchess-kids-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
async function cached(request){
 const cache=await caches.open(CACHE),u=new URL(typeof request==='string'?request:request.url);
 const html=u.pathname===scope.pathname||u.pathname===scope.pathname+'index.html',key=html?scope.href:u.href;
 const hit=await cache.match(key);if(hit)return hit;
 const response=await fetch(request);
 if(response.ok&&(html||assetURLs.has(u.href))){
  try{await cache.put(key,response.clone());}catch{/* A network response still works if the cache is full. */}
 }
 return response;
}
async function warmFiles(files){
 let next=0;
 async function worker(){
  while(next<files.length){
   const file=files[next++];
   try{await cached(file);}catch{/* A failed sheet is retried when requested. */}
  }
 }
 await Promise.all([worker(),worker()]);
}
let warmingAll;
self.addEventListener('message',e=>{
 if(!e.source?.url?.startsWith(scope.href))return;
 if(e.data?.type==='warm-p2'){
  warmingAll??=warmFiles([...assetURLs]).finally(()=>{warmingAll=undefined;});
  e.waitUntil(warmingAll);
 }else if(e.data?.type==='warm-flow'&&Array.isArray(e.data.characters)){
  const chosen=new Set(e.data.characters);
  const files=RESOURCES.filter(a=>chosen.has(a.character)).map(a=>new URL(a.file,scope).href);
  e.waitUntil(warmingAll??warmFiles(files));
 }
});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;if(e.request.mode==='navigate'||assetURLs.has(u.href))e.respondWith(cached(e.request));else e.respondWith(caches.open(CACHE).then(c=>c.match(e.request)).then(hit=>hit||fetch(e.request)));});