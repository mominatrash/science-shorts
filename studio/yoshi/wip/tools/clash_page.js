import * as THREE from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {build} from '@scene/scene.js'; import {CAST} from '@scene/actors'; import * as A from '@scene/acting'; import {paint,frame,scaleOf} from './yl/people/card.js';
let L=[],V=new THREE.Vector3(),sheets=[];
window.prep=async(o)=>{const {s}=await build({...o,nocast:1,bare:1,fine:1});s.updateMatrixWorld(true);
 s.traverse(x=>{if(!x.isMesh||x.name=='off'||x.material.name=='water'||x.userData.grow)return;
  let g=x.geometry.clone().applyMatrix4(x.matrixWorld);for(const k of Object.keys(g.attributes))if(k!='position')g.deleteAttribute(k);
  const b=new MeshBVH(g);L.push({b,g,show:x.userData.show,name:(x.material.name||'')+'#'+(x.material.color?.getHexString?.()??''),ground:!!x.userData.ground})});return L.length};
const ray=new THREE.Ray(),M=(show,t)=>!show||(t>=show[0]&&t<show[1]);
const hit=(p,d,t,far)=>{let best=null;ray.origin.copy(p);ray.direction.copy(d);for(const l of L){if(!M(l.show,t))continue;const h=l.b.raycastFirst(ray,THREE.DoubleSide);if(h&&h.distance<far&&(!best||h.distance<best.distance)){best=h;best.l=l}}return best};
const cardOf=(i,t,eye,N)=>{const a=CAST[i],n=A.act(i,t);if(!n)return null;const flip=n.flip??!!a.flip,p=n.at??a.p;if(p[1]<-20)return null;const k=scaleOf(a),b=frame(a),cv=paint({...a,flip},n,N),d=cv.getContext('2d').getImageData(0,0,N,N).data;
 const f=n.front?new THREE.Vector3(n.front[0],0,n.front[1]).normalize():new THREE.Vector3(eye[0]-p[0],0,eye[2]-p[2]).normalize(),r=new THREE.Vector3(f.z,0,-f.x).multiplyScalar(flip?-1:1);
 return{i,o:new THREE.Vector3(p[0],p[1]+.004+(n.lift??0)*k,p[2]),f,r,k,b,N,d,thing:!!a.w.thing,
  at(c,q){const x=b.x0+(c+.5)/N*(b.x1-b.x0),y=b.y1-(q+.5)/N*(b.y1-b.y0);return new THREE.Vector3().copy(this.o).addScaledVector(r,x*k).setY(this.o.y+y*k)},
  solid(P){V.copy(P).sub(this.o);const x=V.dot(r)/k,y=V.y/k,c=Math.floor((x-b.x0)/(b.x1-b.x0)*N),q=Math.floor((b.y1-y)/(b.y1-b.y0)*N);return c>=0&&q>=0&&c<N&&q<N&&d[(q*N+c)*4+3]>128}}};
let last=null;
window.test=(q,t)=>{const out=[],N=72,eye=new THREE.Vector3(...q.eye),C=[];for(let i=0;i<CAST.length;i++){const c=cardOf(i,t,q.eye,N);if(c)C.push(c)}
 const cam=new THREE.PerspectiveCamera(q.fov,9/16,.02,500);cam.position.copy(eye);cam.lookAt(...q.look);cam.rotateZ(q.roll*Math.PI/180);cam.updateMatrixWorld();cam.updateProjectionMatrix();
 const seen=P=>{V.copy(P).project(cam);return Math.abs(V.x)<1.02&&Math.abs(V.y)<1.02&&V.z<1&&V.z>-1};
 const up=new THREE.Vector3(0,1,0),dn=new THREE.Vector3(0,-1,0);
 for(const c of C){if(c.thing)continue;const nf=c.f.clone().negate(),R=c.r.clone(),Rn=R.clone().negate();const G={};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(c.d[(y*N+x)*4+3]<128)continue;const P=c.at(x,y);if(!seen(P))continue;
   // inside a closed body: the way out is out in front, behind, up and down
   const h=[c.f,nf,R,Rn,up,dn].map(D=>hit(P,D,t,2));
   const ex=h.map((e,j)=>e&&e.face.normal.dot([c.f,nf,R,Rn,up,dn][j])>0);
   let depth=0,nm='';if(ex[0]&&ex[1]&&(ex[2]||ex[3])&&(ex[4]||ex[5])){const e=h.filter((e,j)=>ex[j]).sort((a,b)=>a.distance-b.distance)[0];depth=e.distance;nm=e.l.name}
   else if(ex[4]){depth=h[4].distance;nm='under '+h[4].l.name}
   if(depth>.006){const g=G[nm]??={n:0,deep:0,p:null};g.n++;if(depth>g.deep){g.deep=depth;g.p=P.toArray().map(v=>+v.toFixed(2));}}}
  for(const m in G)out.push(['card',c.i,m,G[m].n,+G[m].deep.toFixed(3),G[m].p])}
 for(let a=0;a<C.length;a++)for(let b=a+1;b<C.length;b++){const A1=C[a],B=C[b];if(A1.thing||B.thing)continue;let n=0,p=null;for(let y=0;y<N;y++)for(let x=0;x<N-1;x++){if(A1.d[(y*N+x)*4+3]<128||A1.d[(y*N+x+1)*4+3]<128)continue;const P=A1.at(x,y),Q=A1.at(x+1,y),u=V.copy(P).sub(B.o).dot(B.f),v=V.copy(Q).sub(B.o).dot(B.f);if(u*v<=0&&B.solid(P)&&seen(P)){n++;p=P.toArray().map(v=>+v.toFixed(2))}}if(n)out.push(['cards',A1.i,B.i,n,0,p])}
 let near=9,nm='';for(const l of L){if(!M(l.show,t))continue;const e=l.b.closestPointToPoint(eye);if(e&&e.distance<near){near=e.distance;nm=l.name}}if(near<.05)out.push(['camera',near.toFixed(3),nm,0,0,q.eye.map(v=>+v.toFixed(2))]);
 for(const c of C){if(c.thing)continue;const s=V.copy(eye).sub(c.o),hor=Math.hypot(s.x,s.z);if(hor<.35&&eye.y<c.o.y+4*c.k)out.push(['camera in person',c.i,+hor.toFixed(2),0,0,null])}
 return out};
