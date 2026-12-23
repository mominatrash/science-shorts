import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/examples/jsm/loaders/DRACOLoader.js';
import {MeshBVH} from 'three-mesh-bvh';
import {CAR,RY,at} from './actors';
const V=THREE.Vector3,TL=new THREE.TextureLoader();
const tex=async(f,srgb,rep=1,rep2)=>{const t=await TL.loadAsync('tex/'+f);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep2??rep);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.updateMatrix();return t};
const lin=(r,g,b)=>new THREE.Color().setRGB(r,g,b,THREE.LinearSRGBColorSpace);
const M=o=>new THREE.MeshPhysicalMaterial({side:THREE.DoubleSide,...o});
// world-space box projection: uv in metres + matching tangents
function boxUV(g){g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=g.attributes.normal,c=p.count,uv=new Float32Array(c*2),tg=new Float32Array(c*4);const N=new V,T=new V,B=new V,C=new V,a=new V;
 for(let i=0;i<c;i+=3){N.set(0,0,0);for(let k=0;k<3;k++)N.add(a.fromBufferAttribute(n,i+k));const x=Math.abs(N.x),y=Math.abs(N.y),z=Math.abs(N.z);const ax=x>=y&&x>=z?0:y>=z?1:2;
  for(let k=0;k<3;k++){const j=i+k;const P=[p.getX(j),p.getY(j),p.getZ(j)];if(ax==0){uv[2*j]=P[2];uv[2*j+1]=P[1];T.set(0,0,1);B.set(0,1,0)}else if(ax==1){uv[2*j]=P[0];uv[2*j+1]=P[2];T.set(1,0,0);B.set(0,0,1)}else{uv[2*j]=P[0];uv[2*j+1]=P[1];T.set(1,0,0);B.set(0,1,0)}
   a.fromBufferAttribute(n,j).normalize();T.addScaledVector(a,-T.dot(a)).normalize();const w=C.crossVectors(a,T).dot(B)<0?-1:1;tg.set([T.x,T.y,T.z,w],4*j)}}
 g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('tangent',new THREE.BufferAttribute(tg,4));return g}
