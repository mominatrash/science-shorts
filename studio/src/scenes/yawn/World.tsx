import React,{useMemo} from 'react';
import * as T from 'three';
import {RoundedBox} from '@react-three/drei';
import {C,Ball,Pipe} from './parts';
type V=[number,number,number];
const Box:React.FC<{p:V;s:V;color:string;r?:number;metal?:number}>=({p,s,color,r=.04,metal=.1})=><RoundedBox position={p} args={s} radius={r} smoothness={3} castShadow receiveShadow><meshStandardMaterial color={color} roughness={.64} metalness={metal}/></RoundedBox>;
export const Table:React.FC<{p?:V;w?:number;d?:number;h?:number}>=({p=[0,0,0],w=3,d=1.4,h=1.2})=><group position={p}>
 <Box p={[0,-2.25+h,0]} s={[w,.14,d]} color='#76644e' r={.055}/>
 <Box p={[0,-2.25+h-.12,0]} s={[w-.1,.08,d-.1]} color='#172d3d' r={.02} metal={.6}/>
 {[-1,1].map(x=>[-1,1].map(z=><Box key={x+'_'+z} p={[x*(w/2-.15),-2.25+h/2,z*(d/2-.14)]} s={[.08,h,.08]} color='#526c7a' r={.015} metal={.8}/>))}
</group>;
const Flask:React.FC<{p:V;color?:string;s?:number}>=({p,color=C.cyan,s=1})=><group position={p} scale={s}>
 <mesh castShadow><sphereGeometry args={[.15,28,20]}/><meshPhysicalMaterial color='#cce8ef' roughness={.08} metalness={.05} transparent opacity={.22} depthWrite={false} clearcoat={1}/></mesh>
 <mesh position={[0,.21,0]}><cylinderGeometry args={[.048,.055,.28,20,1,true]}/><meshPhysicalMaterial color='#cce8ef' transparent opacity={.27} depthWrite={false} roughness={.08}/></mesh>
 <mesh position={[0,-.025,0]} scale={[1,.65,1]}><sphereGeometry args={[.128,24,16]}/><meshPhysicalMaterial color={color} roughness={.16} transparent opacity={.55} emissive={color} emissiveIntensity={.15}/></mesh>
 <mesh position={[0,.35,0]}><torusGeometry args={[.05,.012,8,24]}/><meshStandardMaterial color='#c5e1e5' roughness={.25}/></mesh>
</group>;
const Books:React.FC=()=> <group>{Array.from({length:11},(_,i)=><Box key={i} p={[(i-5)*.17,-.68+(i%3)*.035,0]} s={[.12,.45+(i%3)*.07,.32]} color={['#d2b38a','#4e8291','#a26846','#314c66'][i%4]} r={.01}/>)}</group>;
const Plant:React.FC=()=> <group>
 <mesh castShadow><cylinderGeometry args={[.22,.16,.38,32]}/><meshStandardMaterial color='#a76e4a' roughness={.9}/></mesh>
 <Pipe points={[[0,.1,0],[.02,.6,.02],[-.04,1.05,0]]} color='#4c6e60' r={.025}/>
 {[-1,1].map((s,i)=>[0,1,2].map(j=><mesh key={s+'_'+j} position={[s*(.13+j*.015),.4+j*.2,0]} rotation={[.1,0,s*(-.65)]} scale={[.17,.07,.012]}><sphereGeometry args={[1,20,12]}/><meshStandardMaterial color={j%2?'#688b78':'#3b6b62'} roughness={.8}/></mesh>))}
</group>;

