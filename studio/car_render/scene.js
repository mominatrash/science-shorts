import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/examples/jsm/loaders/DRACOLoader.js';
import {MeshBVH} from 'three-mesh-bvh';
import {WebGLPathTracer,PhysicalCamera,ShapedAreaLight} from 'three-gpu-pathtracer';
import {street,settle,placeCar,at,CAR} from './street.js';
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
export async function build(o){
 const s=new THREE.Scene();s.background=lin(0,0,0);
 const T={fd:await tex('floor_d.jpg',1),fr:await tex('floor_r.png'),fn:await tex('floor_n.png'),fl:await tex('flake_n.png',0,1/.5),pe:await tex('peel_n.png',0,1/.6),le:await tex('leather_n.png',0,1/.16),cd:await tex('carbon_d.png',1,1/.128),cn:await tex('carbon_n.png',0,1/.128),ty:await tex('tyre_n.png'),wd:await tex('wall_d.jpg',1),wn:await tex('concrete_wall_008_nor_gl_1k.jpg'),wr:await tex('concrete_wall_008_rough_1k.jpg')};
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
  floor:M({map:T.fd,roughnessMap:T.fr,roughness:o.fr??.68,normalMap:T.fn,normalScale:v2(.35),color:lin(.42,.42,.43)}),
  joint:M({color:lin(.012,.012,.012),roughness:.8}),
  wall:M({map:T.wd,normalMap:T.wn,roughnessMap:T.wr,roughness:1,normalScale:v2(1),color:lin(.60,.61,.63)}),
  ceil:M({color:lin(.03,.03,.032),roughness:.8}),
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
  window.dbg.push(window.dd.slice(-1)[0])}
 if(o.street){settle(s,.009);const hubs=Object.values(hub).map(h=>at(h.c.x,0,h.c.z));placeCar(s,.009);const cam=o.cams?o.cams[0]:o.cam||{eye:[1.5,1.65,30.8],look:[-.05,1.12,25],fov:62,roll:-2},eye=cam.eye,look=cam.look;
  window.dbg.push('setts '+await street(s,{...o,eye,look,tyres:hubs.map(h=>[h[0],h[2]])},{M,lin,tex,m}));s.updateMatrixWorld(true);
  const foc=(o.zoom??1.05)*(.28*1080)/Math.tan(8.6*Math.PI/180),k=o.h&&o.crop?1:1;const c=new PhysicalCamera(cam.fov,1080/1920,.3,6000);c.position.set(...eye);c.lookAt(...look);c.rotateZ((cam.roll||0)*Math.PI/180);c.fStop=1e4;c.focusDistance=9;
  const[x,y,w,h]=o.win||[0,0,1080,1920];c.setViewOffset(1080,1920,x,y,w,h);c.updateMatrixWorld();return{s,c,m}}
 // set: hall
 const pl=(w,h,mat,p,ry,rx,uvm,off=0)=>{const q=new THREE.PlaneGeometry(w,h);if(uvm){const u=q.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*w/uvm+off,u.getY(i)*h/uvm)}q.computeTangents();const e=new THREE.Mesh(q,mat);e.rotation.set(rx||0,ry||0,0,'YXZ');e.position.set(...p);s.add(e);return e};
 const Y=.0035;pl(40,40,m.floor,[0,Y,0],0,-Math.PI/2,7,.31);
 for(const x of[-3.1,2.4,7.9])pl(.006,40,m.joint,[x,Y+.0006,0],0,-Math.PI/2);for(const z of[-4.2,1.6,7.4])pl(40,.006,m.joint,[0,Y+.0006,z],0,-Math.PI/2);
 const WX=o.wx??5.2,WZ=o.wz??8.5,H=5.6;
 pl(40,H,m.wall,[WX,H/2,WZ-20],-Math.PI/2,0,3.75,.13);pl(40,H,m.wall,[WX-20,H/2,WZ],Math.PI,0,3.75,.4);pl(40,40,m.ceil,[0,H,0],0,Math.PI/2);
 const al=(w,h,I,c,p,t)=>{const l=new ShapedAreaLight(new THREE.Color(...c),I,w,h);l.position.set(...p);l.lookAt(...t);s.add(l);return l};
 for(const l of o.lights)al(...l);
 s.updateMatrixWorld(true);
 const c=new PhysicalCamera(o.fov,o.w/o.h,.05,100);c.position.set(...o.p);c.lookAt(...o.t);c.fStop=o.fstop??5.6;c.filmGauge=36;c.apertureBlades=9;c.focusDistance=new V(...o.p).distanceTo(new V(...o.f));if(o.crop){const[x,y,z]=o.crop;c.setViewOffset(o.w/z,o.h/z,x*o.w/z-o.w/2,y*o.h/z-o.h/2,o.w,o.h)}c.updateMatrixWorld();
 return{s,c,m}}
