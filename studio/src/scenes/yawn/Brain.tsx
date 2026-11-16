import React,{useMemo} from 'react';
import * as T from 'three';

// Closed-looking paired hemispheres with a narrow longitudinal fissure.
// The gyral grooves are illustrative anatomy, not a measured individual brain.
function hemisphere(side:number){
 const g=new T.SphereGeometry(1,112,88,side<0?-Math.PI/2:Math.PI/2,Math.PI);
 const p=g.attributes.position,col=new Float32Array(p.count*3),base=new T.Color('#dca59c'),deep=new T.Color('#a36766');
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const warp=.12*Math.sin(5*z+2*x)+.055*Math.sin(8*x-3*y);
  const a=Math.sin(17*(y+warp)+.7*Math.sin(6*z));
  const b=Math.sin(15*z+2.1*Math.sin(5*y)+.7*Math.sin(4*x));
  const ga=Math.exp(-a*a/.035),gb=Math.exp(-b*b/.028);
  const sulcus=Math.min(1,ga*.85+gb*.6);
  const k=1-.031*sulcus+.006*Math.sin(x*23+y*19+z*11);
  const temporal=Math.exp(-Math.pow((y+.5)/.24,2)-Math.pow((z-.3)/.65,2));
  p.setXYZ(i,x*.76*k+side*.018,y*.64*k-.065*temporal,z*.97*k);
  const c=base.clone().lerp(deep,sulcus*.57);col.set([c.r,c.g,c.b],i*3);
 }
 g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();return g;
}
export const Cerebrum:React.FC=()=>{
 const gs=useMemo(()=>[hemisphere(-1),hemisphere(1)],[]);
 const cb=useMemo(()=>{const g=new T.SphereGeometry(1,64,48),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1-.035*Math.pow(Math.cos(y*30+Math.sin(x*3)),8);p.setXYZ(i,x*.5*k,y*.24*k,z*.3*k);}g.computeVertexNormals();return g;},[]);
 return <group>
  {gs.map((g,i)=><mesh key={i} geometry={g} castShadow><meshPhysicalMaterial vertexColors roughness={.64} sheen={.25} sheenColor='#e2bbb0' clearcoat={.06} side={T.DoubleSide}/></mesh>)}
  {[-1,1].map(s=><mesh key={s} position={[s*.017,0,0]} scale={[.009,.61,.94]}><sphereGeometry args={[1,24,56]}/><meshStandardMaterial color='#b4827b' roughness={.8}/></mesh>)}
  <mesh geometry={cb} position={[0,-.45,-.71]} rotation={[.2,0,0]}><meshStandardMaterial color='#be8581' roughness={.69}/></mesh>
  <mesh position={[0,-.69,-.43]} rotation={[.35,0,0]}><capsuleGeometry args={[.085,.38,8,24]}/><meshStandardMaterial color='#c59389' roughness={.65}/></mesh>
 </group>;
};