// The backdrop is physical room geometry. Camera translation and rotation reveal
// different objects, perspectives, light pools and foreground occlusions.
export const World:React.FC<{t:number;theme?:'lab'|'brain'|'social'|'dogs'}>=({t,theme='lab'})=>{
 const brain=theme==='brain',dogs=theme==='dogs';
 return <>
  <color attach='background' args={['#182a3e']}/><fog attach='fog' args={['#1a2a3d',13,35]}/>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-2.25,0]} receiveShadow><planeGeometry args={[50,45]}/><meshPhysicalMaterial color={dogs?'#34434a':'#243848'} roughness={.52} metalness={.12}/></mesh>
  <Box p={[0,2.4,-5.8]} s={[18,9.3,.25]} color={brain?'#1b334b':dogs?'#294756':'#263d53'} r={.03}/>
  <Box p={[-7,2.3,-.7]} s={[.25,9.2,10.5]} color='#1f3549' r={.03}/>
  <Box p={[7,2.3,-.7]} s={[.25,9.2,10.5]} color='#2a3d4b' r={.03}/>
  <Box p={[0,-2.08,-5.57]} s={[14,.18,.12]} color='#415868' r={.015} metal={.4}/>
  {/* Tall inset window: its frame and jambs reveal the room's depth during arcs. */}
  <group position={[3.5,1.15,-5.55]}>
   <Box p={[0,0,0]} s={[2.5,3.1,.16]} color='#0e2438' r={.08}/>
   <mesh position={[0,0,.095]}><planeGeometry args={[2.18,2.8]}/><meshStandardMaterial color='#688c9d' emissive='#5a91a8' emissiveIntensity={.5} roughness={.35}/></mesh>
   <Box p={[0,-1.6,.15]} s={[2.7,.1,.45]} color='#aa957a' r={.03}/>
   <Box p={[0,0,.12]} s={[.035,2.82,.04]} color='#213c4d' r={.01}/>
   <spotLight position={[.3,2,2]} target-position={[-2,-2.1,2]} intensity={11} color='#adcfe1' angle={.8} penumbra={.7} castShadow shadow-mapSize={[2048,2048]} shadow-camera-near={.5} shadow-camera-far={20} shadow-normalBias={.02}/>
  </group>
  <Table p={[-2.9,0,-3.9]} w={3.9} d={1.35} h={1.2}/>
  <group position={[-3.45,-.71,-3.9]}><Flask p={[0,0,0]} color={C.cyan}/><Flask p={[.43,.02,.1]} color={C.orange} s={.83}/></group>
  {/* Small oscilloscope/monitor on the bench, with a physical support. */}
  <group position={[-1.9,-.2,-4.0]} rotation={[0,.16,0]}>
   <Box p={[0,0,0]} s={[1.15,.82,.16]} color='#25394a' r={.07} metal={.4}/>
   <mesh position={[0,0,.088]}><planeGeometry args={[.98,.64]}/><meshStandardMaterial color='#08222d' emissive='#153d4b' emissiveIntensity={.6}/></mesh>
   <Pipe points={Array.from({length:30},(_,i)=>[-.46+i*.032,.06*Math.sin(i*.6),.10] as V)} r={.008} color={C.cyan} glow={.7}/>
   <Box p={[0,-.57,0]} s={[.07,.3,.07]} color='#64818f' r={.01} metal={.8}/>
   <Box p={[0,-.74,0]} s={[.6,.07,.3]} color='#3a5363' r={.025} metal={.6}/>
  </group>
  <group position={[.25,0,-5.25]}>
   <Box p={[0,-.94,0]} s={[2.2,.09,.58]} color='#7f6b54' r={.025}/><Books/>
   <Box p={[0,.8,0]} s={[2.2,.09,.58]} color='#7f6b54' r={.025}/>
   <group position={[.57,1.04,.02]} scale={.72}><Plant/></group>
   <Flask p={[-.6,1.0,.03]} color={C.orange} s={1.2}/>
  </group>
  {/* An oblique foreground bench provides a distinct parallax layer. */}
  <Table p={[3.8,0,2.1]} w={2.4} d={1.25} h={.7}/>
  <Flask p={[3.55,-1.3,2.1]} color={C.cyan} s={1.35}/>
  <group position={[-5.2,-1.92,-2.2]}><Plant/></group>
  {brain&&<>
   <Box p={[0,-1.85,-.35]} s={[2.45,.14,1.7]} color='#a6b8bc' r={.12} metal={.55}/>
   <mesh position={[0,-1.33,-.4]}><cylinderGeometry args={[.07,.1,1.0,24]}/><meshStandardMaterial color='#8ba4ae' metalness={.9} roughness={.24}/></mesh>
   <Pipe points={[[-2,-1.8,-1.4],[-2.3,.2,-1.8],[-1.6,2.2,-2],[0,2.65,-2.2],[1.8,2.0,-2.0],[2.3,-.3,-1.8],[2,-1.8,-1.5]]} color='#516f81' r={.11}/>
  </>}
  {dogs&&<>
   <Box p={[0,-2.17,-2.1]} s={[6.2,.09,3.9]} color='#58666b' r={.1}/>
   <mesh position={[2.55,-2.1,.25]}><cylinderGeometry args={[.3,.25,.12,40,1,true]}/><meshStandardMaterial color='#b0c0c4' metalness={.85} roughness={.3} side={T.DoubleSide}/></mesh>
  </>}
 </>;
};
