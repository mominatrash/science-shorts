import React,{useMemo} from 'react';
import * as T from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill,useCurrentFrame} from 'remotion';
import {RoundedBox} from '@react-three/drei';
import {BrandBackground,CamRig,Post,StudioEnv,Cam} from '../../three/common';
import {GlassHead} from '../../scenes/smell/parts';
import {Cerebrum as Brain} from './Brain';
import {P,lerp,track} from '../../lib/anim';
import {C,Base,Pipe,Ball,Dog,OxygenTank,Dust,MotorStrip} from './parts';
import {Character,yawn} from './Character';
import {World} from './World';

export const B=[0,5.9,12.9,18.1,33.34,36.82,44.28,51.96,55.52];
const time=(start:number)=>start+useCurrentFrame()/60;
export const Lights:React.FC=()=> <><StudioEnv/><ambientLight intensity={.42} color='#bfd2e9'/><directionalLight position={[4,7,6]} intensity={2.8} color='#ffead3' castShadow shadow-mapSize={[4096,4096]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-camera-near={.5} shadow-camera-far={30} shadow-normalBias={.025}/><directionalLight position={[-5,3,-4]} intensity={1.8} color={C.cyan}/><pointLight position={[4,.4,1]} intensity={4} distance={10} color={C.orange}/></>;
const Floor:React.FC=()=> <mesh rotation={[-Math.PI/2,0,0]} position={[0,-2.25,0]} receiveShadow><planeGeometry args={[160,160]}/><meshPhysicalMaterial color='#172435' metalness={.27} roughness={.4}/></mesh>;
export const Stage:React.FC<{t:number;cam:Cam;focus?:[number,number,number];children:React.ReactNode;bokeh?:number;theme?:'lab'|'brain'|'social'|'dogs'}>=({t,cam,focus=[0,-.25,0],children,bokeh=1.7,theme='lab'})=><ThreeCanvas width={1080} height={1920} dpr={1.5} shadows gl={{antialias:false}}><CamRig cam={cam} offsetY={240}/><Lights/><World t={t} theme={theme}/><Dust t={t}/>{children}<Post focus={focus} bokeh={bokeh} bloom={.4} dof={theme==='brain'}/></ThreeCanvas>;
const Actor:React.FC<{cam:Cam;p:[number,number,number];s?:number}&React.ComponentProps<typeof Character>>=({cam,p,s=1,...props})=><group position={p} rotation={[0,Math.atan2(cam.x-p[0],cam.z-p[2]),0]} scale={s}><Character {...props}/></group>;

export const Phone:React.FC<{t:number;start:number;duration?:number}>=({t,start,duration=3.7})=><group>
 <RoundedBox args={[2.1,3.8,.22]} radius={.19} smoothness={5} castShadow><meshPhysicalMaterial color='#536474' metalness={.9} roughness={.2} clearcoat={.5}/></RoundedBox>
 <RoundedBox args={[1.93,3.61,.035]} radius={.145} position={[0,0,.14]}><meshStandardMaterial color='#203547' roughness={.45}/></RoundedBox>
 <group position={[0,.05,.18]} scale={.82}><Character t={t} start={start} duration={duration}/></group>
 <mesh position={[0,1.69,.17]} rotation={[0,0,Math.PI/2]}><capsuleGeometry args={[.04,.43,6,24]}/><meshStandardMaterial color='#0a101a'/></mesh>
 <Pipe points={[[-.73,-1.56,.18],[.73,-1.56,.18]]} color='#486479' r={.012}/>
 <Pipe points={[[-.73,-1.56,.20],[-.73+1.46*((t*.14)%1),-1.56,.20]]} color={C.orange} r={.015} glow={.8}/>
 <mesh position={[0,-1.72,.18]} rotation={[0,0,Math.PI/2]}><capsuleGeometry args={[.013,.42,4,20]}/><meshStandardMaterial color='#c0d6e0'/></mesh>
</group>;
const Card:React.FC<{children:React.ReactNode;top?:number;bottom?:number;color?:string;opacity?:number;size?:number}>=({children,top,bottom=230,color=C.orange,opacity=1,size=44})=><div dir='rtl' style={{position:'absolute',left:65,right:65,top,bottom:top===undefined?bottom:undefined,textAlign:'center',color:'#fff',fontFamily:'MizwalaCairo',fontWeight:800,fontSize:size,lineHeight:1.5,opacity,textShadow:'0 5px 20px #000c'}}><span style={{display:'inline-block',padding:'12px 28px',borderRadius:18,background:'#0b1525de',border:`1.5px solid ${color}85`,boxShadow:'0 10px 35px #0004'}}>{children}</span></div>;

const camHook=track({x:-1.45,y:.5,z:6.7,tx:-.95,ty:.45,tz:.1,fov:35,roll:0},(tl,o)=>{tl.to(o,{x:-.8,y:.8,z:8.7,tx:-.35,ty:-.05,duration:2.2,ease:'power3.inOut'},0).to(o,{x:1.4,y:1.45,z:9.7,tx:.2,ty:-.25,duration:1.8,ease:'sine.inOut'},2.2).to(o,{x:1.8,y:.75,z:7.9,tx:1.0,ty:.15,duration:1.9,ease:'power3.inOut'},4.0)});
export const Hook:React.FC=()=>{
 const t=time(B[0]),cam=camHook(t);
 return <AbsoluteFill><Stage t={t} cam={cam}>
  <Actor cam={cam} p={[-.95,-.65,.1]} t={t} start={.05} duration={3.7}/>
  <Actor cam={cam} p={[1.02,-.65,-.65]} t={t} start={1.85} duration={3.8} shirt='#7d9fa7' seed={1}/>
  {t>1.2&&<Pipe points={[[-.38,.2,.2],[.03,.4,.3],[.4,.35,-.1],[.75,.2,-.6]]} r={.014} color={C.orange} glow={1.3} opacity={P(t,1.2,1.7)}/>} 
 </Stage></AbsoluteFill>;
};
const camOxygen=track({x:-1.8,y:1.0,z:8.5,tx:-.8,ty:-.25,tz:0,fov:35},(tl,o)=>{tl.to(o,{x:2.6,y:1.15,z:8.6,tx:.45,ty:-.15,duration:4.5,ease:'sine.inOut'},5.9).to(o,{x:1.4,y:.6,z:7.9,tx:.5,duration:2.5,ease:'power3.inOut'},10.4)});
export const Oxygen:React.FC=()=>{
 const t=time(B[1]),cam=camOxygen(t);return <AbsoluteFill><Stage t={t} cam={cam}>
  <group position={[-1.05,-.2,.15]} scale={1.12}><OxygenTank t={t}/><Base y={-1.82} r={.68}/></group>
  <Actor cam={cam} p={[.92,-.65,-.18]} t={t} start={9.2} duration={3.6} shirt='#9db7bc'/>
  <mesh position={[.92,.22,.12]} scale={[.27,.21,.13]}><sphereGeometry args={[1,40,24]}/><meshPhysicalMaterial color='#b8e9f5' transparent opacity={.19} depthWrite={false} clearcoat={1} roughness={.1}/></mesh>
  <Pipe points={[[-.8,.38,.25],[0,-.1,.4],[.55,-.05,.4],[.8,.2,.27]]} r={.022} color='#7ba1b4'/>
 </Stage>
 <Card opacity={P(t,9.94,10.35)*(1-P(t,11.15,11.5))} color={C.cyan}><span style={{color:C.cyan,fontSize:66,fontWeight:900}}>100%</span> أكسجين</Card>
 <Card opacity={P(t,11.1,11.55)} color={C.red}>التثاؤب: <span style={{color:C.red}}>ما تغيّر</span></Card>
 </AbsoluteFill>;
};
const camVideo=track({x:-2.8,y:.8,z:8.1,tx:-1.1,ty:.2,tz:0,fov:35,roll:-.025},(tl,o)=>{tl.to(o,{x:2.2,z:9.0,y:1.6,tx:1.0,ty:-.1,roll:.025,duration:5.2,ease:'power3.inOut'},12.9)});
export const Video:React.FC=()=>{
 const t=time(B[2]),cam=camVideo(t);return <AbsoluteFill><Stage t={t} cam={cam}>
  <group position={[-1.12,.05,.1]} rotation={[0,.24,-.05]}><Phone t={t} start={13.0}/></group>
  <Actor cam={cam} p={[1.3,-.65,-.25]} t={t} start={15.5} duration={3.4} shirt='#7e9fa7' seed={2}/>
  <Pipe points={[[-.26,.25,.4],[.3,.5,.9],[.6,.65,.55],[1.1,.4,.1]]} r={.016} color={C.orange} glow={1.2} opacity={P(t,15,15.7)}/>
 </Stage><Card opacity={P(t,16.82,17.3)} color={C.orange}><span style={{color:C.orange}}>أكثر من النص</span> في هذه التجربة</Card></AbsoluteFill>;
};

const camBrain=track({x:3.1,y:.9,z:7.6,tx:0,ty:.05,tz:0,fov:35,roll:0},(tl,o)=>{
 tl.to(o,{x:1.3,y:1.3,z:7.0,duration:4,ease:'power3.inOut'},18.1)
 .to(o,{x:-3.4,y:2.6,z:5.8,roll:-.025,duration:6.5,ease:'sine.inOut'},22.1)
 .to(o,{x:-2.2,y:1.45,z:6.4,roll:.015,duration:4.74,ease:'sine.inOut'},28.6);
});
const Coil:React.FC<{t:number}>=({t})=><group position={[-1.0,.95,.12]} rotation={[.14,.25,-.35]} scale={.8}>
 {[-1,1].map(s=><group key={s} position={[s*.23,0,0]}><mesh><torusGeometry args={[.24,.052,12,48]}/><meshStandardMaterial color='#2b3545' roughness={.4} metalness={.65}/></mesh><mesh position={[0,0,.04]}><torusGeometry args={[.20,.012,8,48]}/><meshStandardMaterial color={C.orange} emissive={C.orange} emissiveIntensity={.5}/></mesh></group>)}
 <Pipe points={[[0,0,0],[0,.33,-.08],[-.2,.65,-.13],[-.5,.8,-.17]]} r={.07} color='#2b3545'/>
</group>;
export const BrainScene:React.FC=()=>{
 const t=time(B[3]),inside=P(t,20.8,22.2),activity=P(t,24.6,25.2);
 return <AbsoluteFill><Stage t={t} cam={camBrain(t)} focus={[0,.18,0]} bokeh={1.6} theme='brain'>
  <group position={[0,.05,0]} rotation={[0,-.1,0]} scale={1.25}>
   {t<22.5&&<GlassHead op={.65*(1-inside)}/>}
   <group position={[0,.14,-.16]} scale={.86}><Brain/><MotorStrip t={t} amount={activity}/></group>
  </group>
  {t>23.2&&<Coil t={t}/>}
 </Stage>
 <Card opacity={P(t,25.72,26.1)*(1-P(t,28.5,28.9))}><span style={{fontSize:70,color:C.orange,fontWeight:900}}>36</span> شخص <span style={{fontSize:29,color:'#b3c6d7'}}>— نوتنغهام، 2017</span></Card>
 <Card opacity={P(t,30.6,31.1)} color={C.orange}>استثارة أعلى <span style={{color:C.cyan}}>↔</span> قابلية أكبر للتثاؤب</Card>
 <div dir='rtl' style={{position:'absolute',bottom:155,left:0,right:0,fontFamily:'MizwalaCairo',textAlign:'center',fontSize:24,color:'#a4bacb',opacity:P(t,21.4,22)}}>تمثيل توضيحي للمخ ومنطقة الحركة</div>
 </AbsoluteFill>;
};
export const Resist:React.FC=()=>{
 const t=time(B[4]),q=P(t,34.26,35.5),cam={x:1.6-(t-33.34)*.65,y:.8,z:7.8-(t-33.34)*.28,tx:0,ty:.2,tz:0,fov:35};
 return <AbsoluteFill><Stage t={t} cam={cam}>
  <Actor cam={cam} p={[0,-.49,.1]} s={1.12} t={t} start={33.1} duration={4.0} shirt='#f3e7d4'/>
 </Stage><Card opacity={P(t,35.24,35.6)} color={C.orange}>الرغبة بالتثاؤب <span style={{color:C.orange}}>تزيد ↑</span></Card></AbsoluteFill>;
};
const camSocial=track({x:-2.8,y:1.1,z:10.4,tx:-.8,ty:-.2,tz:0,fov:35},(tl,o)=>{tl.to(o,{x:-.4,y:1.5,z:10.6,tx:-.8,duration:4.5,ease:'sine.inOut'},36.82).to(o,{x:2.0,y:1.2,z:9.4,tx:1.1,ty:-.5,duration:1.05,ease:'power3.inOut'},41.32).to(o,{x:3.5,y:.9,z:6.7,tx:2.35,ty:-.85,tz:-1.7,duration:1.85,ease:'sine.inOut'},42.43)});
export const Social:React.FC=()=>{
 const t=time(B[5]),cam=camSocial(t),focus:[number,number,number]=t<41.4?[-.8,-.2,.1]:t<42.7?[1.16,-.6,-1.2]:[2.35,-.8,-2.7];return <AbsoluteFill><Stage t={t} cam={cam} theme='social' focus={focus} bokeh={1.0}>
  <Actor cam={cam} p={[-1.5,-.92,.35]} s={.85} t={t} start={38.4} duration={3.4}/>
  <Actor cam={cam} p={[-.45,-.92,-.16]} s={.85} t={t} start={39.0} duration={3.3} shirt='#a9bec3' seed={1}/>
  <Actor cam={cam} p={[1.16,-1.07,-1.2]} s={.75} t={t} start={41.0} duration={3.3} shirt='#718f9c' seed={2}/>
  <Actor cam={cam} p={[2.35,-1.27,-2.7]} s={.63} t={t} start={44.0} duration={3.5} shirt='#667079' skin='#cda285' seed={3} opacity={.66}/>
  <Pipe points={[[-1.4,.18,.4],[-1,.4,.25],[-.45,.22,-.1]]} r={.027} color={C.orange} glow={1.4}/>
  <Pipe points={[[-.35,.18,-.1],[.3,.4,-.5],[1.1,.2,-1.2]]} r={.017} color={C.cyan} glow={.7}/>
 </Stage>
 <Card opacity={P(t,40.5,40.75)*(1-P(t,41.4,41.65))} color={C.orange}>أهل <span style={{color:C.orange}}>← أقوى</span></Card>
 <Card opacity={P(t,41.9,42.15)*(1-P(t,42.7,42.9))} color={C.cyan}>أصدقاء</Card>
 <Card opacity={P(t,43.44,43.75)} color='#8298ac'>غرباء <span style={{color:'#b4c2d0'}}>← أقل</span></Card>
 </AbsoluteFill>;
};

const DogMini:React.FC<{color:string;active:boolean}>=({color,active})=><group>
 <Ball p={[0,-.4,-.1]} s={[.36,.47,.57]} color={color} rough={.92}/>
 <Ball p={[0,.15,.3]} s={[.32,.33,.29]} color={color} rough={.88}/>
 <Ball p={[0,.03,.57]} s={[.23,.14,.2]} color={color}/>
 <Ball p={[0,.08,.72]} s={[.09,.055,.035]} color='#282b30'/>
 {[-1,1].map(s=><group key={s}><Ball p={[s*.32,.04,.24]} s={[.10,.25,.12]} color={color}/><Ball p={[s*.2,-.81,.28]} s={[.1,.2,.15]} color={color}/><Ball p={[s*.13,.22,.56]} s={[.035,.035,.015]} color='#182333'/></group>)}
 <mesh position={[0,-.98,0]} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[.55,.027,6,32]}/><meshStandardMaterial color={active?C.orange:'#536475'} emissive={active?C.orange:'#000'} emissiveIntensity={active?1:0}/></mesh>