window.init=async o=>{window.O=o;const r=window.R=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.setSize(16,16);
 const{s,c}=await build(o);window.S=s;window.C=c;const p=window.P=new WebGLPathTracer(r);p.synchronizeRenderSize=false;p.renderToCanvas=false;p._pathTracer.setSize(o.w,o.h);
 p.tiles.set(o.tx,o.ty);if(o.strata){const st=p._pathTracer.material.stratifiedTexture,i0=st.init.bind(st);st.init=(c,d,q)=>i0(c,d,o.strata)}p.bounces=o.b??7;p.transmissiveBounces=6;p.filterGlossyFactor=o.fg??.35;p.renderDelay=0;p.minSamples=0;p.fadeDuration=0;p.dynamicLowRes=false;p.rasterizeScene=false;p.textureSize.set(o.ts||2048,o.ts||2048);
 let tri=0;s.traverse(m=>{if(m.isMesh)tri+=(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3});const t=performance.now();if(o.bare){const W=[];s.traverse(x=>{if(x.isMesh&&x.material.name=='water')W.push(x);if(x.isMesh&&x.material.name=='paint')x.material.clearcoat=0});W.forEach(x=>x.parent.remove(x))}if(!o.noPT)p.setScene(s,c);return[tri,performance.now()-t,window.dbg]};
window.tile=()=>{const t=performance.now();P.renderSample();const g=R.getContext();const T=P.target;const b=new Float32Array(4);R.readRenderTargetPixels(T,0,0,1,1,b);return[P.samples,performance.now()-t]};
const post=async(n,a)=>{await fetch('/save?'+n,{method:'POST',body:a})};
window.bare=()=>{S.traverse(x=>{if(x.isMesh&&x.material.name=='water'){x.visible=false}});const seen=new Set;S.traverse(x=>{if(x.isMesh&&x.material.name=='paint'&&!seen.has(x.material)){seen.add(x.material);x.material.clearcoat=0;x.material.needsUpdate=true}});return seen.size};
/** per frame, one raster pass: colour (square root, 8 bit), direction, and where the point lies */
window.fast=async(n,ids)=>{const w=O.w,h=O.h;if(!window.F){const T=new THREE.WebGLRenderTarget(w,h,{count:2,type:THREE.HalfFloatType,samples:4});T.textures[0].type=THREE.UnsignedByteType;const mm=new Map,sh=(a,x)=>{const nm=a.normalMap&&a.name!='paint'&&x.geometry.attributes.tangent,k=a.uuid+(nm?1:0);if(!mm.has(k))mm.set(k,new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,side:2,vertexColors:!!a.vertexColors,defines:{...(nm?{NM:1}:{}),...(a.map?{MP:1}:{})},uniforms:{mp:{value:a.map},mu:{value:a.map?a.map.matrix:new THREE.Matrix3},cl:{value:a.color},t:{value:a.normalMap},k:{value:a.normalScale?a.normalScale.x:0},ca:{value:a.alphaTest?1:0},pt:{value:a.name=='paint'?1:0},u:{value:a.normalMap?a.normalMap.matrix:new THREE.Matrix3}},
 vertexShader:'out vec3 n,wp,vc;out vec2 q,q0,qm;out vec3 T,B;uniform mat3 mu;\n#ifdef NM\nin vec4 tangent;uniform mat3 u;\n#endif\nvoid main(){mat3 m=mat3(modelMatrix);n=m*normal;q0=uv;qm=(mu*vec3(uv,1.)).xy;vc=vec3(1.);\n#ifdef USE_COLOR_ALPHA\nvc=color.rgb;\n#elif defined(USE_COLOR)\nvc=color;\n#endif\nwp=(modelMatrix*vec4(position,1.)).xyz;\n#ifdef NM\nT=m*tangent.xyz;B=cross(n,T)*tangent.w;q=(u*vec3(uv,1.)).xy;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;uniform sampler2D mp;uniform vec3 cl;uniform float ca,k,pt;in vec3 n,wp,vc;in vec2 q,q0,qm;in vec3 T,B;uniform sampler2D t;void main(){vec3 c=cl*vc;\n#ifdef MP\nvec4 z=texture(mp,qm);if(ca>.5&&z.a<.5)discard;c*=z.rgb;\n#endif\nvec3 N=normalize(n);\n#ifdef NM\nvec3 e=texture(t,q).xyz*2.-1.;e.xy*=k;N=normalize(T*e.x+B*e.y+N*e.z);\n#endif\nif(dot(N,cameraPosition-wp)<0.&&pt>.5)N=-N;o0=vec4(sqrt(clamp(c,0.,1.)),pt>.5?1.:.5);o1=vec4(N,distance(wp,cameraPosition));}'}));return mm.get(k)};
  const L=[];S.traverse(x=>{if(x.isLight||x.isMesh&&(x.material.name=='glass'||x.material.name=='water'))x.visible=false;else if(x.isMesh)L.push([x,x.material,sh(x.material,x)])});const X=[];for(const e of L){const[x,,m]=e,g=x.geometry,I=g.index;e[3]=0;if(!I||I.count<240000)continue;const n=Math.ceil(I.count/90000),per=Math.ceil(I.count/3/n)*3,p=g.attributes.position;e[3]=[];for(let k=0;k<I.count;k+=per){const h=new THREE.BufferGeometry();for(const a in g.attributes)h.setAttribute(a,g.attributes[a]);const A=I.array.subarray(k,Math.min(I.count,k+per));h.setIndex(new THREE.BufferAttribute(A,1));const b=new THREE.Box3,v=new THREE.Vector3;for(let j=0;j<A.length;j+=3)b.expandByPoint(v.fromBufferAttribute(p,A[j]));b.expandByScalar(.25);h.boundingSphere=b.getBoundingSphere(new THREE.Sphere);const M=new THREE.Mesh(h,m);M.matrixAutoUpdate=false;M.matrix.copy(x.matrixWorld);M.name='piece';e[3].push(M)}}window.F={T,L,a:new Uint8Array(w*h*4),b:new Uint16Array(w*h*4)}}
 const{T,L,a,b}=F,bg=S.background,vis=[];S.background=null;for(const[x,,m,k]of L){x.material=m;if(k){x.visible=false;for(const q of k)S.add(q)}}R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;R.setClearColor(0,0);
 for(const i of ids){const c=O.cams[i];C.fov=c.fov;C.position.set(...c.eye);C.lookAt(...c.look);C.rotateZ(c.roll*Math.PI/180);C.updateProjectionMatrix();C.updateMatrixWorld();R.setRenderTarget(T);R.clear();R.render(S,C);R.readRenderTargetPixels(T,0,0,w,h,a,undefined,0);{const g=R.getContext();R.state.bindFramebuffer(g.FRAMEBUFFER,R.properties.get(T).__webglFramebuffer);g.readBuffer(g.COLOR_ATTACHMENT1);g.readPixels(0,0,w,h,g.RGBA,g.HALF_FLOAT,b);g.readBuffer(g.COLOR_ATTACHMENT0)}await Promise.all([post(i+'.a8',a),post(i+'.n16',b),post(i+'.json',JSON.stringify({p:C.projectionMatrixInverse.elements,m:C.matrixWorld.elements}))])}
 for(const[x,m,,k]of L){x.material=m;if(k){x.visible=true;for(const q of k)S.remove(q)}}S.background=bg;R.setRenderTarget(null)};
