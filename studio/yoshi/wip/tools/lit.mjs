// real light on one moment of a take: node lit.mjs <work> <take> <second in film> [width] [samples] [name]
import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';
const S=process.env.S,KIT=S+'/yl',[wk,take,tt,W=540,spp=8,name='']=process.argv.slice(2),work=path.join(S,wk);
const {still}=await import(KIT+'/film/trace.mjs'),{dress,PYTHON}=await import(KIT+'/setup.mjs'),{flight}=await import(KIT+'/film/camera.mjs'),{build}=await import(KIT+'/node_modules/esbuild/lib/main.js');
if(!fs.existsSync(work+'/pub')){for(const d of['pub','still','film','frames'])fs.mkdirSync(work+'/'+d,{recursive:true});for(const f of['tex','car.glb','Cairo.ttf'])fs.symlinkSync(S+'/yw/pub/'+f,work+'/pub/'+f);fs.writeFileSync(work+'/pub/scene.html','<body><script type="module" src="scene.bundle.js"></script></body>')}
dress(work,take);const {KEYS}=await import(KIT+`/scenes/${take}/camera.mjs`);
const T0={yoshi1:0,yoshi2:20.9,yoshi3:28.2,yoshi4:41.55,yoshi7:42.25,yoshi6:44.15}[take],t=tt-T0;
const c=JSON.parse(fs.readFileSync(work+'/scene.json')),sec=KEYS.at(-1)[0];
const cams=flight(KEYS,sec,30),cam=cams[Math.min(cams.length-1,Math.round(t*30))];
c.still={...c.still,w:+W,h:Math.round(W*16/9),samples:+spp,camera:cam,at:t,textures:+(process.env.TS||2048)};fs.writeFileSync(work+'/scene.json',JSON.stringify(c));
await build({bundle:true,logLevel:'error',nodePaths:[KIT+'/node_modules'],alias:{'@scene':KIT+'/scenes/'+take},format:'esm',entryPoints:[KIT+'/engine/render.js'],outfile:work+'/pub/scene.bundle.js'});
process.env.SWIFTSHADER_THREADS??='4';process.env.SWIFTSHADER_SUSTAINED_THREADS??='4';
await still(work);execFileSync(PYTHON,[KIT+'/film/still.py',work],{stdio:'inherit'});fs.mkdirSync(S+'/shots',{recursive:true});fs.copyFileSync(work+'/still/still.png',`${S}/shots/${take}_${tt}${name}.png`);console.log('OK',take,tt);process.exit(0)
