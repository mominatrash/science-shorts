import React, {useMemo} from 'react';
import * as T from 'three';
import {BRAND, P, rng} from '../../lib/anim';

export const C=BRAND;
type V=[number,number,number];
export const Ball:React.FC<{p?:V;s?:V;color?:string;rough?:number;metal?:number;glow?:number}> = ({p=[0,0,0],s=[1,1,1],color='#d8b59a',rough=.48,metal=0,glow=0})=><mesh position={p} scale={s} castShadow receiveShadow><sphereGeometry args={[1,64,48]}/><meshPhysicalMaterial color={color} roughness={rough} metalness={metal} clearcoat={.17} emissive={color} emissiveIntensity={glow}/></mesh>;
export const Pipe:React.FC<{points:V[];r?:number;color?:string;glow?:number;opacity?:number}> = ({points,r=.02,color=C.cyan,glow=0,opacity=1})=>{
  const g=useMemo(()=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),72,r,12,false),[JSON.stringify(points),r]);
  return <mesh geometry={g}><meshStandardMaterial color={color} roughness={.35} metalness={.2} emissive={color} emissiveIntensity={glow} transparent={opacity<1} opacity={opacity} depthWrite={opacity===1}/></mesh>;
};
export const Base:React.FC<{r?:number;y?:number;color?:string;ring?:string}>=({r=1.25,y=-2.14,color='#26384d',ring=C.cyan})=><group position={[0,y,0]}>
  <mesh receiveShadow castShadow><cylinderGeometry args={[r,r*1.05,.14,80]}/><meshPhysicalMaterial color={color} roughness={.3} metalness={.65} clearcoat={.5}/></mesh>
  <mesh position={[0,.075,0]} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[r*.96,.014,8,96]}/><meshStandardMaterial color={ring} emissive={ring} emissiveIntensity={1.8}/></mesh>
</group>;

export function yawnAt(t:number,start:number,duration=3.2){return P(t,start,start+.85,'sine.inOut')*(1-P(t,start+duration-.9,start+duration,'sine.inOut'));}

export const Dog:React.FC<{yawn?:number;color?:string;collar?:string;t?:number}>=({yawn=0,color='#ba9269',collar=C.orange,t=0})=><group>
  <Ball p={[0,-.65,-.16]} s={[.49,.68,.85]} color={color} rough={.95}/>
  <Ball p={[0,-.28,.39]} s={[.4,.62,.42]} color={color} rough={.93}/>
  {[-1,1].map(s=><group key={s}>
    <Ball p={[s*.28,-1.03,.55]} s={[.12,.48,.13]} color={color}/>
    <Ball p={[s*.29,-1.45,.64]} s={[.17,.11,.25]} color='#c3a17d'/>
    <Ball p={[s*.36,-1.13,-.58]} s={[.2,.34,.28]} color={color}/>
    <Ball p={[s*.35,-1.43,-.4]} s={[.2,.1,.28]} color={color}/>
    {[0,1].map(i=><Pipe key={i} points={[[s*.29-.05+i*.07,-1.42,.83],[s*.29-.05+i*.07,-1.38,.72]]} r={.009} color='#715640'/>)}
  </group>)}
  <Pipe points={[[.2,-.65,-.9],[.55,-.66,-1.21],[.86,-.4+Math.sin(t*1.7)*.08,-1.2],[.91,-.15,-1.06]]} r={.09} color={color}/>
  <group position={[0,.25,.65]} rotation={[-.12*yawn,.05*Math.sin(t*.7),0]}>
    <Ball s={[.43,.46,.42]} color={color}/>
    {[-1,1].map(s=><group key={s}>
      <Ball p={[s*.43,-.06,-.03]} s={[.145,.39,.19]} color='#7c593e' rough={.95}/>
      <Ball p={[s*.19,.095,.359]} s={[.065,.042*(1-yawn)+.008,.026]} color='#29221f' rough={.18}/>
      <Ball p={[s*.18,.107,.385]} s={[.013,.01*(1-yawn),.006]} color='#eee7d5'/>
      <Ball p={[s*.14,-.1,.4]} s={[.2,.16,.26]} color='#c9aa86'/>
      {[0,1,2].map(i=><Ball key={i} p={[s*(.12+i*.036),-.11-i*.021,.638-i*.005]} s={[.009,.009,.006]} color='#554537'/>)}
    </group>)}
    <Ball p={[0,-.115,.637]} s={[.13,.082,.072]} color='#2d2826' rough={.26}/>
    <group position={[0,-.19,.3]} rotation={[yawn*.65,0,0]}>
      <Ball p={[0,-.04,.17]} s={[.26,.065+.11*yawn,.24]} color='#38282b'/>
      <Ball p={[0,-.10,.17]} s={[.27,.07,.25]} color={color}/>
      {yawn>.15&&<><Ball p={[0,-.06,.29]} s={[.125,.035,.12]} color='#c5777e'/>{[-1,1].map(s=><mesh key={s} position={[s*.17,.025,.25]}><coneGeometry args={[.025,.10,16]}/><meshStandardMaterial color='#f0e5cb'/></mesh>)}</>}
    </group>
  </group>
  <mesh position={[0,-.11,.49]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.32,.045,10,48]}/><meshStandardMaterial color={collar} roughness={.65}/></mesh>
  <Ball p={[0,-.23,.79]} s={[.075,.095,.018]} color='#c2a574' metal={.85} rough={.25}/>
