// node run.cjs conf.json out seconds
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const D=__dirname+'/pub';
const o=JSON.parse(fs.readFileSync(process.argv[2])),out=process.argv[3],lim=+process.argv[4]*1000;
const s=http.createServer((q,r)=>{if(q.method=='POST'){const w=fs.createWriteStream(path.join(out,q.url.split('?')[1]+'.tmp'));q.pipe(w);w.on('finish',()=>{fs.renameSync(w.path,w.path.slice(0,-4));r.end()});return}
const f=path.join(D,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',{'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm'}[path.extname(f)]||'application/octet-stream');r.end(b)})}).listen(0,async()=>{
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/conf.json',JSON.stringify(o));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-watchdog']});const p=await b.newPage();p.setDefaultTimeout(0);
p.on('console',m=>{const t=m.text();if(!/GL Driver|parallel_shader/.test(t))console.log('>',t.slice(0,900))});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://localhost:${s.address().port}/bake.html`);await p.waitForFunction(()=>window.bake);console.log((await p.evaluate(o=>bake(o),o)).join('\n'));await b.close();s.close()});