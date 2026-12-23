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
fs.writeFileSync(out+'/cam.json',await p.evaluate(()=>JSON.stringify({p:C.projectionMatrixInverse.elements,m:C.matrixWorld.elements})));await p.evaluate(()=>aux('aux'));let t1=0,last=0,ck=Date.now(),v=[0];const n=o.tx*o.ty;
while(1){v=await p.evaluate(()=>tile());if(v[0]>0&&!t1){t1=Date.now()-0;console.log('first tile',Date.now()-t0)}
 const full=v[0]>0&&Math.abs(v[0]-Math.round(v[0]))<1e-4;if(full&&Math.round(v[0])!=last){last=Math.round(v[0]);if(last==1||last%(o.log||4)==0)console.log(last,((Date.now()-t1)/1000).toFixed(1));
  const end=last>=o.spp||Date.now()-t0>lim;if(end||Date.now()-ck>(o.ck||600)*1000){ck=Date.now();await p.evaluate(()=>dump('hdr'));fs.writeFileSync(out+'/spp',''+last)}if(end)break}}
console.log('done',last,(Date.now()-t0)/1000);await b.close();s.close()});