// tyre: lathe around x with real tread grooves; r0 bead radius, R crown radius, w width
function tyre(w,r0,R,seg,hi){
 const pts=[];const h=R-r0;
 const side=[[.40,0],[.445,.03],[.462,.075],[.475,.12],[.468,.17],[.485,.30],[.497,.45],[.5,.58],[.494,.72],[.478,.84],[.455,.925],[.43,.965]];
 const cv=new THREE.CatmullRomCurve3(side.map(([a,b])=>new V(a*w,r0+b*h,0)));const ns=hi?46:20;const S=cv.getPoints(ns);
 const nt=hi?150:40;const crown=a=>r0+h*(.965+.035*(1-(a/.43)**2));
 for(const q of S)pts.push([q.x,q.y,0]);for(let i=1;i<nt;i++){const a=.43-.86*i/nt;pts.push([a*w,crown(a),1])}for(const q of S.slice().reverse())pts.push([-q.x,q.y,0]);
 const n=pts.length,pos=[],uv=[],idx=[];const gr=[[-.15,.006],[.15,.006],[-.33,.0048],[.33,.0048]];const ss=(x,a,b)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
 for(let j=0;j<=seg;j++){const th=j/seg*Math.PI*2;for(let i=0;i<n;i++){let[x,r,t]=pts[i];if(t){let d=0;const a=x/w;for(const[c,hw]of gr)d=Math.max(d,.0062*(1-ss(Math.abs(x-c*w),hw-.0008,hw)));
    const k=Math.abs(a);const pitch=(th*R/.036+(k>.33?1.2*(k-.33)/.1*Math.sign(a)+.5:a*5));const f=Math.abs((pitch%1+1)%1-.5)*.036;if(k>.35||(k<.12))d=Math.max(d,(k>.35?.0045:.003)*(1-ss(f,.0011,.0019)));r-=d}
   pos.push(x,r*Math.cos(th),r*Math.sin(th));uv.push(-j/seg*2,1-(r-r0)/h)}}
 for(let j=0;j<seg;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;idx.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const nn=g.attributes.normal;for(let i=0;i<n;i++){const a=i,b=seg*n+i;const v=new V().fromBufferAttribute(nn,a).add(new V().fromBufferAttribute(nn,b)).normalize();nn.setXYZ(a,v.x,v.y,v.z);nn.setXYZ(b,v.x,v.y,v.z)}
 return g}
function disc(R,ri,t){const s=new THREE.Shape();s.absarc(0,0,R,0,Math.PI*2);const h=new THREE.Path();h.absarc(0,0,ri,0,Math.PI*2,true);s.holes.push(h);
 const nA=24;for(let i=0;i<nA;i++)for(let k=0;k<4;k++){const r=ri+.012+(R-ri-.022)*(k+.4)/3.7,a=(i+k*.27)/nA*Math.PI*2;const c=new THREE.Path();c.absarc(r*Math.cos(a),r*Math.sin(a),.0031,0,Math.PI*2,true);s.holes.push(c)}
 const g=new THREE.ExtrudeGeometry(s,{depth:t,bevelEnabled:true,bevelSize:.0006,bevelThickness:.0006,bevelSegments:1,curveSegments:hiC});g.translate(0,0,-t/2);g.rotateY(Math.PI/2);return g}
let hiC=20;
function caliper(){const s=new THREE.Shape();const a0=-.52,a1=.52,R=.222,r=.150;s.absarc(0,0,R,a0,a1);s.absarc(0,0,r,a1-.05,a0+.05,true);s.closePath();
 const g=new THREE.ExtrudeGeometry(s,{depth:.03,bevelEnabled:true,bevelSize:.007,bevelThickness:.009,bevelSegments:6,curveSegments:40});g.translate(0,0,-.015);g.rotateY(-Math.PI/2);return g}
// drop triangles that exist twice (front + reversed copy); keep the first
function dedupe(g){g=g.index?g.toNonIndexed():g;const p=g.attributes.position.array,n=p.length/9,K=new Map,keep=[];for(let i=0;i<n;i++){const v=[0,1,2].map(k=>[0,1,2].map(c=>Math.round(p[i*9+k*3+c]*2500)).join()).sort().join('|');if(K.has(v))continue;K.set(v,i);keep.push(i)}
 const o=new THREE.BufferGeometry();for(const k in g.attributes){const A=g.attributes[k],z=A.itemSize*3,F=new Float32Array(keep.length*z);keep.forEach((t,j)=>F.set(A.array.subarray(t*z,t*z+z),j*z));o.setAttribute(k,new THREE.BufferAttribute(F,A.itemSize))}
 (window.dd||(window.dd=[])).push(n+'>'+keep.length);return o}
// the source mesh has an inner lining lying exactly on the painted skin: push coincident lining vertices inwards
function separate(s){const body=s.children.find(c=>c.name=='body');const bg=body.geometry,bv=new MeshBVH(bg),P=bg.attributes.position,I=bg.index;const hit={},v=new V,n=new V,a=new V,b=new V,c=new V;const st=[];
 for(const e of s.children){if(e===body||!e.isMesh||['paint','rubber','glass'].includes(e.material.name))continue;const p=e.geometry.attributes.position,N=e.geometry.attributes.normal;let k=0,f=0;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const h=bv.closestPointToPoint(v,hit,0,.0015);if(!h||h.distance>.0015)continue;const t=h.faceIndex*3;const g=j=>I?I.getX(t+j):t+j;a.fromBufferAttribute(P,g(0));b.fromBufferAttribute(P,g(1));c.fromBufferAttribute(P,g(2));b.sub(a);c.sub(a);b.cross(c).normalize();n.fromBufferAttribute(N,i);const d=n.dot(b);if(d<-.3){v.addScaledVector(b,-.0025-Math.max(0,v.clone().sub(a).dot(b)));p.setXYZ(i,v.x,v.y,v.z);k++}else if(d>.6)f++}
  if(k||f)st.push(e.name+':'+k+'/'+f+'/'+p.count)}window.dbg=[st,window.dd.join(' ')]}
