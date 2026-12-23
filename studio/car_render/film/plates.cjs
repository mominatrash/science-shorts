// node run.cjs conf.json out seconds
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const D=__dirname+'/../pub';
const o=JSON.parse(fs.readFileSync(process.argv[2])),out=process.argv[3],lim=+process.argv[4]*1000;
const s=http.createServer((q,r)=>{if(q.method=='POST'){const w=fs.createWriteStream(path.join(out,q.url.split('?')[1]+'.tmp'));q.pipe(w);w.on('finish',()=>{fs.renameSync(w.path,w.path.slice(0,-4));r.end()});return}
const f=path.join(D,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',{'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm'}[path.extname(f)]||'application/octet-stream');r.end(b)})}).listen(0,async()=>{
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/conf.json',JSON.stringify(o));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-watchdog']});const p=await b.newPage();p.setDefaultTimeout(0);
p.on('console',m=>{const t=m.text();if(/too large|INVALID_OPERATION/.test(t)){console.log('FAIL: textures do not fit, lower ts:',t.slice(0,200));process.exit(3)}if(!/GL Driver|parallel_shader|INVALID_FRAMEBUFFER/.test(t))console.log('>',t.slice(0,900))});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://localhost:${s.address().port}/scene.html`);const t0=Date.now();
console.log('init',JSON.stringify(await p.evaluate(o=>init(o),o)),Date.now()-t0);

const step=+process.argv[5]||2,t00=Date.now(),list=process.argv[6]?process.argv[6].split(',').map(Number):Array.from({length:o.cams.length},(_,i)=>i).filter(i=>i%step==0||i==o.cams.length-1);
if(!fs.existsSync(out+'/sun.json')){const a=52*Math.PI/180,e=30*Math.PI/180;fs.writeFileSync(out+'/sun.json',await p.evaluate(s=>sunmap('sun',s),[Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)]))}
for(const f of list){const d=out+'/'+f;if(fs.existsSync(d+'.ok'))continue;if(Date.now()-t0>lim)break;const t=Date.now();const c=await p.evaluate(f=>cam(f),f);fs.writeFileSync(d+'.json',c);await p.evaluate(n=>aux(n),''+f);const t1=Date.now();
 await p.evaluate(async([n,f])=>{let v=[0];while(v[0]<n-1e-4)v=await tile();await dump(f+'.hdr')},[o.spp,''+f]);fs.writeFileSync(d+'.ok','');console.log('frame',f,'aux',t1-t,'all',Date.now()-t)}
console.log('done',(Date.now()-t0)/1000);await b.close();s.close()});
