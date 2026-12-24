// node clash.mjs take step [from to]: what runs through what
import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const {S,KIT}=process.env,W=S+'/yw',take=process.argv[2],step=+process.argv[3]||6,a=+(process.argv[4]??0);
const I=p=>import(pathToFileURL(KIT+p).href);const {build}=await I('/node_modules/esbuild/lib/main.js'),{open}=await I('/film/browser.mjs'),{flight}=await I('/film/camera.mjs'),{KEYS,KICKS}=await I(`/scenes/${take}/camera.mjs`);
const id=`clash_${take}_${a}`;await build({bundle:true,logLevel:'error',format:'esm',nodePaths:[KIT+'/node_modules'],alias:{'@scene':KIT+'/scenes/'+take},entryPoints:[S+'/clash_page.js'],outfile:`${W}/pub/${id}.bundle.js`});
fs.writeFileSync(`${W}/pub/${id}.html`,`<body><script type="module" src="${id}.bundle.js"></script></body>`);
const c=JSON.parse(fs.readFileSync(KIT+`/scenes/${take}/scene.json`)),cams=flight(KEYS,c.film.seconds,30,{kicks:KICKS}),z=Math.min(cams.length,+(process.argv[5]??1e9));
const T0={yoshi1:0,yoshi2:20.9,yoshi3:28.2,yoshi4:41.55,yoshi7:42.25,yoshi6:44.15}[take];
const b=await open(W,id+'.html',W+'/look');await b.page.evaluate(o=>window.prep(o),{...c.set,hdr:'sky.hdr',pud:c.puddles,cam:c.still.camera,sun:c.sun});const t=Date.now();const R={};
for(let f=a;f<z;f+=step)for(const o of await b.page.evaluate(([q,t])=>window.test(q,t),[cams[f],f/30])){const k=o[0]=='camera'?'camera '+o[2]:o.slice(0,o[0]=='camera in person'?2:3).join(' ');const g=R[k]??={from:f,last:f,n:0,deep:0,at:null,F:[]};g.last=f;g.F.push(+(T0+f/30).toFixed(2));if(o[3]>=g.n){g.n=o[3];g.deep=o[4];g.at=o[5]};if(o[0]=='camera')g.deep=o[1]}
await b.close();for(const k in R){const g=R[k];console.log(take,k,'| pts',g.n,'deep',g.deep,'at',JSON.stringify(g.at),'t',g.F[0],'..',g.F.at(-1),'('+g.F.length+')')}console.log('DONE',take,((Date.now()-t)/1000).toFixed(0)+' s')