export async function car(url,place,o={}){o={steer:-.2,led:3,flake:.16,...o};
 const s=new THREE.Scene();s.background=lin(0,0,0);
 const T={fl:await tex('flake_n.png',0,1/.5),pe:await tex('peel_n.png',0,1/.6),le:await tex('leather_n.png',0,1/.16),cd:await tex('carbon_d.png',1,1/.128),cn:await tex('carbon_n.png',0,1/.128),ty:await tex('tyre_n.png')};
 const v2=(a)=>new THREE.Vector2(a,a);
 const m={
  paint:M({color:lin(...(o.paint||[.40,.0028,.0042])),metalness:o.pm??.45,roughness:.33,normalMap:T.fl,normalScale:v2(o.flake??.16),clearcoat:1,clearcoatRoughness:.012,clearcoatNormalMap:T.pe,clearcoatNormalScale:v2(o.peel??.02),ior:1.5}),
  black:M({color:lin(.012,.012,.013),roughness:.42}),
  under:M({color:lin(.010,.010,.011),roughness:.6}),
  gloss:M({color:lin(.008,.008,.009),roughness:.16,clearcoat:1,clearcoatRoughness:.03}),
  grill:M({color:lin(.12,.12,.125),roughness:.4,metalness:.3}),
  metal:M({color:lin(.42,.42,.43),metalness:1,roughness:.3}),
  chrome:M({color:lin(.86,.87,.88),metalness:1,roughness:.035}),
  rim:M({color:lin(.60,.605,.615),metalness:1,roughness:.3,clearcoat:1,clearcoatRoughness:.04}),
  lip:M({color:lin(.72,.72,.73),metalness:1,roughness:.12}),
  rotor:M({color:lin(.26,.255,.25),metalness:1,roughness:.36}),
  hat:M({color:lin(.03,.03,.032),metalness:.6,roughness:.5}),
  nut:M({color:lin(.35,.35,.36),metalness:1,roughness:.22}),
  cal:M({color:lin(.62,.34,.004),roughness:.32,clearcoat:1,clearcoatRoughness:.04}),
  yellow:M({color:lin(.80,.50,.01),roughness:.3,clearcoat:1,clearcoatRoughness:.03}),
  ink:M({color:lin(.006,.006,.006),roughness:.35}),
  rubber:M({color:lin(.034,.034,.035),roughness:.46,normalMap:T.ty,normalScale:v2(1)}),
  leather:M({color:lin(.27,.105,.035),roughness:.48,normalMap:T.le,normalScale:v2(.55)}),
  leatherB:M({color:lin(.016,.015,.015),roughness:.5,normalMap:T.le,normalScale:v2(.5)}),
  carpet:M({color:lin(.012,.012,.012),roughness:1}),
  carbon:M({color:lin(1,1,1),map:T.cd,normalMap:T.cn,normalScale:v2(.5),roughness:.35,metalness:.2,clearcoat:1,clearcoatRoughness:.02}),
  glass:M({color:lin(.90,.945,.93),transmission:1,roughness:0,ior:1.5,thickness:0,side:THREE.DoubleSide}),
  tail:M({color:lin(.42,.004,.004),transmission:.35,roughness:.05,clearcoat:1,clearcoatRoughness:.01,thickness:0}),
  proj:M({color:lin(1,1,1),roughness:.1,emissive:lin(1,.97,.92),emissiveIntensity:o.lamp??14}),
  led:M({color:lin(.8,.8,.8),roughness:.3,emissive:lin(1,.98,.95),emissiveIntensity:o.led??5}),
  blue:M({color:lin(.02,.2,.6),roughness:.4}),
  joint:M({color:lin(.012,.012,.012),roughness:.8}),
  frame:M({color:lin(.02,.02,.02),roughness:.4,metalness:.5}),
 };for(const k in m)m[k].name=k;
 if(o.glassOnly)Object.assign(m.glass,{transmission:0,color:lin(0,0,0)}); // only what the glass mirrors
 if(o.nomap){m.paint.normalMap=null;m.paint.clearcoatNormalMap=null}
 const map={trim:'leatherB',lights_red:'tail',plastic_gray:'black',metal:'metal',lights:'proj',leds:'led',leather:'leather',interior_light:'under',grills:'grill',glass:'glass',chrome:'chrome',carpet:'carpet',carbon_fibre_trim:'carbon',carbon_fibre:'carbon',brakes:'tail',interior_dark:'black',body:'paint',blue:'blue',wipers:'black',yellow_trim:'yellow',steering_carbon:'carbon',steering_centre:'yellow',steering_column:'black',steering_leather:'leatherB',steering_metal:'metal',steering_red_lights:'tail',steering_trim:'leather'};
 const g=(await new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('draco/')).loadAsync('ferrari.glb')).scene;
 g.updateMatrixWorld(true);
 // steering applied in world space about each front hub
 const hub={},stM={};for(const w of['fl','fr','rl','rr']){const n=g.getObjectByName('wheel_'+w),ti=n.children.find(c=>c.name.startsWith('tire')),br=n.children.find(c=>c.name.startsWith('brake'));const B=new THREE.Box3().setFromObject(ti,true),D=new THREE.Box3().setFromObject(br,true);const c=B.getCenter(new V);hub[w]={B,D,c};const a=w[0]=='f'?(o.steer??0):0;stM[w]=new THREE.Matrix4().makeTranslation(c.x,c.y,c.z).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeTranslation(-c.x,-c.y,-c.z))}
 const list=[];g.traverse(x=>{if(x.isMesh)list.push(x)});
 const add=(geo,mat,mw,name)=>{const q=geo.clone();if(mw)q.applyMatrix4(mw);for(const k of Object.keys(q.attributes))if(!['position','normal','uv','tangent'].includes(k))q.deleteAttribute(k);const e=new THREE.Mesh(q,mat);e.name=name||'';s.add(e);return e};
 for(const x of list){const nm=x.name.replace(/_\d+$/,''),par=x.parent.name;let k=map[x.name]||map[nm];
  if(par.startsWith('wheel_')){k={wheel:'rim',centre:'yellow',nuts:'nut',brake:'hat'}[nm]||(nm.startsWith('rim')?'lip':nm);if(nm=='tire')continue}
  let q=x.geometry.clone();if(q.attributes.position.isInterleavedBufferAttribute||!(q.attributes.position.array instanceof Float32Array)){for(const a of Object.keys(q.attributes)){const A=q.attributes[a],F=new Float32Array(A.count*A.itemSize);for(let i=0;i<A.count;i++)for(let c=0;c<A.itemSize;c++)F[i*A.itemSize+c]=A.getComponent(i,c);q.setAttribute(a,new THREE.BufferAttribute(F,A.itemSize))}}
  q.applyMatrix4(x.matrixWorld);if(par.startsWith('wheel_'))q.applyMatrix4(stM[par.slice(6)]);q=dedupe(q);if(m[k].normalMap||m[k].map)q=boxUV(q);add(q,m[k],null,x.name)}
 separate(s,o);
 // own tyres, drilled rotors, calipers
 for(const w of['fl','fr','rl','rr']){const left=w[1]=='l',front=w[0]=='f',near=(o.near||'l')==w[1],sx=left?-1:1,{B,D,c}=hub[w];
  const W=B.max.x-B.min.x,R=(B.max.y-B.min.y)/2,Tr=(x,y,z)=>new THREE.Matrix4().makeTranslation(x,y,z),RY=a=>new THREE.Matrix4().makeRotationY(a),RX=a=>new THREE.Matrix4().makeRotationX(a);
  const base=x=>{const m=stM[w].clone().multiply(Tr(x,c.y,c.z));return m};
  const L=base(c.x);if(!left)L.multiply(RY(Math.PI));L.multiply(RX(front?o.tyA??.5:2.1));
  const tg=tyre(W,.2805,R,near?900:200,near);tg.computeTangents();add(tg,m.rubber,L,'tyre_'+w);
  const face=left?D.min.x:D.max.x,mid=(D.min.x+D.max.x)/2,Rd=(D.max.y-D.min.y)/2;hiC=near?14:6;
  add(disc(Rd*1.006,Rd*.62,(D.max.x-D.min.x)*.9),m.rotor,base(mid+sx*.004));
  const C=base(mid+sx*(.004+(o.calX??0)));C.multiply(RX(front?-.25:Math.PI+.25));if(!left)C.multiply(new THREE.Matrix4().makeScale(-1,1,1));
  const cg=caliper();const e=add(cg,m.cal,null,'cal');if(!left){cg.scale(-1,1,1)}e.geometry=cg.clone();if(!left){const ix=e.geometry.attributes.position.count;const g2=e.geometry;for(const k of['position','normal','uv']){const A=g2.attributes[k],z=A.itemSize;for(let i=0;i<ix;i+=3)for(let d=0;d<z;d++){const t=A.array[i*z+d];A.array[i*z+d]=A.array[(i+1)*z+d];A.array[(i+1)*z+d]=t}}}
  C.copy(base(mid+sx*(.004+(o.calX??0)))).multiply(RX(front?-.25:Math.PI+.25));e.geometry.applyMatrix4(C);
 }
 // caliper caps + bolts, prancing-horse decals copied from the model's own grille emblem
 {const cals=s.children.filter(e=>e.name=='cal');const ws=['fl','fr','rl','rr'];cals.forEach((e,i)=>{const w=ws[i],left=w[1]=='l',front=w[0]=='f',sx=left?-1:1,{D,c}=hub[w],mid=(D.min.x+D.max.x)/2;const out=.0155+.009;
   for(const[a,r,rad,h,mt]of[[-.32,.186,.017,.004,'cal'],[0,.186,.019,.004,'cal'],[.32,.186,.017,.004,'cal'],[-.46,.198,.0055,.007,'nut'],[.46,.198,.0055,.007,'nut'],[-.16,.206,.004,.005,'nut'],[.16,.206,.004,.005,'nut']]){const q=new THREE.CylinderGeometry(rad*.9,rad,h,mt=='nut'?6:36);q.rotateZ(sx<0?Math.PI/2:-Math.PI/2);const t=(front?0:Math.PI)+a+(front?.25:-.25);q.translate(sx*(out+h/2),r*Math.sin(t),r*Math.cos(t));q.applyMatrix4(stM[w].clone().multiply(new THREE.Matrix4().makeTranslation(mid+sx*.004,c.y,c.z)));add(q,m[mt],null,'capp')}});
  const ch=s.children.find(e=>e.name=='chrome').geometry,P=ch.attributes.position,I=ch.index,n=(I?I.count:P.count)/3,tri=[];const at=k=>I?I.getX(k):k;
  for(let t=0;t<n;t++){const q=[0,1,2].map(k=>new V().fromBufferAttribute(P,at(t*3+k)));const g=q[0].clone().add(q[1]).add(q[2]).divideScalar(3);if(Math.abs(g.x)<.09&&g.y>.16&&g.y<.52&&g.z<-1.95)tri.push(...q)}
  const bb=new THREE.Box3().setFromPoints(tri),ct=bb.getCenter(new V),hh=bb.max.y-bb.min.y;(window.dd).push('horse '+tri.length/3+' '+JSON.stringify(bb));
  const horse=(pos,nor,up,size,flip)=>{const z=nor.clone().normalize(),y=up.clone().addScaledVector(z,-up.dot(z)).normalize(),x=new V().crossVectors(y,z);const k=size/hh,f=[];for(const p of tri){const u=-(p.x-ct.x)*k,v=(p.y-ct.y)*k;const w=pos.clone().addScaledVector(x,u).addScaledVector(y,v).addScaledVector(z,.0006);f.push(w.x,w.y,w.z)}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(f,3));const nn=[];for(let i=0;i<tri.length;i++)nn.push(z.x,z.y,z.z);g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(tri.length*2),2));add(g,m.ink,null,'horse')};
  for(const e of s.children.filter(e=>/^centre/.test(e.name))){const b=new THREE.Box3().setFromObject(e,true),c=b.getCenter(new V);const w=ws.reduce((p,q)=>hub[q].c.distanceTo(c)<hub[p].c.distanceTo(c)?q:p);const left=w[1]=='l';const N=new V(left?-1:1,0,0).transformDirection(stM[w]);const p=e.geometry.attributes.position;let mx=-1e9;for(let i=0;i<p.count;i++)mx=Math.max(mx,new V().fromBufferAttribute(p,i).sub(c).dot(N));horse(c.addScaledVector(N,mx),N,new V(0,1,0),.043)}
  const y=s.children.find(e=>e.name=='yellow_trim').geometry,yp=y.attributes.position,yn=y.attributes.normal;for(const sd of[-1,1]){const c=new V,N=new V,b=new THREE.Box3;let k=0;for(let i=0;i<yp.count;i++)if(yp.getX(i)*sd>.5){const v=new V().fromBufferAttribute(yp,i);b.expandByPoint(v);c.add(v);const q=new V().fromBufferAttribute(yn,i);if(q.x*sd<0)q.negate();N.add(q);k++}b.getCenter(c);N.normalize();let mx=-1e9;for(let i=0;i<yp.count;i++)if(yp.getX(i)*sd>.5)mx=Math.max(mx,new V().fromBufferAttribute(yp,i).sub(c).dot(N));horse(c.addScaledVector(N,mx),N,new V(0,1,0),(b.max.y-b.min.y)*.62)}
  (window.dbg||=[]).push(window.dd.slice(-1)[0])}
 settle(s,.009);const touch=Object.values(hub).map(h=>at(h.c.x,0,h.c.z)).map(p=>[p[0],p[2]]);const group=placeCar(s,.009);group.updateMatrixWorld(true);return{group,touch}}
function settle(s,sink){for(const e of s.children){if(!e.isMesh||!/^tyre_/.test(e.name))continue;const p=e.geometry.attributes.position;const b=new THREE.Box3().setFromBufferAttribute(p),cx=(b.min.x+b.max.x)/2,hw=(b.max.x-b.min.x)/2,y0=b.min.y;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i)-y0;const u=(x-cx)/hw,h=Math.max(0,y);x+=Math.sign(u)*Math.abs(u)**3*.009*Math.exp(-(((h-.035)/.035)**2))*(1);const t=sink+.0008;if(y<t)y=t-.0008*Math.exp((y-t)/.004)*0-.0006*(t-y)/t;p.setXYZ(i,x,y+y0,p.getZ(i))}p.needsUpdate=true}}
function placeCar(s,sink){const g=new THREE.Group();for(const e of [...s.children])g.add(e);const b=new THREE.Box3;for(const e of g.children)if(/^tyre_/.test(e.name))b.expandByObject(e,true);g.position.set(CAR[0],-(b.min.y+0)+.001-sink*0,CAR[2]);g.rotation.y=RY;s.add(g);return g}