window.cam=(i)=>{const c=O.cams[i];C.fov=c.fov;C.position.set(...c.eye);C.lookAt(...c.look);C.rotateZ(c.roll*Math.PI/180);C.updateProjectionMatrix();C.updateMatrixWorld();P.updateCamera();P.reset();return JSON.stringify({p:C.projectionMatrixInverse.elements,m:C.matrixWorld.elements})};
/** who sees the sun: distance along the sun's direction, from above the street */
window.sunmap=async(n,s,N=4096,H=9,c=[0,0,23])=>{const cam=new THREE.OrthographicCamera(-H,H,H,-H,1,90),D=new THREE.Vector3(...s);cam.position.set(...c).addScaledVector(D,45);cam.lookAt(...c);cam.updateMatrixWorld();const T=new THREE.WebGLRenderTarget(N,N,{type:THREE.FloatType}),hid=[],old=new Map,bg=S.background;S.background=null;
 S.traverse(x=>{if(x.isMesh){if(/^(glass|water|card)$/.test(x.material.name)||x.name=='off'||x.material.opacity<1){hid.push(x);x.visible=false}else{old.set(x,x.material);x.material=new THREE.ShaderMaterial({side:2,uniforms:{am:{value:x.material.alphaTest?x.material.map:null},ca:{value:x.material.alphaTest?1:0}},vertexShader:'varying float d;varying vec2 q;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'varying float d;varying vec2 q;uniform sampler2D am;uniform float ca;void main(){if(ca>.5&&texture2D(am,q).a<.5)discard;gl_FragColor=vec4(d,0.,0.,1.);}'})}}});
 R.setRenderTarget(T);R.setClearColor(0,0);R.clear();R.render(S,cam);const b=new Float32Array(N*N*4);R.readRenderTargetPixels(T,0,0,N,N,b);const o=new Float32Array(N*N);for(let i=0;i<N*N;i++)o[i]=b[i*4]||1e3;await post(n,o);old.forEach((m,x)=>x.material=m);hid.forEach(x=>x.visible=true);S.background=bg;R.setRenderTarget(null);return JSON.stringify({m:cam.matrixWorldInverse.elements,H,N})};
window.dump=async n=>{const T=P.target,w=T.width,h=T.height,b=new Float32Array(w*h*4);R.readRenderTargetPixels(T,0,0,w,h,b);await post(n,b);return[w,h]};
window.aux=async n=>{const w=O.w,h=O.h;const T=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:4});const T2=new THREE.WebGLRenderTarget(w,h,{type:THREE.FloatType});
 const bg=S.background;S.background=null;const hid=[];S.traverse(x=>{if(x.isLight||x.isMesh&&(x.material.name=='glass'||x.material.name=='water')){hid.push(x);x.visible=false}});const old=new Map;const sw=f=>S.traverse(x=>{if(x.isMesh){if(!old.has(x))old.set(x,x.material);x.material=f(old.get(x),x)}});
 R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;const rd=async(nn)=>{R.setRenderTarget(T);R.clear();R.render(S,C);const b=new Uint16Array(w*h*4);R.readRenderTargetPixels(T,0,0,w,h,b);await post(nn,b)};
 sw(a=>new THREE.MeshBasicMaterial({color:a.color,map:a.map,vertexColors:a.vertexColors,alphaTest:a.alphaTest,side:2}));await rd(n+'.alb');
 sw((a,x)=>{const nm=a.normalMap&&a.name!='paint'&&x.geometry.attributes.tangent;return new THREE.ShaderMaterial({side:2,defines:nm?{NM:1}:{},uniforms:{t:{value:a.normalMap},k:{value:a.normalScale?a.normalScale.x:0},am:{value:a.alphaTest?a.map:null},ca:{value:a.alphaTest?1:0},u:{value:a.normalMap?a.normalMap.matrix:new THREE.Matrix3}},
 vertexShader:'varying vec3 n,wp;varying vec2 q,q0;varying vec3 T,B;\n#ifdef NM\nattribute vec4 tangent;uniform mat3 u;\n#endif\nvoid main(){mat3 m=mat3(modelMatrix);n=m*normal;q0=uv;wp=(modelMatrix*vec4(position,1.)).xyz;\n#ifdef NM\nT=m*tangent.xyz;B=cross(n,T)*tangent.w;q=(u*vec3(uv,1.)).xy;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform sampler2D am;uniform float ca;varying vec3 n,wp;varying vec2 q,q0;varying vec3 T,B;uniform sampler2D t;uniform float k;void main(){if(ca>.5&&texture2D(am,q0).a<.5)discard;vec3 N=normalize(n);\n#ifdef NM\nvec3 c=texture2D(t,q).xyz*2.-1.;c.xy*=k;N=normalize(T*c.x+B*c.y+N*c.z);\n#endif\ngl_FragColor=vec4(N,distance(wp,cameraPosition)*(ca>.5?-1.:1.));}'})});await rd(n+'.nrm');sw(a=>a);hid.forEach(x=>x.visible=true);S.background=bg;R.setRenderTarget(null)};
