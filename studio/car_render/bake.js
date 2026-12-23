import * as THREE from 'three';
import {build} from './scene.js';
window.bake=async o=>{const{s}=await build(o);const G={};const bb={};
 s.traverse(x=>{if(!x.isMesh||['floor','joint','wall','ceil','frame'].includes(x.material.name)||x.isLight)return;const k=x.material.name||'none';(G[k]||(G[k]=[])).push(x);const b=new THREE.Box3().setFromObject(x);if(/steering|leather|glass|body|tyre/.test(x.name))bb[x.name]=[b.min.toArray().map(v=>+v.toFixed(2)),b.max.toArray().map(v=>+v.toFixed(2))]});
 const head=[],bufs=[];let off=0;const put=a=>{const o=off;bufs.push(a);off+=a.byteLength;return o};
 for(const k in G){let nv=0,ni=0;for(const x of G[k]){nv+=x.geometry.attributes.position.count;ni+=x.geometry.index?x.geometry.index.count:x.geometry.attributes.position.count}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),I=new Uint32Array(ni);let v=0,i=0;
  for(const x of G[k]){const g=x.geometry,p=g.attributes.position;P.set(p.array.subarray(0,p.count*3),v*3);N.set(g.attributes.normal.array.subarray(0,p.count*3),v*3);if(g.attributes.uv)U.set(g.attributes.uv.array.subarray(0,p.count*2),v*2);const m=g.index?g.index.count:p.count;for(let j=0;j<m;j++)I[i+j]=v+(g.index?g.index.getX(j):j);v+=p.count;i+=m}
  head.push({k,nv,ni,p:put(P),n:put(N),u:put(U),i:put(I)})}
 await fetch('/save?car.bin',{method:'POST',body:new Blob(bufs)});await fetch('/save?car.json',{method:'POST',body:JSON.stringify(head)});return[off,head.map(h=>h.k+':'+h.ni/3).join(' '),JSON.stringify(bb)]};