</group>;
const camDogs=track({x:2.0,y:1.1,z:9.6,tx:0,ty:-.45,tz:0,fov:35},(tl,o)=>{
 tl.to(o,{x:1.5,y:1.4,z:10.2,duration:2.88,ease:'sine.inOut'},44.28)
 .to(o,{x:1.0,y:4.6,z:11.6,ty:-.9,tz:-1.1,duration:2.6,ease:'power3.inOut'},47.16)
 .to(o,{x:-.3,y:5.0,z:11.4,duration:2.2,ease:'sine.inOut'},49.76);
});
export const Dogs:React.FC=()=>{
 const t=time(B[6]),reveal=P(t,47.16,48.1),active=Math.floor(20*P(t,49.98,51.1)),cam=camDogs(t);
 return <AbsoluteFill><Stage t={t} cam={cam} focus={[0,-.7,-.7]} bokeh={1.2} theme='dogs'>
  <Actor cam={cam} p={[-1.15,-.92,.55]} s={.85} t={t} start={48.4} duration={3.3}/>
  <group position={[1.1,-.89,.25]} scale={.85} rotation={[0,-.25,0]}><Dog t={t} yawn={yawn(t,49.0,3.4)}/></group>
  {reveal>.01&&Array.from({length:28},(_,i)=>{const row=Math.floor(i/7),col=i%7;return <group key={i} position={[(col-3)*.88,-1.63,-1.15-row*.92]} scale={.36} rotation={[0,-.06,0]}><DogMini color={i<active?'#c69b70':['#7a7770','#b69a77','#c6b5a0'][i%3]} active={i<active}/></group>;})}
 </Stage>
 <Card opacity={P(t,47.16,47.5)*(1-P(t,49.6,50))} color={C.cyan}><span style={{fontSize:67,color:C.cyan,fontWeight:900}}>29</span> كلب في التجربة</Card>
 <Card opacity={P(t,51.1,51.5)} color={C.orange}><span style={{fontSize:70,color:C.orange,fontWeight:900}}>21</span> من <span style={{fontSize:60}}>29</span> تثاوبوا</Card>
 </AbsoluteFill>;
};
export const End:React.FC=()=>{
 const t=time(B[7]),back=P(t,53.2,55.45,'power3.inOut'),initial=camHook(0);
 const cam={x:lerp(-.3,initial.x,back),y:lerp(5.0,initial.y,back),z:lerp(11.4,initial.z,back),tx:lerp(0,initial.tx,back),ty:lerp(-.9,initial.ty,back),tz:lerp(0,initial.tz,back),fov:35};
 return <AbsoluteFill><Stage t={t} cam={cam} bokeh={.7}>
  {back<.999&&<group position={[lerp(1.1,-5,back),-.89,.25]} scale={.85} rotation={[0,-.25,0]}><Dog t={t} yawn={.15}/></group>}
  <Actor cam={cam} p={[lerp(4,-.95,back),-.65,.1]} t={55.52-t} start={.05} duration={3.7}/>
  <Actor cam={cam} p={[lerp(6,1.02,back),-.65,-.65]} t={0} start={1.85} duration={3.8} shirt='#7d9fa7' seed={1}/>
 </Stage>
 <Card opacity={1-P(t,54.0,54.6)} color={C.orange}><span style={{fontSize:70,color:C.orange}}>21 / 29</span><br/><span style={{fontSize:27,color:'#b9cbd8'}}>نتيجة هذه العينة؛ المقارنة البشرية من دراسات مختلفة</span></Card>
 </AbsoluteFill>;
};
export const SCENES=[Hook,Oxygen,Video,BrainScene,Resist,Social,Dogs,End];
