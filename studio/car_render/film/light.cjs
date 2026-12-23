// node run.cjs conf.json out seconds
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const D=__dirname+'/../pub';
const o=JSON.parse(fs.readFileSync(process.argv[2])),out=process.argv[3],lim=+process.argv[4]*1000;
const s=http.createServer((q,r)=>{if(q.method=='POST'){const w=fs.createWriteStream(path.join(out,q.url.split('?')[1]+'.tmp'));q.pipe(w);w.on('finish',()=>{fs.renameSync(w.path,w.path.slice(0,-4));r.end()});return}
const f=path.join(D,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',{'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm'}[path.extname(f)]||'application/octet-stream');r.end(b)})}).listen(0,async()=>{
{const q=out+'/plates.json';if(fs.existsSync(q)&&JSON.parse(fs.readFileSync(q)).every((_,i)=>fs.existsSync(out+'/L'+i+'.ok')))o.noPT=1}
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/conf.json',JSON.stringify(o));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-watchdog']});const p=await b.newPage();p.setDefaultTimeout(0);
p.on('console',m=>{const t=m.text();if(/too large|INVALID_OPERATION/.test(t)){console.log('FAIL: textures do not fit, lower ts:',t.slice(0,200));process.exit(3)}if(!/GL Driver|parallel_shader|INVALID_FRAMEBUFFER/.test(t))console.log('>',t.slice(0,900))});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://localhost:${s.address().port}/scene.html`);const t0=Date.now();
console.log('init',JSON.stringify(await p.evaluate(o=>init(o),o)),Date.now()-t0);

// node light.cjs conf out seconds : 1. a quick raster pass of every frame  2. the light, path traced, from the cameras in out/plates.json once they are chosen
const done=n=>fs.existsSync(out+'/'+n),T=()=>((Date.now()-t0)/1000).toFixed(1);
if(!done('sun.json')){const a=52*Math.PI/180,e=30*Math.PI/180;fs.writeFileSync(out+'/sun.json',await p.evaluate(s=>sunmap('sun',s),[Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)]))}
const ras=async k=>{const need=o.cams.map((_,i)=>i).filter(i=>i%k==0&&!done(i+'.a8'));await p.evaluate(o=>Object.assign(O,o),{cams:o.cams,w:o.w,h:o.h});for(let i=0;i<need.length;i+=6){await p.evaluate(ids=>fast('',ids),need.slice(i,i+6));console.log('raster',Math.min(need.length,i+6),'/',need.length,T());if(i>=54&&need.length>i+6){console.log('fresh start: the browser keeps the memory of what it sent');process.exit(0)}}};
if(!done('raster.ok'))await ras(3);fs.writeFileSync(out+'/raster.ok','');
while(!done('plates.json')){if(Date.now()-t0>lim)process.exit(0);await new Promise(r=>setTimeout(r,2000))}
const L=JSON.parse(fs.readFileSync(out+'/plates.json'));if(L.some((_,i)=>!done('L'+i+'.ok')))await p.evaluate(L=>{O=window.O={...O};O.pl=L;O.w=O.lw;O.h=O.lh;P._pathTracer.setSize(O.w,O.h);S.traverse(x=>{if(x.isMesh&&x.material.name=='glass')x.visible=true});},L);console.log('light',T());
for(let i=0;i<L.length;i++){const n='L'+i;if(done(n+'.ok'))continue;const t=Date.now();const c=await p.evaluate(i=>{O.cams=O.pl;return cam(i)},i);fs.writeFileSync(out+'/'+n+'.json',c);let v=[0];while(v[0]<(L[i].spp||o.spp)-1e-4)v=await p.evaluate(()=>tile());await p.evaluate(n=>dump(n),n+'.hdr');
 await p.evaluate(async([i,n])=>{await aux(n)},[i,n]);fs.writeFileSync(out+'/'+n+'.ok','');console.log('plate',i,((Date.now()-t)/1000).toFixed(1),T())}
await p.evaluate(()=>S.traverse(x=>{if(x.isMesh&&x.material.name=='glass')x.visible=false}));await ras(1);console.log('done',T());await b.close();s.close()});
