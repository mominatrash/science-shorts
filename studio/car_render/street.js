// The episode's street for the path tracer: real setts, real sky, everything in one light. World = street metres (the tank at the origin, the camera looks along -z).
import * as THREE from 'three';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {drawToon} from '../src/scenes/molasses/toon';
import {at,CAR,CAST,RY,S} from '../src/carCast';
import {makeBarrel,makeCrate,makeLamp} from '../src/scenes/molasses/set';
import {row,tree,leaves} from './house.js';
import {clampLook} from '../src/scenes/molasses/toon';
export {at,CAR,RY};
const V=THREE.Vector3;
// ---------- noise ----------
const P=new Uint8Array(512);{let s=1234567;const r=()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff;const a=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}for(let i=0;i<512;i++)P[i]=a[i&255]}
const G=(h,x,y)=>{const a=(h&15)*.3927;return Math.cos(a)*x+Math.sin(a)*y},F=t=>t*t*t*(t*(t*6-15)+10);
const n2=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y);x-=X;y-=Y;const a=P[X&255]+(Y&255),b=P[(X+1)&255]+(Y&255),u=F(x),v=F(y);const l=(p,q,t)=>p+(q-p)*t;return 1.5*l(l(G(P[a],x,y),G(P[b],x-1,y),u),l(G(P[a+1],x,y-1),G(P[b+1],x-1,y-1),u),v)};
const rnd=sd=>()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// ---------- where the street dips (puddles) and where the tyres press ----------
let PUD,TY,EY,EZ;const WL=-.0105;
const dip=(x,z)=>{let d=0;for(const[a,b,rx,rz,k]of PUD){const q=((x-a)/rx)**2+((z-b)/rz)**2;d+=k*Math.exp(-q*1.1)}return d*(1+.35*n2(x*1.7+9,z*1.7))};
const under=(x,z)=>{let k=0;for(const[a,b]of TY)k=Math.max(k,Math.exp(-((x-a)**2+(z-b)**2)/.035));return k};
const U=(x,z)=>{const k=under(x,z);return(-dip(x,z)+.0035*n2(x*.9,z*.9+4))*(1-k)};
const wet=(x,z)=>ss(.0045,.0125,dip(x,z)+.0035*n2(x*2.3,z*2.3+7));
function mesh(pos,nor,uv,col,idx){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));if(col)g.setAttribute('color',new THREE.BufferAttribute(col,4));g.setIndex(new THREE.BufferAttribute(idx,1));if(nor)g.setAttribute('normal',new THREE.BufferAttribute(nor,3));else g.computeVertexNormals();return g}
// uv = plane x,z -> tangent +x; bitangent sign for v = -z
const tangents=g=>{const n=g.attributes.normal,t=new Float32Array(n.count*4);for(let i=0;i<n.count;i++){let x=n.getX(i),y=n.getY(i),z=n.getZ(i);let a=1-x*x,b=-x*y,c=-x*z;const l=Math.hypot(a,b,c)||1;t.set([a/l,b/l,c/l,1],i*4)}g.setAttribute('tangent',new THREE.BufferAttribute(t,4));return g};
const TINT=[[1,.98,.95],[.86,.88,.92],[1.02,.93,.80],[.95,.85,.78],[.74,.76,.80],[.90,.92,.90],[1.12,1.09,1.02],[1.0,.88,.68]];
/** the setts: each one its own rounded, chipped, slightly tilted block; the nearer, the finer (about four picture pixels per facet) */
function setts(eye,inView,fine){
 const rows=[],L=.196,D=.122,r0=rnd(5);const list=[];
 for(let j=0,z=-4;z<35;j++){const d=D*(.93+.14*r0());z+=d/2;const w0=.02*(r0()-.5);for(let x=-9+(j%2)*.1+r0()*.05;x<4.0;){const w=L*(.78+.46*r0());list.push([x+w/2,z+w0*x*.0,w,d,Math.floor(r0()*1e9)]);x+=w}z+=d/2}
 const out={dry:[],wet:[]};let nv={dry:0,wet:0},ni={dry:0,wet:0};
 for(const[x,z,w,d,sd]of list){const dist=Math.min(...EY.map(e=>Math.hypot(x-e[0],z-e[2],e[1]))),v=inView(x,z,.35);if(z>EZ+1.2)continue;if(!v&&Math.hypot(x-CAR[0],z-CAR[2])>7.5)continue;
  const st=v?Math.max(.0022,dist*.0011)*fine:.05;const nx=Math.max(4,Math.min(90,Math.round(w/st))),nz=Math.max(4,Math.min(60,Math.round(d/st)));const k=wet(x,z)>.35?'wet':'dry';out[k].push([x,z,w,d,sd,nx,nz]);nv[k]+=(nx+3)*(nz+3);ni[k]+=(nx+2)*(nz+2)*6}
 const G={};for(const k in out){const pos=new Float32Array(nv[k]*3),uv=new Float32Array(nv[k]*2),col=new Float32Array(nv[k]*4),idx=new Uint32Array(ni[k]);let o=0,q=0;
  for(const[x,z,w,d,sd,nx,nz]of out[k]){const r=rnd(sd),gap=.0045+.0035*r(),hx=w/2-gap,hz=d/2-gap,rot=(r()-.5)*.05,cr=Math.cos(rot),sr=Math.sin(rot),un=1-under(x,z),tx=(r()-.5)*.028*un,tz=(r()-.5)*.03*un,lift=(r()-.5)*.0055*un,crown=.0025+.003*r(),rad=.013+.013*r(),dep=.013+.010*r(),ou=r()*40,ov=r()*40,flip=r()<.5?1:-1,tn=TINT[Math.floor(r()*TINT.length)],br=.72+.42*r(),sx=r()*100,sz=r()*100,W=nx+3,H=nz+3;
   const map=(i,n,h)=>{if(i<0)return -h;if(i>n)return h;const t=i/n*2-1,a=Math.abs(t),e=Math.min(.55,rad/h),c=.72;const m=a<c?a/c*(1-e):1-e*Math.cos((a-c)/(1-c)*Math.PI/2);return Math.sign(t)*m*h};
   for(let jj=0;jj<H;jj++)for(let ii=0;ii<W;ii++){const i=ii-1,j=jj-1,skirt=i<0||j<0||i>nx||j>nz;let px=map(i,nx,hx),pz=map(j,nz,hz);
    let ax=Math.max(0,rad-(hx-Math.abs(px))),az=Math.max(0,rad-(hz-Math.abs(pz))),e=Math.hypot(ax,az)/rad;if(e>1){const f=1-1/e;px-=Math.sign(px)*ax*f;pz-=Math.sign(pz)*az*f;e=1}
    // worn outline, broken corners
    const nA=n2(px*22+sx,pz*22+sz),nB=n2(px*60+sx,pz*60+sz),nC=n2(px*150+sz,pz*150+sx);const ed=ss(.15,1,e);
    px*=1+.045*nA*ed;pz*=1+.06*n2(px*22+sz,pz*22+sx+9)*ed;
    let y=-dep*(1-Math.sqrt(Math.max(0,1-e*e)))+crown*(1-(px/hx)**2*.6-(pz/hz)**2*.6);y+=.0028*nA*un+.0013*nB+.00045*nC;const chip=Math.max(0,n2(px*30+sz,pz*30+sx)-.38);y-=chip*.022*ss(.05,.7,e);
    y+=px*tx+pz*tz+lift;if(skirt)y-=.05;
    const X=x+px*cr-pz*sr,Z=z+px*sr+pz*cr;y+=U(x*.6+X*.4,z*.6+Z*.4);
    pos[o*3]=X;pos[o*3+1]=y;pos[o*3+2]=Z;uv[o*2]=(px*flip+ou);uv[o*2+1]=(-pz+ov);
    const m=wet(X,Z),dirt=Math.min(1,ss(.35,1,e)*.75+(skirt?1:0)+chip*.5)*(.7+.5*nA),b=br*(1-.12*Math.max(0,nA)),dk=1-.52*m;
    for(let c=0;c<3;c++)col[o*4+c]=Math.max(.02,(tn[c]*b*(1-dirt)+[.30,.25,.19][c]*dirt)*dk);col[o*4+3]=1;o++}
   const b=o-W*H;for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){const a=b+j*W+i;idx[q++]=a;idx[q++]=a+W;idx[q++]=a+1;idx[q++]=a+1;idx[q++]=a+W;idx[q++]=a+W+1}}
  G[k]=tangents(mesh(pos,null,uv,col,idx.subarray(0,q)))}
 return[G,list.length]}