</group>;

export const OxygenTank:React.FC<{t:number}>=({t})=><group>
  <mesh position={[0,-.4,0]} castShadow><capsuleGeometry args={[.38,1.45,12,40]}/><meshPhysicalMaterial color='#dce5e9' metalness={.8} roughness={.26} clearcoat={.6}/></mesh>
  <mesh position={[0,.58,0]} castShadow><cylinderGeometry args={[.12,.12,.3,24]}/><meshStandardMaterial color='#baa474' metalness={.9} roughness={.25}/></mesh>
  <mesh position={[.14,.65,0]} rotation={[0,0,Math.PI/2]}><torusGeometry args={[.15,.025,8,32]}/><meshStandardMaterial color={C.orange} metalness={.7}/></mesh>
  <mesh position={[0,-.15,0]}><cylinderGeometry args={[.386,.386,.3,40]}/><meshStandardMaterial color={C.cyan} roughness={.4} metalness={.5}/></mesh>
  <Pipe points={[[.1,.55,.1],[.55,.53,.22],[.8,.1,.42],[1.25,-.15,.45],[1.65,.1,.36]]} r={.035} color='#75a7b8'/>
  {Array.from({length:9},(_,i)=>{const u=(t*.24+i/9)%1;return <group key={i} position={[.6+u*1.7,.15+Math.sin(u*4+i)*.28,.28]}><Ball s={[.035,.035,.035]} color={C.cyan} glow={1.1}/><Ball p={[.065,0,0]} s={[.035,.035,.035]} color={C.cyan} glow={1.1}/></group>;})}
</group>;

export const Dust:React.FC<{t:number}>=({t})=>{
  const ps=useMemo(()=>{const r=rng(104);return Array.from({length:35},()=>[(r()-.5)*15,(r()-.5)*11,(r()-.5)*12] as V)},[]);
  return <group>{ps.map((p,i)=><mesh key={i} position={[p[0]+.06*Math.sin(t*.4+i),p[1]+.08*Math.cos(t*.3+i),p[2]]}><sphereGeometry args={[.012+(i%3)*.006,6,6]}/><meshBasicMaterial color={i%3===0?C.orange:'#8fa6bd'} transparent opacity={.2} depthWrite={false}/></mesh>)}</group>;
};

export const MotorStrip:React.FC<{t:number;amount?:number}>=({t,amount=1})=><group>
  {[-1,1].map(side=><group key={side}>
    <Pipe points={[[side*.10,.635,.11],[side*.33,.59,.13],[side*.53,.45,.16],[side*.65,.28,.19],[side*.71,.01,.20],[side*.65,-.18,.18]]} r={.028} color={C.orange} glow={1.1*amount}/>
    {Array.from({length:6},(_,i)=>{const a=(i/6+t*.32)%1;return <Ball key={i} p={[side*(.10+.61*Math.sin(a*Math.PI*.58)),.635-a*.82,.16]} s={[.018,.018,.018]} color='#ffd6a3' glow={1.5*amount}/>;})}
  </group>)}
</group>;
