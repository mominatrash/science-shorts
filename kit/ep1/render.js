// usage: node render.js stills t1,t2,...   |  node render.js range start end out.mp4
const {chromium}=require('playwright');const {spawn}=require('child_process');const fs=require('fs');const path=require('path');
(async()=>{
 const mode=process.argv[2];
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto('file://'+path.join(__dirname,'index.html'));await p.evaluate(()=>window.ready);
 if(errs.length){console.error(errs.join('\n'));}
 if(mode==='stills'){
  const ts=process.argv[3].split(',').map(Number);fs.mkdirSync(path.join(__dirname,'stills'),{recursive:true});
  for(const t of ts){await p.evaluate(t=>render(t),t);await p.screenshot({path:path.join(__dirname,'stills',`s_${t.toFixed(2)}.jpg`),type:'jpeg',quality:85});}
  if(errs.length)console.error(errs.join('\n'));
 }else{
  const a=+process.argv[3],e=+process.argv[4],out=process.argv[5];const tmp=out.replace(/\.mp4$/,'.tmp.mp4');
  const n0=Math.round(a*30),n1=Math.round(e*30);
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-r','30',tmp],{stdio:['pipe','inherit','inherit']});
  for(let n=n0;n<n1;n++){await p.evaluate(t=>render(t),n/30);const buf=await p.screenshot({type:'jpeg',quality:92});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}
  ff.stdin.end();await new Promise((res,rej)=>ff.on('close',c=>c===0?res():rej(new Error('ffmpeg '+c))));fs.renameSync(tmp,out);
  if(errs.length)console.error(errs.join('\n'));
 }
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