/** the sand between them */
function bed(eye,dir,fine){const nr=Math.round(620/fine),nc=Math.round(420/fine),pos=[],uv=[],col=[],idx=[],r1=30,r0=.5;for(let j=0;j<=nr;j++){const d=r0*Math.pow(r1/r0,j/nr);for(let i=0;i<=nc;i++){const a=(i/nc-.5)*.86,X=eye.x+dir.x*d+(-dir.z)*Math.tan(a)*d,Z=eye.z+dir.z*d+dir.x*Math.tan(a)*d;
  const y=U(X,Z)-.0128+.0038*n2(X*11,Z*11)+.0016*n2(X*45,Z*45)+.0009*n2(X*160,Z*160);pos.push(X,y,Z);uv.push(X/.9,-Z/.9);const m=wet(X,Z),moss=ss(.18,.6,n2(X*1.3+50,Z*1.3)+.35*n2(X*9,Z*9)),k=1-.5*m;col.push((.80-.42*moss)*k,(.76-.20*moss)*k,(.70-.52*moss)*k,1)}}
 const W=nc+1;for(let j=0;j<nr;j++)for(let i=0;i<nc;i++){const a=j*W+i;idx.push(a,a+1,a+W,a+1,a+W+1,a+W)}
 const g=mesh(new Float32Array(pos),null,new Float32Array(uv),new Float32Array(col),new Uint32Array(idx));if(g.attributes.normal.getY(5)<0){const I=g.index.array;for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}g.computeVertexNormals()}return tangents(g)}
/** loose grit lying in the joints */
function grit(eye,inView){const r=rnd(77),ico=new THREE.IcosahedronGeometry(1,1),ip=ico.attributes.position,pos=[],col=[];const n=5200;for(let k=0;k<n;k++){const d=1.9+7*Math.pow(r(),1.4),x=eye.x+(r()-.5)*.62*d-.02*d,z=eye.z-d,s=.0011+.0032*r()**3;const y=U(x,z)-.0100+.002*r();const a=r()*9,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(a,a*2,a*3)),g=.25+.5*r(),w=1-.45*wet(x,z);const sc=new V(s*(.7+.7*r()),s*(.5+.4*r()),s*(.7+.7*r()));
  for(let i=0;i<ip.count;i++){const v=new V().fromBufferAttribute(ip,i).multiply(sc).applyQuaternion(q);pos.push(x+v.x,y+v.y,z+v.z);col.push(g*w,g*.93*w,g*.84*w,1)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,4));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.computeVertexNormals();return g}
// ---------- the harbour ----------
/** the light that catches the edge of a card: a cream line just inside the outline, on the sun's side, sharp */
export const rimLight=(cv,side)=>{const W=cv.width,mk=()=>{const c=document.createElement('canvas');c.width=c.height=W;return c},k=W/2048,a=mk(),x=a.getContext('2d'),d0=5*k,d1=10*k;x.drawImage(cv,-side*d0,d0*.8);x.globalCompositeOperation='destination-out';x.drawImage(cv,-side*d1,d1*.8);x.globalCompositeOperation='source-in';x.fillStyle='#ffe9c4';x.fillRect(0,0,W,W);const b=mk(),y=b.getContext('2d');y.drawImage(cv,0,0);y.globalCompositeOperation='source-atop';y.globalAlpha=.92;y.drawImage(a,0,0);return b};
/** a card is flat, its light is not: a relief blown up from the drawing's own outline, so sun, sky and the ground's bounce each reach their side of a face */
const relief=cv=>{const N=512,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(cv,0,0,N,N);const d=x.getImageData(0,0,N,N),a=new Float32Array(N*N);for(let i=0;i<N*N;i++)a[i]=d.data[i*4+3]/255;
 const box=(s,r)=>{const o=new Float32Array(N*N),t=new Float32Array(N*N),k=1/(2*r+1);for(let y=0;y<N;y++){let q=0;for(let i=-r;i<=r;i++)q+=s[y*N+Math.min(N-1,Math.max(0,i))];for(let i=0;i<N;i++){t[y*N+i]=q*k;q+=s[y*N+Math.min(N-1,i+r+1)]-s[y*N+Math.max(0,i-r)]}}for(let i=0;i<N;i++){let q=0;for(let y=-r;y<=r;y++)q+=t[Math.min(N-1,Math.max(0,y))*N+i];for(let y=0;y<N;y++){o[y*N+i]=q*k;q+=t[Math.min(N-1,y+r+1)*N+i]-t[Math.max(0,y-r)*N+i]}}return o};
 const h=new Float32Array(N*N);for(const[r,w]of[[7,5],[16,14],[27,22]]){let b=a;for(let k=0;k<3;k++)b=box(b,r);for(let i=0;i<N*N;i++)h[i]+=b[i]*w}
 for(let y=0;y<N;y++)for(let i=0;i<N;i++){const p=(X,Y)=>h[Math.min(N-1,Math.max(0,Y))*N+Math.min(N-1,Math.max(0,X))];let nx=-(p(i+1,y)-p(i-1,y))/2*1.5,ny=(p(i,y+1)-p(i,y-1))/2*1.5,l=Math.hypot(nx,ny,1),q=(y*N+i)*4;d.data[q]=(nx/l*.5+.5)*255;d.data[q+1]=(ny/l*.5+.5)*255;d.data[q+2]=(1/l*.5+.5)*255;d.data[q+3]=255}
 x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t};
