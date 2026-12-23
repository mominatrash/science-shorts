// node move.mjs yoshi2 step [from to]  -> move/<take>/<frame>.jpg
import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const {S,KIT}=process.env,W=S+'/yw',take=process.argv[2],step=+process.argv[3]||2,D=S+'/move/'+take;fs.mkdirSync(D,{recursive:true});
const I=p=>import(pathToFileURL(KIT+p).href);const {build}=await I('/node_modules/esbuild/lib/main.js'),{open}=await I('/film/browser.mjs'),{flight,pace}=await I('/film/camera.mjs'),{KEYS,KICKS}=await I(`/scenes/${take}/camera.mjs`);
await build({bundle:true,logLevel:'error',format:'esm',nodePaths:[KIT+'/node_modules'],alias:{'@scene':KIT+'/scenes/'+take},entryPoints:[S+'/move_page.js'],outfile:`${W}/pub/move_${take}_${process.argv[4]??0}.bundle.js`});
fs.writeFileSync(`${W}/pub/move_${take}_${process.argv[4]??0}.html`,`<body><script type="module" src="move_${take}_${process.argv[4]??0}.bundle.js"></script></body>`);
const c=JSON.parse(fs.readFileSync(KIT+`/scenes/${take}/scene.json`)),cams=flight(KEYS,c.film.seconds,30,{kicks:KICKS});console.log(cams.length,pace(cams,30));
const hdr=c.sky=='night'&&fs.existsSync(W+'/pub/night.hdr')?'night.hdr':'sky.hdr';
const b=await open(W,`move_${take}_${process.argv[4]??0}.html`,W+'/look');await b.page.evaluate(o=>window.prep(o),{...c.set,hdr,pud:c.puddles,cam:c.still.camera,W:540,H:960,sun:c.sun});
const t=Date.now(),a=+(process.argv[4]??0),z=+(process.argv[5]??cams.length);let n=0;for(let f=a;f<Math.min(z,cams.length);f+=step){const j=await b.page.evaluate(([q,t])=>window.shot(q,t),[cams[f],f/30]);fs.writeFileSync(`${D}/${String(f).padStart(4,'0')}.jpg`,Buffer.from(j,'base64'));n++}
await b.close();console.log('DONE',take,n,((Date.now()-t)/1000).toFixed(0)+' s');
