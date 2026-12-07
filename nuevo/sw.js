const CACHE='ludchess-kids-b1b16dade4fb';
const FILES=['./','./manifest.webmanifest','./icono-192.png','./icono-512.png','./icono-180.png','./recursos.json'];
const RESOURCES=[{"character":"conejo","action":"animar","file":"p2/conejo_animar.efbfb405c418.webp","sha256":"efbfb405c41895d000e2f716acae4aef33ad4248b96ff20a1894ef5a0b62a517","bytes":2170594},{"character":"conejo","action":"festejar","file":"p2/conejo_festejar.388bde691150.webp","sha256":"388bde6911501e9b4114170814510ed797ba80aae24288de1b6f5a17a59604ad","bytes":2308900},{"character":"conejo","action":"hablar","file":"p2/conejo_hablar.6a0f153f6346.webp","sha256":"6a0f153f6346a4a6c73e40de90aa5511f570f0ddc5ffb4e1c687d6465c29b6b4","bytes":2299324},{"character":"conejo","action":"pensar","file":"p2/conejo_pensar.47e34ae30a73.webp","sha256":"47e34ae30a739c521c77dea2ecf7d82279472f6b605602f97c9505b7b7e1d6f9","bytes":2161054},{"character":"conejo","action":"saludar","file":"p2/conejo_saludar.432206723684.webp","sha256":"4322067236845acf63dedd40fc64df7f28a8af7199971f710a7e089745376152","bytes":2326046},{"character":"profe_damian","action":"animar","file":"p2/profe_damian_animar.4f73c3e6d193.webp","sha256":"4f73c3e6d1938d99100e7eaeadc3bf569a1b9ff3fbc14d027d708a01e9b362b9","bytes":1998132},{"character":"profe_damian","action":"festejar","file":"p2/profe_damian_festejar.70842d33b0e8.webp","sha256":"70842d33b0e8438cb8005904d95b68089dffc0735feb0a8aff359d48916765ac","bytes":1575514},{"character":"profe_damian","action":"hablar","file":"p2/profe_damian_hablar.b97c81f62afb.webp","sha256":"b97c81f62afb458a9e0152b4ca39bc7f7d096f8d5bd97a53a68da8183dbeeb33","bytes":2057666},{"character":"profe_damian","action":"pensar","file":"p2/profe_damian_pensar.adb5fdfd029f.webp","sha256":"adb5fdfd029f8d222395200e6c4149539a15eb176294cc19692149cdc7a26f7c","bytes":1849916},{"character":"profe_damian","action":"saludar","file":"p2/profe_damian_saludar.56a279a1934e.webp","sha256":"56a279a1934e98bfcb189f2eda84204e79f80c9abfd1e277062f02950e5132f0","bytes":2225544}];
const scope=new URL(self.registration.scope),assetURLs=new Set(RESOURCES.map(a=>new URL(a.file,scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ludchess-kids-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const inFlight=new Map();
async function cached(request){
 const cache=await caches.open(CACHE),u=new URL(typeof request==='string'?request:request.url);
 const html=u.pathname===scope.pathname||u.pathname===scope.pathname+'index.html',key=html?scope.href:u.href;
 const asset=assetURLs.has(u.href);
 const hit=await cache.match(key);if(hit)return hit;
 const download=async()=>{
  const response=await fetch(request);
  const webp=response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()==='image/webp';
  if(response.ok&&(html||asset&&webp)){
   try{await cache.put(key,response.clone());}catch{/* A network response still works if the cache is full. */}
  }
  return response;
 };
 if(!asset)return download();
 let pending=inFlight.get(key);
 if(!pending){
  pending=download().finally(()=>inFlight.delete(key));
  inFlight.set(key,pending);
 }
 return (await pending).clone();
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