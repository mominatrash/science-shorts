import React,{useMemo} from 'react';
import * as T from 'three';
import {P,lerp} from '../../lib/anim';

// Native articulated illustration: no pose swapping. Every joint and face feature
// is driven continuously from the same deterministic Remotion time.
export function yawn(t:number,start:number,duration=3.5){
 return P(t,start+.18,start+1.0,'sine.inOut')*(1-P(t,start+duration-1.1,start+duration,'sine.inOut'));
}
export function drawCharacter(ctx:CanvasRenderingContext2D,t:number,start:number,duration:number,shirt:string,skin:string,seed=0){
 const q=yawn(t,start,duration),lift=P(t,start,start+.95,'sine.inOut')*(1-P(t,start+duration-.9,start+duration+.3,'sine.inOut'));
 const breath=Math.sin(t*1.6+seed)*1.4+q*3.2;
 const phase=(t+seed*.37)%4.6,blink=P(phase,.8,.89)*(1-P(phase,.94,1.09));
 const closed=Math.max(blink,q);
 ctx.clearRect(-40,0,720,1020);ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.translate(0,-breath);
 const ink='#101823';
 const path=(d:string,fill:string,stroke=ink,lw=8)=>{const p=new Path2D(d);ctx.fillStyle=fill;ctx.fill(p);if(lw){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke(p);}};
 const ellipse=(x:number,y:number,rx:number,ry:number,fill:string,stroke='',lw=0)=>{ctx.beginPath();ctx.ellipse(x,y,rx,Math.max(.01,ry),0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}};
 const line=(d:string,color=ink,lw=8)=>{const p=new Path2D(d);if(color===ink&&lw>=10){ctx.strokeStyle='#546979';ctx.lineWidth=lw+3;ctx.stroke(p);}ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.stroke(p);};
 // Legs remain planted while the torso takes a subtle breath.
 line('M277 660 C274 742 270 829 268 916',ink,11);line('M359 660 C365 747 367 833 368 916',ink,11);
 path('M268 903 C243 902 221 915 221 930 Q253 946 292 933 Q295 914 268 903','#3a4554');
 path('M369 903 C395 904 414 918 414 930 Q383 945 347 932 Q345 912 369 903','#3a4554');
 // Far arm and hand.
 line(`M230 481 C206 536 ${203-q*5} 609 ${211-q*4} 688`,ink,13);
 path(`M${211-q*4} 674 C193 678 193 706 205 719 Q211 721 208 701 Q215 724 222 714 Q226 688 ${211-q*4} 674`,skin,ink,6);
 // Neck, shirt and a restrained, hand-drawn fold.
 path('M282 365 L282 424 Q318 449 352 422 L349 365 Z',skin);
 path('M280 416 Q243 419 224 450 L201 505 Q216 523 244 523 L235 657 Q312 688 391 656 L385 523 Q415 520 430 501 L409 457 Q390 427 352 416 Q319 441 280 416 Z',shirt,ink,8);
 path('M282 417 Q315 443 350 417 L351 429 Q317 457 281 429 Z','#5ad1ff',ink,4);
 ctx.globalAlpha=.09;path('M245 514 Q253 618 329 659 Q278 660 244 648 Z','#b07443','',0);ctx.globalAlpha=1;
 // Head rotation is independent of the shoulders, anchored at the neck.
 ctx.save();ctx.translate(316,397);ctx.rotate(-.085*q+Math.sin(t*.65+seed)*.008);ctx.translate(-316,-397);
 const headG=ctx.createLinearGradient(200,150,440,380);headG.addColorStop(0,'#ffcb97');headG.addColorStop(1,skin);
 const d='M198 214 C192 166 220 119 268 104 C316 82 370 98 403 129 C436 160 449 208 442 251 C440 312 405 363 350 379 C293 397 240 378 211 337 C191 310 183 270 190 239 Z';
 const hp=new Path2D(d);ctx.fillStyle=headG;ctx.fill(hp);ctx.strokeStyle=ink;ctx.lineWidth=8;ctx.stroke(hp);
 ellipse(195,263,20,28,skin,ink,6);ellipse(440,254,13,23,skin,ink,5);
 // A compact swept hair silhouette, without individual wire-like strands.
 path('M197 246 Q175 226 184 192 L171 196 Q176 167 198 151 L187 149 Q213 128 238 125 Q237 106 259 93 L257 112 Q284 80 323 76 Q356 74 362 91 L350 104 Q390 92 409 110 L390 128 Q432 130 439 158 L420 164 Q437 186 432 209 Q419 189 409 168 Q378 188 341 169 Q309 184 278 158 Q261 194 234 198 Q231 230 211 249 Z','#292c36',ink,8);
 // Eyebrows and eyes smoothly close as the yawn grows.
 line(`M249 ${205-q*13} Q267 ${195-q*14} 282 ${203-q*10}`,ink,7);
 line(`M348 ${201-q*10} Q366 ${193-q*14} 381 ${204-q*12}`,ink,7);
 ctx.globalAlpha=1-closed;ellipse(268,249,10,17,'#111821');ellipse(365,245,10,17,'#111821');ctx.globalAlpha=1;
 ctx.globalAlpha=closed;line('M251 249 Q267 232 284 246',ink,7);line('M347 244 Q363 229 381 240',ink,7);ctx.globalAlpha=1;
 const mw=lerp(25,30,q),mh=lerp(1.4,46,q),my=lerp(315,316,q);
 if(q<.12){ctx.globalAlpha=1-q/.12;line('M292 318 Q317 325 341 312',ink,7);ctx.globalAlpha=1;}
 ctx.globalAlpha=Math.min(1,q/.12);ellipse(317,my,mw,mh,'#3c2026',ink,7);
 if(q>.02){ctx.save();ctx.beginPath();ctx.ellipse(317,my,mw-3,Math.max(.1,mh-3),0,0,Math.PI*2);ctx.clip();ellipse(317,my+mh*.72,mw*.8,mh*.37,'#dc7c79');ctx.restore();}ctx.globalAlpha=1;
 ctx.restore();
 // Near arm: shoulder/elbow rotations keep both limb lengths constant.
 const a=lerp(80,-15,lift)*Math.PI/180,b=lerp(90,-145,lift)*Math.PI/180;
 const ex=397+130*Math.cos(a),ey=478+130*Math.sin(a),hx=ex+130*Math.cos(b),hy=ey+130*Math.sin(b);
 line(`M397 478 L${ex} ${ey} L${hx} ${hy}`,ink,13);
 ctx.save();ctx.translate(hx,hy);ctx.rotate(lerp(0,-.6,lift));
 path('M-10 -15 C-27 -14 -30 9 -22 26 Q-14 39 -11 20 Q-3 44 8 30 Q20 12 10 -11 Q2 -25 -10 -15 Z',skin,ink,6);
 line('M-13 -6 Q-4 -2 2 7',ink,3.5);ctx.restore();ctx.restore();
}

export const Character:React.FC<{t:number;start?:number;duration?:number;shirt?:string;skin?:string;seed?:number;opacity?:number}>=({t,start=0,duration=3.5,shirt='#f5eee0',skin='#eaa66e',seed=0,opacity=1})=>{
 const {canvas,ctx,map}=useMemo(()=>{const canvas=document.createElement('canvas');canvas.width=2160;canvas.height=3060;const ctx=canvas.getContext('2d')!;ctx.setTransform(3,0,0,3,120,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=16;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;return {canvas,ctx,map};},[]);
 const depth=useMemo(()=>new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.2,side:T.DoubleSide}),[map]);
 drawCharacter(ctx,t,start,duration,shirt,skin,seed);map.needsUpdate=true;
 return <mesh castShadow customDepthMaterial={depth}><planeGeometry args={[2.64375,3.745]}/><meshBasicMaterial map={map} transparent opacity={opacity} depthWrite={false} toneMapped={false}/></mesh>;
};