const canvasTex=cv=>{const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t};
const QX=4.7,QZ=-64,SEA=-1.7; // the quay's edge, its far end, the water
const prep=g=>{if(!g.index)g.setIndex([...Array(g.attributes.position.count).keys()]);if(!g.attributes.tangent)g.computeTangents();return g};
const rope=(a,b,sag,r,n=14)=>{const p=[];for(let i=0;i<=n;i++){const t=i/n;p.push(new V().lerpVectors(a,b,t).add(new V(0,-sag*4*t*(1-t),0)))}return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),n,r,5)};
const spar=(a,b,r0,r1)=>{const d=new V().subVectors(b,a),g=new THREE.CylinderGeometry(r1,r0,d.length(),10);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),d.clone().normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);return g};
/** a three-masted ship, bow towards -z; L its length on the water */
function ship(add,m,x,z,L,ry,sails){
 const G=new THREE.Matrix4().makeRotationY(ry).setPosition(x,SEA,z),put=(g,mt)=>{g.applyMatrix4(G);return add(g,mt)};const B=L*.115,Hd=L*.095;
 // hull: stations from stern to bow, each a rounded section with sheer
 const ns=40,nr=16,pos=[],uv=[],idx=[],P=(u,v)=>{const e=2*u-1,w=B*Math.pow(Math.max(0,1-Math.pow(Math.abs(Math.max(e,-.93)*(e<0?.97:1)),e<0?5:2.6)),.62),sh=Hd*(1+.32*e*e+(e>0?.12*e:.10)),y=-1.2+(sh+1.2)*v,b=w*(.28+.72*Math.pow(v,.42))*(1-.07*Math.max(0,v-.75)*4);return[b,y,-(e*L/2+(e>.6?(e-.6)*v*L*.10:0))]};
 for(const sd of[-1,1]){const b0=pos.length/3;for(let i=0;i<=ns;i++)for(let j=0;j<=nr;j++){const[p,y,q]=P(i/ns,j/nr);pos.push(sd*p,y,q);uv.push(i/ns*L/2.4,j/nr*(Hd+1.2)/2.4)}for(let i=0;i<ns;i++)for(let j=0;j<nr;j++){const a=b0+i*(nr+1)+j,c=a+nr+1;sd>0?idx.push(a,c,a+1,a+1,c,c+1):idx.push(a,a+1,c,a+1,c+1,c)}}
 const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));hg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));hg.setIndex(idx);hg.computeVertexNormals();put(prep(hg),m.hull);
 for(const[v0,v1,mt,o]of[[.80,.90,m.cream,.03],[.955,1.0,m.gold,.07],[.70,.725,m.gold,.05]]){const p=[],ix=[];for(const sd of[-1,1]){const b0=p.length/3;for(let i=0;i<=ns;i++)for(const v of[v0,v1]){const[a,y,q]=P(i/ns,v);p.push(sd*(a+o),y,q)}for(let i=0;i<ns;i++){const a=b0+i*2;ix.push(a,a+2,a+1,a+1,a+2,a+3)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();put(g,mt)}
 {const p=[],ix=[];for(let i=0;i<=ns;i++){const[a,y,q]=P(i/ns,.93);p.push(-a,y,q,a,y,q);if(i<ns){const k=2*i;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();put(g,m.deck)}
 for(let k=0;k<9;k++)for(const sd of[-1,1]){const[a,y,q]=P(.2+k*.07,.85),g=new THREE.BoxGeometry(.12,Hd*.10,.75);g.translate(sd*(a+.02),y,q);put(g,m.dark)}
 const dk=Hd*1.0,M3=[[-.27,.80],[.02,1],[.27,.92]];const T=[];
 for(const[f,k]of M3){const z0=-f*L,H=L*.66*k,a=new V(0,dk-1,z0),b=new V(0,dk+H,z0+H*.03);T.push([a,b,H,k,z0]);put(spar(a,new V(0,dk+H*.5,z0+H*.015),.30*k,.24*k),m.mast);put(spar(new V(0,dk+H*.44,z0+H*.013-.2),b,.19*k,.07),m.mast);{const g=new THREE.CylinderGeometry(.9*k,.7*k,.16,16);g.translate(0,dk+H*.45,z0);put(g,m.mast)}
  [[.20,.30,.27],[.47,.255,.245],[.72,.20,.20]].forEach(([y,w,h],q)=>{const yy=dk+H*(y+h),W=L*w*.62*k,zz=z0-.35;const yr=new THREE.CylinderGeometry(.11*k,.11*k,W*2.1,8);yr.rotateZ(Math.PI/2);yr.translate(0,yy,zz);put(yr,m.mast);
   const st=sails[(q+Math.round(f*10)+9)%sails.length];
   if(st){const nx=26,ny=20,p=[],u=[],ix=[],wb=W*1.12,hh=H*h*.93;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const s=i/nx*2-1,t=j/ny,w2=W+(wb-W)*t,bel=(1-s*s)*Math.sin(Math.PI*Math.min(1,t*.93+.05))*hh*.20;p.push(s*w2,yy-.1-hh*t+(1-s*s)*hh*.06*t*t*(1),zz-.12-bel-.05*Math.sin(s*9+t*4)*t);u.push((s*w2)/3,-hh*t/3)}for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;ix.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();put(g,m.sail)}
   else{const p=[];for(let i=0;i<=40;i++){const s=i/40*2-1;p.push(new V(s*W*.95,yy-.24-.07*Math.abs(Math.sin(s*13)),zz-.1))}const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),90,.21*k,9);put(g,m.furl)}});
  // shrouds with ratlines
  for(const sd of[-1,1]){const top=new V(0,dk+H*.45,z0),ft=[];for(let r=0;r<6;r++){const c=new V(sd*B*.98,dk+.1,z0+.4+r*.55);ft.push(c);put(rope(c,top,0,.022,1),m.rope)}for(let r=1;r<22;r++){const t=r/23,a=new V().lerpVectors(ft[0],top,t),b=new V().lerpVectors(ft[5],top,t);put(rope(a,b,.02,.012,1),m.rope)}put(rope(new V(sd*B*.8,dk,z0+4.6),b,0,.02,1),m.rope)}}
 const bow=new V(0,dk+Hd*.35,-L*.53),tip=new V(0,dk+Hd*1.5,-L*.74);put(spar(bow,tip,.24,.09),m.mast);for(let i=0;i<3;i++)for(const q of[1,.72,.47]){const t=T[i][1].clone().lerp(T[i][0],1-q),e=i==2?tip.clone().lerp(bow,1-q):T[i+1][0].clone().lerp(T[i+1][1],q*.35+.1);put(rope(t,e,.05,.02,3),m.rope)}
 {const g=new THREE.PlaneGeometry(2.2,1.3,10,3),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.13*Math.sin(p.getX(i)*3.2)*(1+p.getX(i)/2));g.rotateY(Math.PI/2);g.translate(.0,dk+L*.61,-.02*L+1.6);put(g,m.flag)}
}
async function harbour(s,add,M,lin,tex,eye,o){
 const v2=a=>new THREE.Vector2(a,a),bd=await tex('brick_d.png',1),bn=await tex('brick_n.png'),cd=await tex('clap_d.png',1),cn=await tex('clap_n.png'),wn=await tex('water_n.png',0,1),sl=await tex('sail_d.png',1),pd=await tex('weathered_brown_planks_diff_1k.jpg',1),pn=await tex('weathered_brown_planks_nor_gl_1k.jpg'),gd=await tex('granite_d.png',1),gn=await tex('granite_n.png');
 // the row of houses, down to the end of the quay
 const A1=['#f6efe2','#2f6f8f'],A2=['#f6efe2','#c4503c'],A3=['#f6efe2','#3f8a78'],SP=[
  {w:7.6,floors:3,wall:'#f0cf83',kind:'clap',trim:'#fbf6ec',shut:'#2f7277',door:'#c4503c',roof:'eaves',aw:A2,sign:'مخبز الحارة',icon:'bread',sc:['#7c2b20','#ffe7b0']},
  {w:7.4,floors:3,wall:'#86cfc8',kind:'clap',trim:'#fdfaf3',shut:'#2b4a78',door:'#d9634c',roof:'gable',aw:A1,sign:'خيّاط',icon:'scissors',sc:['#1f3a63','#ffe7b0']},
  {w:8.6,floors:4,wall:'#b9583f',kind:'brick',trim:'#f8efdf',shut:'#2d5a4d',door:'#23473d',roof:'eaves',aw:A3,sign:'سمك طازج',icon:'fish',sc:['#23473d','#ffe7b0']},
  {w:7.2,floors:3,wall:'#f6e6c9',kind:'clap',trim:'#fffdf8',shut:'#4a86a8',door:'#2b5f86',roof:'gable',aw:A2,sign:'حبال وأشرعة',icon:'anchor',sc:['#2b4a78','#fbf1da']},
  {w:8.8,floors:3,wall:'#ec8f73',kind:'clap',trim:'#fdf7ec',shut:'#2b4a78',door:'#2b4a78',roof:'eaves',aw:A1,sign:'بريد',icon:'letter',sc:['#fbf1da','#8f3324']},
  {w:7.2,floors:4,wall:'#9fcbe2',kind:'clap',trim:'#fdfaf3',shut:'#fdfaf3',door:'#c4503c',roof:'gable',aw:A2,sign:'ساعات',icon:'clock',sc:['#2b2a3a','#f0cf83']},
  {w:8.6,floors:3,wall:'#a84f3b',kind:'brick',trim:'#f8efdf',shut:'#2b4a78',door:'#2b4a78',roof:'eaves',aw:A3,sign:'حلّاق',sc:['#fbf1da','#23473d']},
  {w:7.4,floors:3,wall:'#f0cf83',kind:'clap',trim:'#fdfaf3',shut:'#2d5a4d',door:'#c4503c',roof:'gable',aw:A1,sign:'أحذية',sc:['#23473d','#ffe7b0']},
  {w:8.8,floors:4,wall:'#86cfc8',kind:'clap',trim:'#fdfaf3',shut:'#c86a4f',door:'#8f3324',roof:'eaves',aw:A2,sign:'فندق',sc:['#8f3324','#ffe7b0']}];
 let z=24.5;const H=SP.map(h=>{z-=h.w/2;const o={...h,z};z-=h.w/2;return o});
 const rowG=row(H,-6.3,await(await fetch('letters.json')).json()),sdt=await tex('slate_d.png',1),snt=await tex('slate_n.png'),b1=bd.clone(),b2=bn.clone(),c1=cd.clone(),c2=cn.clone(),g1=gd.clone(),g2=gn.clone();for(const t of[b1,b2])t.repeat.set(1/2.78,1/2.78);for(const t of[c1,c2])t.repeat.set(1/2.38,1/2.38);for(const t of[b1,b2,c1,c2])t.updateMatrix();const cache=new Map,lc=c=>new THREE.Color(c);
 rowG.g.traverse(e=>{if(!e.isMesh)return;const a=e.material,[k,c]=a.name.split(' ');let m=cache.get(a);
  if(!m){m=k=='brick'?M({map:b1,normalMap:b2,normalScale:v2(1),roughness:.88,color:lc(c).multiplyScalar(1.3)}):k=='clap'?M({map:c1,normalMap:c2,normalScale:v2(.8),roughness:.5,color:lc(c).multiplyScalar(.96)}):k=='stone'?M({map:g1,normalMap:g2,normalScale:v2(1),roughness:.8,color:lc(c).multiplyScalar(1.6)}):k=='slate'?M({map:sdt,normalMap:snt,normalScale:v2(1),roughness:.5,color:lin(.30,.37,.50)}):k=='pane'?M({color:lin(.025,.035,.045),roughness:.02,ior:1.9}):k=='shopglass'?M({color:lin(.9,.95,.95),transmission:1,roughness:0,ior:1.5,thickness:0}):k=='gold'?M({color:lin(.98,.69,.27),metalness:.45,roughness:.32,emissive:lin(1,.66,.25),emissiveIntensity:.05}):k=='lampglass2'?M({color:lin(.9,.8,.6),roughness:.3,emissive:lin(1,.78,.45),emissiveIntensity:2.2}):k=='lampglass'?M({color:lin(.9,.75,.45),roughness:.3,emissive:lin(1,.72,.35),emissiveIntensity:1.2}):k.startsWith('goods')?M({map:a.map,roughness:.7,emissive:lin(1,1,1),emissiveMap:a.map,emissiveIntensity:.22}):k=='cloth'||k=='sign'?M({map:a.map,roughness:k=='sign'?.45:.85,color:lin(.95,.95,.95)}):M({color:a.color.clone().multiplyScalar(.94),roughness:a.roughness});m.name=k=='shopglass'?'glass':k;cache.set(a,m)}
  e.material=m;if(['brick','clap','stone'].includes(k))flatUV(e.geometry);prep(e.geometry)});s.add(rowG.g);
 // window boxes and trees: leaves, not balls
 {const L=[],P=[];for(const b of rowG.boxes){if(b.at<-34)continue;const p=[-6.3+b.z,b.y,b.at-b.x];for(let k=-2;k<=2;k++){L.push({p:[p[0],p[1],p[2]+k*.2],r:[.13,.10,.13],n:70,s:.075});P.push({p:[p[0]+.05,p[1]+.05,p[2]+k*.2],r:[.13,.09,.12],n:16,s:.055})}}
  const leafM=M({vertexColors:true,roughness:.55}),bark=M({map:pd,color:lin(.55,.42,.32),roughness:.9}),tr2=[];for(const[x,z2,h,sd]of[[-3.75,-6,5.4,8],[-3.7,-30,5.6,12],[-3.7,-52,5.6,21]]){const[w,l]=tree(sd,h);for(const g of merge(w)){g.translate(x,.0,z2);add(prep(g),bark)}for(const q of l){q.p=[q.p[0]+x,q.p[1],q.p[2]+z2];if(z2<-15){q.n=Math.round(q.n*.45);q.s*=1.5}tr2.push(q)}}
  add(leaves(L,5,['#4f9a3c','#3d8232','#6bb04a']),leafM);add(leaves(P,6,['#ff6f86','#ffd3dc','#ff9c5a','#ffffff']),leafM);add(leaves(tr2,7,['#6fa03c','#5a8c34','#8bb04c','#4c7c34']),leafM)}
 // pavement: worn granite flags with a kerb
 const flag=M({map:gd,normalMap:gn,normalScale:v2(1),roughness:.75,vertexColors:true}),r=rnd(91),boxes=[],box=(w,h,d,x,y,z2,t,ry=0)=>{const q=new THREE.BoxGeometry(w,h,d,1,1,1),n=q.attributes.position.count,c=new Float32Array(n*4);for(let i=0;i<n;i++)c.set([t,t*.97,t*.93,1],i*4);q.setAttribute('color',new THREE.BufferAttribute(c,4));const p=q.attributes.position,N=q.attributes.normal,u=q.attributes.uv,o=r()*9;for(let i=0;i<n;i++){const ax=Math.abs(N.getX(i))>.5,ay=Math.abs(N.getY(i))>.5;u.setXY(i,(ax?p.getZ(i):p.getX(i))+o,(ay?p.getZ(i):p.getY(i))+o)}q.rotateX((r()-.5)*.006);q.rotateY(ry);q.translate(x,y,z2);boxes.push(q)};
 for(let q=27;q>QZ;){const d=.55+.5*r();const w=.62+.2*r();box(w-.008,.2,d-.01,-6.3+w/2,.1+r()*.004,q-d/2,.8+.4*r());box(1.27-w-.006,.2,d-.01,-6.3+w+(1.27-w)/2,.1+r()*.004,q-d/2,.8+.4*r());q-=d}
 for(let q=27;q>QZ;){const d=.9+.4*r();box(.24,.22,d-.012,-4.9,.1,q-d/2,.72+.25*r());q-=d}
 for(let q=20;q>QZ;){const d=1.1+.5*r();box(.62,.42,d-.012,QX-.31,-.17+r()*.005,q-d/2,.8+.3*r());for(let k=0;k<3;k++)box(.3,.46,d-.02,QX-.2,-.62-k*.48,q-d/2,.5+.2*r());q-=d}
 for(let x=QX;x>-7;){const d=1.1+.5*r();box(d-.012,.42,.62,x-d/2,-.17,QZ+.31,.9);x-=d}
 for(const b of merge(boxes))add(prep(b),flag);
 // mooring posts, ropes, a ladder rail
 const iron=M({color:lin(.018,.018,.02),roughness:.38,clearcoat:.5,clearcoatRoughness:.3}),hemp=M({color:lin(.34,.25,.14),roughness:.9});
 for(let q=14;q>QZ+3;q-=6.5){const pr=[[0,0],[.26,0],[.26,.05],[.17,.09],[.145,.42],[.21,.50],[.235,.57],[.20,.64],[.10,.685],[0,.69]].map(a=>new THREE.Vector2(...a)),b=new THREE.LatheGeometry(pr,28);b.translate(QX-.5,.04,q);add(b,iron);for(let k=0;k<4;k++){const t=new THREE.TorusGeometry(.175,.026,8,28);t.rotateX(Math.PI/2+.05*k);t.translate(QX-.5,.17+k*.05,q);add(t,hemp)}add(rope(new V(QX-.4,.25,q),new V(QX+2.2,1.2,q-3.2),.35,.03),hemp)}
 // water
 {const g=new THREE.PlaneGeometry(6000,6000);g.rotateX(-Math.PI/2);g.translate(0,SEA,-1500);const u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/9,-p.getZ(i)/9);prep(g);const w=M({color:lin(.010,.17,.20),roughness:.09,ior:1.33,normalMap:wn,normalScale:v2(.55)});w.name='sea';add(g,w)}
 // ships
 const mt={hull:M({map:pd,normalMap:pn,roughness:.45,color:lin(.10,.11,.13),clearcoat:.4,clearcoatRoughness:.25}),cream:M({color:lin(.78,.70,.52),roughness:.5}),gold:M({color:lin(.72,.42,.08),roughness:.35}),deck:M({map:pd,roughness:.7,color:lin(1.5,1.3,1.1)}),dark:M({color:lin(.02,.018,.016),roughness:.5}),mast:M({color:lin(.42,.22,.085),roughness:.42,clearcoat:.4,clearcoatRoughness:.2}),sail:M({map:sl,roughness:.9,color:lin(1,.98,.94)}),furl:M({color:lin(.70,.65,.53),roughness:.9}),rope:M({color:lin(.09,.07,.05),roughness:.9}),flag:M({color:lin(.62,.05,.03),roughness:.7})};
 ship(add,mt,...(o.ship||[13,-100,42,.75]),[1,0,1,1]);ship(add,mt,46,-190,38,1.15,[1]);ship(add,mt,-14,-330,36,-1.3,[1]);
 // small boats: a hull, a mast, two sails
 const SB=[[13.5,-74,7,.5,'#c9513d'],[4,-120,8,-.7,'#f0e4cc'],[27,-118,7.5,.9,'#2f6fbf']];for(const[x,z2,L,ry,c]of SB){const G=new THREE.Matrix4().makeRotationY(ry).setPosition(x,SEA,z2),hp=new THREE.SphereGeometry(1,28,14,0,Math.PI*2,Math.PI/2,Math.PI/2);hp.scale(L*.15,L*.11,L*.5);hp.translate(0,L*.09,0);hp.applyMatrix4(G);add(hp,M({color:new THREE.Color(c),roughness:.4,clearcoat:.5}));const b=spar(new V(0,0,-.5),new V(0,L*1.35,-.3),.07,.04);b.applyMatrix4(G);add(b,mt.mast);
  for(const[a,b2,c2]of[[[0,L*1.3,-.2],[0,L*.2,-.2],[.5,L*.2,L*.46]],[[0,L*1.15,-.55],[0,L*.16,-L*.55],[.35,L*.2,-.7]]]){const n=12,p=[],u=[],ix=[];for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const s=i/n,t=j/n*(s),q=[0,1,2].map(k=>a[k]*(1-s)+b2[k]*(s-t)+c2[k]*t);q[0]+=L*.10*Math.sin(Math.PI*s)*Math.sin(Math.PI*(s?t/s:0));p.push(...q);u.push(q[2]/3,q[1]/3)}for(let i=0;i<n;i++)for(let j=0;j<n;j++){const k=i*(n+1)+j;ix.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();g.applyMatrix4(G);add(g,mt.sail)}}
 // the far shore: hills, a town at the water, a lighthouse on its rock
 {const hill=(z0,h0,seed,col,x0=-900,x1=1500)=>{const n=300,m2=14,p=[],ix=[],cl=[];for(let i=0;i<=n;i++)for(let j=0;j<=m2;j++){const x=x0+(x1-x0)*i/n,t=j/m2,e=Math.max(0,h0*(.42+.42*n2(x*.0042+seed,1)+.18*n2(x*.013+seed,3)+.05*n2(x*.05,seed)));p.push(x,SEA-.5+e*Math.sin(t*Math.PI/2)*(1+.06*n2(x*.03,t*6+seed)),z0-t*260);const k=.8+.3*n2(x*.04+seed,t*9)+.2*n2(x*.15,t*30);cl.push(col[0]*k,col[1]*k,col[2]*k,1)}for(let i=0;i<n;i++)for(let j=0;j<m2;j++){const a=i*(m2+1)+j,b=a+m2+1;ix.push(a,b,a+1,a+1,b,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,4));g.setIndex(ix);g.computeVertexNormals();add(g,M({vertexColors:true,roughness:1}))};
  hill(-900,64,3,[.13,.30,.055]);hill(-1500,150,8,[.12,.27,.08],-1500,2400);hill(-2300,260,14,[.12,.22,.14],-2600,3600);
  const q=rnd(31),cols=['#e8d9bd','#d98b5f','#f3e7d2','#c9653f','#d9b45a','#b9c6cf','#efd0b0'].map(c=>M({color:new THREE.Color(c).multiplyScalar(.85),roughness:.8})),roof=M({color:lin(.30,.09,.05),roughness:.8}),L={};for(let i=0;i<150;i++){const x=-210+q()*560,z2=-880-q()*26,w=7+q()*8,h=6+q()*10,b=new THREE.BoxGeometry(w,h,9);b.translate(x,SEA+1+h/2,z2);const k=Math.floor(q()*7);(L[k]||(L[k]=[])).push(b);const rf=new THREE.CylinderGeometry(.01,w*.74,w*.42,4,1);rf.rotateY(Math.PI/4);rf.scale(1,1,9/w);rf.translate(x,SEA+1+h+w*.21,z2);(L.r||(L.r=[])).push(rf)}for(const k in L)for(const b of merge(L[k]))add(b,k=='r'?roof:cols[k]);
  for(const[x,h]of[[-52,34],[96,42]]){const b=new THREE.BoxGeometry(7,h,7);b.translate(x,SEA+h/2,-884);add(b,cols[0]);const c=new THREE.CylinderGeometry(.01,5,17,4);c.rotateY(Math.PI/4);c.translate(x,SEA+h+8,-884);add(c,M({color:lin(.12,.22,.20),roughness:.6}))}
  const lx=30,lz=-420,pr=[[0,0],[2.6,0],[1.75,19],[2.3,19.2],[2.3,19.7],[1.2,19.8],[1.2,22.4],[1.5,22.5],[0,24.4]].map(a=>new THREE.Vector2(...a));for(let k=0;k<5;k++){const y0=19*k/5,y1=19*(k+1)/5,ra=y=>2.6-.85*y/19,b=new THREE.CylinderGeometry(ra(y1),ra(y0),y1-y0,32,1,true);b.translate(lx,SEA+3+(y0+y1)/2,lz);add(b,M({color:k%2?lin(.62,.05,.03):lin(.82,.80,.75),roughness:.5}))}{const b=new THREE.LatheGeometry(pr.slice(2),32);b.translate(lx,SEA+3,lz);add(b,M({color:lin(.05,.05,.055),roughness:.4}));const rk=new THREE.IcosahedronGeometry(1,4),p=rk.attributes.position;for(let i=0;i<p.count;i++){const v=new V().fromBufferAttribute(p,i),k=1+.25*n2(v.x*2.3+3,v.z*2.3+v.y*2);p.setXYZ(i,lx+v.x*13*k,SEA+v.y*3.6*k,lz+v.z*8*k)}rk.computeVertexNormals();add(rk,M({color:lin(.16,.14,.12),roughness:.95}))}
 }
 // gulls
 if(!o.cams){const gm=M({color:lin(.85,.85,.85),roughness:.7});for(const[x,y,z2,k,a]of[[2.2,9.5,-6,1,.4],[3.6,11.4,-12,1.05,-.3],[-1.2,13.2,-20,1.1,.9],[5.6,15.5,-26,1.1,.1],[1.0,8.4,-34,1.1,-.8]]){const p=[],ix=[];const W=[[0,0,.16],[.22,.10,.13],[.45,.10,.09],[.68,.02,.02]];for(const sd of[-1,1])for(let i=0;i<3;i++){const A=W[i],B=W[i+1],b=p.length/3;p.push(sd*A[0],A[1],-A[2],sd*A[0],A[1],A[2]*.7,sd*B[0],B[1],-B[2]+.04*i,sd*B[0],B[1],B[2]*.7+.05*i);ix.push(b,b+1,b+2,b+1,b+3,b+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);const g2=g.toNonIndexed();g2.computeVertexNormals();const bd2=new THREE.SphereGeometry(1,10,8);bd2.scale(.065,.06,.24);const T=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-.35,a,.25*Math.sin(a*5))).scale(new V(k,k,k)).setPosition(x,y,z2);g2.applyMatrix4(T);bd2.applyMatrix4(T);add(g2,gm);add(bd2,gm)}}
}
/** metres from the outside in: walls keep one scale whatever they were built from */
function flatUV(g){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));y>x&&y>z?u.setXY(i,p.getX(i),p.getZ(i)):x>=z?u.setXY(i,-p.getZ(i),p.getY(i)):u.setXY(i,p.getX(i),p.getY(i))}}
/** one mesh out of many small ones that share a material */
function merge(L){const o=new THREE.BufferGeometry(),A={};L=L.map(g=>g.index?g.toNonIndexed():g);for(const k of Object.keys(L[0].attributes)){const z=L[0].attributes[k].itemSize,n=L.reduce((a,g)=>a+g.attributes[k].array.length,0),F=new Float32Array(n);let q=0;for(const g of L){F.set(g.attributes[k].array,q);q+=g.attributes[k].array.length}o.setAttribute(k,new THREE.BufferAttribute(F,z))}return[o]}
// ---------- the whole street ----------
export async function street(s,o,{M,lin,tex,m}){
 const eye=new V(...o.eye),dir=new V(...o.look).sub(eye).setY(0).normalize();
 {const f=new FontFace('Cairo','url(Cairo-Google.ttf)',{weight:'200 1000'});await f.load();document.fonts.add(f)}
 PUD=o.pud;TY=o.tyres;EY=(o.cams||[{eye:o.eye}]).filter((_,i)=>i%10==0).map(c=>c.eye);EZ=Math.max(...EY.map(e=>e[2]));
 const half=o.hx??.38;const inView=(x,z,pad)=>{if(o.cams)return o.cams.some((c,i)=>{if(i%6)return false;const ax=c.look[0]-c.eye[0],az=c.look[2]-c.eye[2],n=Math.hypot(ax,az),ux=ax/n,uz=az/n,px=x-c.eye[0],pz=z-c.eye[2],d=px*ux+pz*uz,l=px*-uz+pz*ux;return d>.7&&Math.abs(l)<.42*d+pad});const dx=x-eye.x,dz=z-eye.z,d=dx*dir.x+dz*dir.z,l=dx*-dir.z+dz*dir.x;return d>.9&&l>-(half*d+pad)&&l<(half*d+pad)};
 const add=(g,mat)=>{const e=new THREE.Mesh(g,mat);s.add(e);return e};const v2=a=>new THREE.Vector2(a,a);
 const gd=await tex('granite_d.png',1),gn=await tex('granite_n.png'),gr=await tex('granite_r.png'),sd=await tex('river_small_rocks_diff_1k.jpg',1),sn=await tex('river_small_rocks_nor_gl_1k.jpg'),wd=await tex('weathered_brown_planks_diff_1k.jpg',1),wn=await tex('weathered_brown_planks_nor_gl_1k.jpg'),wr=await tex('weathered_brown_planks_rough_1k.jpg');
 const SC=lin(1.02,.87,.72),dry=M({map:gd,color:SC,normalMap:gn,normalScale:v2(1),roughnessMap:gr,roughness:1,vertexColors:true,side:THREE.FrontSide}),wetM=M({map:gd,color:SC,normalMap:gn,normalScale:v2(.8),roughnessMap:gr,roughness:.8,vertexColors:true,clearcoat:.75,clearcoatRoughness:.16,clearcoatNormalMap:gn,clearcoatNormalScale:v2(.22),side:THREE.FrontSide});dry.name='dry';wetM.name='wet';
 const[Gs,n]=setts(eye,inView,o.fine??1);add(Gs.dry,dry);add(Gs.wet,wetM);
 add(bed(eye,dir,o.fine??1),M({map:sd,normalMap:sn,normalScale:v2(1),vertexColors:true,roughness:.92,side:THREE.FrontSide})).name='bed';add(grit(eye,inView),M({vertexColors:true,roughness:.8}));
 // water: only where it lies deeper than the sand; lapping at the stones by itself
 {const pos=[],idx=[],st=.02;for(const[a,b,rx,rz]of PUD){const nx=Math.ceil(rx*3.4/st),nz=Math.ceil(rz*3.4/st);const id=new Map;const vtx=(i,j)=>{const k=i*10000+j;if(!id.has(k)){id.set(k,pos.length/3);pos.push(a+(i-nx/2)*st,WL,b+(j-nz/2)*st)}return id.get(k)};
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=a+(i+.5-nx/2)*st,z=b+(j+.5-nz/2)*st;if(dip(x,z)<.0035)continue;let own=PUD.reduce((p,q)=>((x-q[0])/q[2])**2+((z-q[1])/q[3])**2<((x-p[0])/p[2])**2+((z-p[1])/p[3])**2?q:p);if(own[0]!==a||own[1]!==b)continue;const A=vtx(i,j),B=vtx(i+1,j),C=vtx(i,j+1),D=vtx(i+1,j+1);idx.push(A,C,B,B,C,D)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(pos.map((_,i)=>i%3==1?1:0),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(idx);const w=M({color:lin(.80,.76,.68),transmission:1,roughness:0,ior:1.6,thickness:0});w.name='water';add(g,w)}
 // far ground under everything
 {const cf=await tex('cobblestone_floor_01_diff_1k.jpg',1),cg=await tex('cobblestone_floor_01_nor_gl_1k.jpg');const pl=(x0,x1,z0,z1,y,mt)=>{const g=new THREE.PlaneGeometry(x1-x0,z1-z0);g.rotateX(-Math.PI/2);g.translate((x0+x1)/2,y,(z0+z1)/2);const u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/1.4,-p.getZ(i)/1.4);add(prep(g),mt)};const far=M({map:cf,normalMap:cg,roughness:.8,color:lin(.95,.95,.95)});pl(-4.8,QX-.6,QZ+.6,-4,-.004,far);pl(-40,QX-.6,-6,120,-.055,far);pl(-40,-4.8,QZ,-6,-.055,far)}
 await harbour(s,add,M,lin,tex,eye,o);
 const avg=t=>{const c=document.createElement('canvas');c.width=c.height=8;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(t.image,0,0,8,8);const d=x.getImageData(0,0,8,8).data;let a=[0,0,0];for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)a[k]+=d[i+k]/64/255;return new THREE.Color().setRGB(...a,THREE.SRGBColorSpace)};
 const wood=wd.clone();wood.rotation=Math.PI/2;wood.repeat.set(1,3);wood.updateMatrix();const woodN=wn.clone();woodN.rotation=Math.PI/2;woodN.repeat.set(1,3);woodN.updateMatrix();
 const real=(g,isWood)=>{g.updateMatrixWorld(true);g.traverse(e=>{if(!e.isMesh)return;const a=e.material;if(isWood&&a.map){e.material=M({map:wood,roughness:.75,color:lin(1.5,1.35,1.15)});return}const c=a.map?avg(a.map):a.color.clone();e.material=M({color:c.multiplyScalar(.82),roughness:Math.max(.12,a.roughness),metalness:isWood&&!a.map?.6:0,emissive:a.emissive,emissiveIntensity:0});});return g};
 const put=(g,p,ry,w)=>{real(g,w);g.position.set(...p);g.rotation.y=ry;s.add(g)};
 for(const[p,r]of[[[-4.3,0,13.6],1],[[-4.5,0,12.3],2.2],[[-4.35,1.36,13.0],.4],[[-3.6,0,9.0],3],[[3.6,0,7.4],1],[[3.9,0,6.0],2]])put(makeBarrel(),p,r,true);put(makeCrate(1.1),[-3.5,0,10.6],.25,true);put(makeCrate(1),[3.55,0,2.2],-.2,true);put(makeCrate(.8),[3.5,.99,2.2],.3,true);
 for(const z of[15.1,-11,-25,-41])put(makeLamp(),[-4.55,.2,z],0,false);
 // the cast: painted cards, standing in the same sun
 for(const a of o.nocast?[]:CAST){const b={x0:-1.8,x1:1.8,y0:a.y0??-.3,y1:4.2},bw=b.x1-b.x0,bh=b.y1-b.y0,cv=document.createElement('canvas');cv.width=cv.height=2048;clampLook.on=true;clampLook.sun=a.flip?-1:1;const c=cv.getContext('2d');c.setTransform(2048/bw,0,0,2048/bh,-b.x0*2048/bw,b.y1*2048/bh);drawToon(c,a.w,a.pose,a.face,a.held??[]);
  const g=new THREE.PlaneGeometry(bw,bh);g.translate((b.x0+b.x1)/2,(b.y0+b.y1)/2,0);const q=new THREE.Object3D();q.position.set(...a.p);q.position.y+=.004;q.lookAt(eye.x,q.position.y+0,eye.z);{const k=S*(a.s??1)*(a.order==4?.92:1.0);q.scale.set(k*(a.flip?-1:1),k,k)};q.updateMatrix();g.applyMatrix4(q.matrix);if(a.flip){const n=g.attributes.normal;g.index.array.reverse()}
  const ct=canvasTex(rimLight(cv,a.flip?-1:1)),mt=M({map:ct,alphaTest:.5,transparent:false,normalMap:relief(cv),normalScale:v2(1),roughness:.85,color:lin(.97,.97,.97).multiplyScalar(a.dim??1),emissive:lin(1,.92,.80),emissiveMap:ct,emissiveIntensity:o.glow??.10});mt.name='card';add(prep(g),mt)}
 // what stands behind the viewer: warehouses on the quay. They keep the foreground in shade and leave the sun to the people and the car
 {const w=M({color:lin(.42,.24,.17),roughness:.9,transparent:true,opacity:.55,side:THREE.DoubleSide});for(const[z0,z1,x0,h]of(o.shade??[[32.15,46,9,9.5]])){const g=new THREE.BoxGeometry(6,h,z1-z0);g.translate(x0+3,h/2,(z0+z1)/2);add(prep(g),w).name='off'}}
 const sky=await new RGBELoader().setDataType(THREE.FloatType).loadAsync(o.hdr||'sky.hdr');sky.mapping=THREE.EquirectangularReflectionMapping;s.environment=sky;s.background=sky;s.environmentRotation.set(0,o.sun,0);s.backgroundRotation.set(0,o.sun,0);s.environmentIntensity=s.backgroundIntensity=o.sky??1;
 return n}
/** the car sits: it sinks a few millimetres, the tyres flatten on the stones and bulge */
export function settle(s,sink){for(const e of s.children){if(!e.isMesh||!/^tyre_/.test(e.name))continue;const p=e.geometry.attributes.position;const b=new THREE.Box3().setFromBufferAttribute(p),cx=(b.min.x+b.max.x)/2,hw=(b.max.x-b.min.x)/2,y0=b.min.y;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i)-y0;const u=(x-cx)/hw,h=Math.max(0,y);x+=Math.sign(u)*Math.abs(u)**3*.009*Math.exp(-(((h-.035)/.035)**2))*(1);const t=sink+.0008;if(y<t)y=t-.0008*Math.exp((y-t)/.004)*0-.0006*(t-y)/t;p.setXYZ(i,x,y+y0,p.getZ(i))}p.needsUpdate=true}}
export function placeCar(s,sink){const g=new THREE.Group();for(const e of [...s.children])g.add(e);const b=new THREE.Box3;for(const e of g.children)if(/^tyre_/.test(e.name))b.expandByObject(e,true);g.position.set(CAR[0],-(b.min.y+0)+.001-sink*0,CAR[2]);g.rotation.y=RY;s.add(g);return g}
