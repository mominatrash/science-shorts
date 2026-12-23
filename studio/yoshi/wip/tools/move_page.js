import * as THREE from 'three';
import {build} from '@scene/scene.js'; import {CAST} from '@scene/actors'; import * as A from '@scene/acting'; import {paint,frame,scaleOf} from './yl/people/card.js';
const {act}=A;let r,s,c,P=[],G=[],Rst=[],conf;
const lev=(w,t)=>{if(t<=w[0][0])return w[0][1];for(let i=1;i<w.length;i++)if(t<w[i][0])return w[i-1][1]+(w[i][1]-w[i-1][1])*(t-w[i-1][0])/(w[i][0]-w[i-1][0]);return w[w.length-1][1]};
window.prep=async(o)=>{conf=o;({s,c}=await build({...o,nocast:1,bare:1,fine:3}));
 r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(o.W,o.H);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=THREE.NeutralToneMapping;r.toneMappingExposure=o.night?1.5:2;
 const a=o.sun.azimuth*Math.PI/180,e=o.sun.elevation*Math.PI/180,D=new THREE.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));
 const L=new THREE.DirectionalLight(o.night?new THREE.Color(.5,.75,1.3):new THREE.Color(1.36,.98,.56),o.night?.8:2.1);L.position.set(3,1,20).addScaledVector(D,40);L.target.position.set(3,1,20);s.add(L,L.target);
 L.castShadow=true;L.shadow.mapSize.set(4096,4096);Object.assign(L.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:90});L.shadow.bias=-.0006;L.shadow.normalBias=.012;s.environmentIntensity=o.night?.3:.45;
 if(A.glows)for(const g of A.glows(0)){const l=new THREE.PointLight(0xffffff,1,0,2);s.add(l);G.push(l)}
 s.traverse(x=>{if(x.isMesh){x.castShadow=x.material.name!='water';x.receiveShadow=true;if(x.material.userData.rust&&!Rst.includes(x.material)){Rst.push(x.material);x.material.userData.c0=x.material.color.clone()}if(x.name=='off'){x.material=x.material.clone();x.material.colorWrite=false;x.material.depthWrite=false}
  if(x.material.name=='water')x.material=new THREE.MeshPhysicalMaterial({color:0x222222,transparent:true,opacity:.35,roughness:0,metalness:.2})}});
 for(const a of CAST){const b=frame(a),g=new THREE.PlaneGeometry(b.x1-b.x0,b.y1-b.y0);g.translate((b.x0+b.x1)/2,(b.y0+b.y1)/2,0);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({alphaTest:a.w.thing?.01:.5,transparent:!!a.w.thing,depthWrite:!a.w.thing,side:2,toneMapped:false,color:a.glow?0xffffff:o.night?0x9fb2dc:0xf2e9df}));m.castShadow=!a.w.thing;s.add(m);P.push(m)}};
window.shot=(q,t)=>{c.fov=q.fov;c.near=.02;c.position.set(...q.eye);c.lookAt(...q.look);c.rotateZ(q.roll*Math.PI/180);c.updateProjectionMatrix();c.updateMatrixWorld();
 s.traverse(x=>{const w=x.isMesh&&x.userData.show;if(w)x.visible=t>=w[0]&&t<w[1];const g=x.userData.grow;if(g){const o=x.userData.gone,u=(a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a))),k=u(...g)*(o?1-u(...o):1);x.visible=k>.01;x.scale.setScalar(Math.max(k,.01))}});
 for(const m of Rst){const k=lev(m.userData.rust.when,t);m.color.copy(m.userData.c0).lerp(new THREE.Color(.42,.15,.04),k*.9);if('clearcoat'in m)m.clearcoat=(1-k)}
 if(A.glows)A.glows(t).forEach((g,i)=>{const m=Math.max(g[3],g[4],g[5]);G[i].position.set(g[0],g[1],g[2]);G[i].intensity=m*5;if(m>0)G[i].color.setRGB(g[3]/m,g[4]/m,g[5]/m)});
 CAST.forEach((a,i)=>{const n=act(i,t),flip=n.flip??!!a.flip,p=n.at??a.p,k=scaleOf(a),m=P[i];m.visible=p[1]>-20;if(!m.visible)return;const cv=paint({...a,flip},n,768);m.material.map?.dispose();const x=new THREE.CanvasTexture(cv);x.colorSpace=THREE.SRGBColorSpace;m.material.map=x;m.material.needsUpdate=true;
  m.position.set(p[0],p[1]+.004+n.lift*k,p[2]);m.rotation.set(0,n.front?Math.atan2(n.front[0],n.front[1]):Math.atan2(q.eye[0]-p[0],q.eye[2]-p[2]),0);m.scale.set(flip?-k:k,k,k)});
 r.render(s,c);return r.domElement.toDataURL('image/jpeg',.9).slice(23)};
