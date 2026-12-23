# joins the path-traced street (plates) and the acted people: same light, same sky, their shadows on stones and car
import numpy as np,cv2,json,sys,os,ctypes
from scipy import ndimage as nd
P0='./';sys.path.insert(0,P0);import skyb,oidn
FD=P0+'film/';SUN=np.array([np.sin(np.radians(52))*np.cos(np.radians(30)),.5,np.cos(np.radians(52))*np.cos(np.radians(30))],np.float32)
META=json.load(open(FD+'meta.json'));CAST=META['cast'];lin=lambda s:np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4)
def camera(j):
    C=json.load(open(j)) if isinstance(j,str) else j;return np.array(C['p']).reshape(4,4).T,np.array(C['m']).reshape(4,4).T
def rays(cam,w,h):
    Pi,M=cam;yy,xx=np.mgrid[0:h,0:w].astype(np.float32);q=np.stack([(xx+.5)/w*2-1,1-(yy+.5)/h*2,np.ones_like(xx),np.ones_like(xx)],-1)@Pi.T.astype(np.float32);q=q[...,:3]/q[...,3:];D=q@M[:3,:3].T.astype(np.float32);return D/np.linalg.norm(D,axis=-1,keepdims=True)
def project(cam,p,w,h):
    Pi,M=cam;V=np.linalg.inv(Pi)@np.linalg.inv(M);V=V.astype(np.float32);q=np.asarray(p,np.float32)@V[:,:3].T+V[:,3];return np.stack([(q[...,0]/q[...,3]+1)/2*w-.5,(1-q[...,1]/q[...,3])/2*h-.5],-1),q[...,3]
def load(d,w,h,n=''):
    f=lambda k,t:np.fromfile(d+k,t).reshape(h,w,4)[::-1];a=f(n+('.alb' if n else 'aux.alb'),np.float16).astype(np.float32);N=f(n+('.nrm' if n else 'aux.nrm'),np.float16).astype(np.float32)
    c=np.clip(np.nan_to_num(f(n+('.hdr' if n else 'hdr'),np.float32)[...,:3].copy(),posinf=100),0,200);return c,a,N
def denoise(c,a,n):
    c,a,n=(np.ascontiguousarray(q,np.float32) for q in(c,a,n));h,w=c.shape[:2];D=oidn.NewDevice();oidn.CommitDevice(D);f=oidn.NewFilter(D,'RT');r=np.zeros_like(c)
    for k,x in(('color',c),('albedo',a),('normal',n),('output',r)):oidn.SetSharedFilterImage(f,k,x,oidn.FORMAT_FLOAT3,w,h)
    L=ctypes.CDLL(oidn.__path__[0]+'/lib.linux.x64/libOpenImageDenoise.so.1.4.3');L.oidnSetFilter1b.argtypes=[ctypes.c_void_p,ctypes.c_char_p,ctypes.c_bool];L.oidnSetFilter1b(f,b'hdr',True);oidn.CommitFilter(f);oidn.ExecuteFilter(f);return np.maximum(r,0)
def basis(n):x,y,z=n[...,0],n[...,1],n[...,2];return np.stack([np.ones_like(x),x,y,z,x*y,y*z,3*y*y-1,x*z,x*x-z*z],-1)
def frame_of(a,eye,lift=0):
    p=np.array(a['p'],float);z=np.array(eye,float)-p;z[1]=0;z/=np.linalg.norm(z);x=np.array([z[2],0,-z[0]]);p[1]+=.004+lift*a['k'];return p,x*(-1 if a['flip'] else 1),z
def relief(al):
    N=512;a=cv2.resize(al,(N,N),interpolation=cv2.INTER_AREA);h=np.zeros((N,N),np.float32)
    for r,w in((7,5),(16,14),(27,22)):
        b=a
        for _ in range(3):b=cv2.blur(b,(2*r+1,2*r+1),borderType=cv2.BORDER_REPLICATE)
        h+=b*w
    p=np.pad(h,1,mode='edge');nx=-(p[1:-1,2:]-p[1:-1,:-2])/2*1.5;ny=(p[2:,1:-1]-p[:-2,1:-1])/2*1.5;l=np.sqrt(nx*nx+ny*ny+1);return np.dstack([nx/l,ny/l,1/l]).astype(np.float32)
def fit(d,w=2160,h=3840):
    """the light each person stands in, read off the finished picture: a smooth sky-and-bounce term plus the sun, as functions of the surface direction"""
    c,a,N=load(d,w,h);k=4;c=c[::1];r=denoise(c,np.clip(a[...,:3],0,1).copy(),N[...,:3].copy());cam=camera(d+'cam.json');D=rays(cam,w,h)[::k,::k];eye=cam[1][:3,3];r,a,N=r[::k,::k],a[::k,::k],N[::k,::k];dist=-N[...,3];M=(dist>.5)&np.isfinite(dist);P=eye+D*dist[...,None];out=[]
    for i,A in enumerate(CAST):
        p,x,z=frame_of(A,eye);q=P-p;m=M&(np.abs(q@z)<.06)&(np.abs(q@x)<1.8*A['k'])&(q[...,1]>A['y0']*A['k'])&(q[...,1]<4.2*A['k'])&(a[...,:3].min(-1)>.12)
        n=N[...,:3][m];n=n/np.linalg.norm(n,axis=-1,keepdims=True);B=np.concatenate([basis(n),np.maximum(n@SUN,0)[:,None]],1);E=r[m]/a[...,:3][m];t=np.percentile(E.mean(1),[2,97]);g=(E.mean(1)>t[0])&(E.mean(1)<t[1]);R=np.diag([.001]+[3.]*3+[25.]*5+[.001])*len(n[g])*.002
        X=np.linalg.solve(B[g].T@B[g]+R,B[g].T@E[g]);e=np.abs(B[g]@X-E[g]).mean()/E[g].mean();print(i,'pixels',int(m.sum()),'light',np.round(E[g].mean(0),2),'sun',np.round(X[-1],2),'mean error %.1f%%'%(100*e));out.append(X.tolist())
    json.dump(out,open(FD+'light.json','w'))
_sun=None
def sunlit(P,d):
    global _sun
    if _sun is None:J=json.load(open(d+'sun.json'));_sun=(np.array(J['m']).reshape(4,4).T,J['H'],J['N'],np.fromfile(d+'sun',np.float32).reshape(J['N'],J['N']))
    m,H,N,Z=_sun;q=P@m[:3,:3].T+m[:3,3];u=((q[...,0]/H+1)/2*N-.5).astype(np.float32);v=((q[...,1]/H+1)/2*N-.5).astype(np.float32);z=remap(np.minimum(Z,200),u,v,cv2.INTER_NEAREST,borderValue=200);return cv2.GaussianBlur((-q[...,2]<z+.045).astype(np.float32),(0,0),.8)
LUT=lin(np.arange(256,dtype=np.float32)/255).astype(np.float32)
def people(f,cam,w,h):
    eye=cam[1][:3,3];o=[]
    for i,A in enumerate(CAST):
        im=cv2.imread(f'{FD}cast/{i}_{f}.png',-1);n=im.shape[0];al=cv2.multiply(im[...,3],1/255.,dtype=cv2.CV_32F);nr=relief(al);p,x,z=frame_of(A,eye,META['lift'][f][i]);x,z=x.astype(np.float32),z.astype(np.float32);nw=nr[...,:1]*x+nr[...,1:2]*np.array([0,1,0],np.float32)+nr[...,2:]*z
        X=np.array(LIGHT[i],np.float32);E=np.maximum(np.concatenate([basis(nw),np.maximum(nw@SUN,0)[...,None]],-1).astype(np.float32)@X,0)*.97*A['dim'];rgb=cv2.LUT(im[...,2::-1],LUT)*cv2.resize(E,(n,n),interpolation=cv2.INTER_LINEAR);s=max(96,n//4)
        o.append(dict(i=i,rgb=rgb,a=al,p=p.astype(np.float32),x=x,z=z,k=A['k'],y0=A['y0'],E=X,q=cv2.resize(np.dstack([rgb*al[...,None],al]),(s,s),interpolation=cv2.INTER_AREA)))
    return o
def shadows(x,P,N,o,lit):
    amb=np.mean([q['E'] for q in o],0);n=N/np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-3);A=np.maximum(basis(n)@amb[:9],.02);S=np.maximum(n@SUN,0)[...,None]*amb[9];R=A/(A+S);v=np.ones(P.shape[:2],np.float32)
    for q in o:
        t=((q['p']-P)@q['z'])/(SUN@q['z']);H=P+SUN*t[...,None]-q['p'];s=q['a'].shape[0];u=((H@q['x'])/q['k']+1.8)/3.6*s-.5;w=(4.2-H[...,1]/q['k'])/(4.2-q['y0'])*s-.5
        a1=cv2.GaussianBlur(q['a'],(0,0),1.2);a2=cv2.GaussianBlur(q['a'],(0,0),7);g=lambda a:remap(a,u.astype(np.float32),w.astype(np.float32),cv2.INTER_LINEAR,borderValue=0);b=np.clip(t/2.2,0,1);v*=1-(g(a1)*(1-b)+g(a2)*b)*np.clip((t-.015)/.02,0,1)
    dark=(1-v)*lit;return x*(1-dark[...,None]*(1-R))
def card(x,q,cam,D,dist,ev,w,h):
    eye=cam[1][:3,3];s=q['a'].shape[0];c=[(-1.8,4.2),(1.8,4.2),(1.8,q['y0']),(-1.8,q['y0'])];W=np.array([q['p']+q['x']*a*q['k']+np.array([0,b*q['k'],0]) for a,b in c]);U,z=project(cam,W,w,h)
    if z.min()<.1:return x
    size=max(np.linalg.norm(U[0]-U[1]),np.linalg.norm(U[1]-U[2]));m=int(np.clip(size*1.15,64,s));pm=np.dstack([q['rgb']*q['a'][...,None],q['a']]);pm=cv2.resize(pm,(m,m),interpolation=cv2.INTER_AREA) if m<s else pm
    Hm=cv2.getPerspectiveTransform(np.array([[-.5,-.5],[m-.5,-.5],[m-.5,m-.5],[-.5,m-.5]],np.float32),U.astype(np.float32));r=cv2.warpPerspective(pm,Hm,(w,h),flags=cv2.INTER_LINEAR);t=((q['p']-eye)@q['z'])/(D@q['z']);v=cv2.GaussianBlur((t<dist+.012).astype(np.float32),(0,0),.55);return x*(1-(r[...,3]*v)[...,None])+r[...,:3]*2**ev*v[...,None]
def grade(x,Z,CARD,hi=.45,con=.24,seed=1):
    h,w=x.shape[:2];g=np.log2(np.maximum(x@np.array([.2126,.7152,.0722]),1e-4)).clip(-8,3);R=2*(w//90)+1;u=lambda q:cv2.blur(q,(R,R),borderType=cv2.BORDER_REPLICATE);mg=u(g);A=u(g*g)-mg*mg;A=A/(A+.12);B=u(mg*(1-A));base=u(A)*g+B;ov=np.maximum(base-np.log2(.36),0);ov=ov*ov/(ov+.35);ov=ov*(1-.2*CARD);x=x*(2**(-hi*ov))[...,None]
    yy,xx=np.mgrid[0:h,0:w];q=((xx/w-.5)**2+((yy/h-.5)*h/w)**2)*4;x=x*(1/(1+.13*q)**2)[...,None];mn=x.min(-1);x=x-.6*np.where(mn<.08,mn-6.25*mn*mn,.04)[...,None];pk=np.maximum(x.max(-1),1e-6);S=.76;D=1-S;n_=1-D*D/(pk+D-S);k=np.where(pk<S,1,n_/pk)[...,None];y=x*k;g_=np.where(pk<S,0,1-1/(.15*(pk-n_)+1))[...,None];y=np.clip(y*(1-g_)+n_[...,None]*g_,0,1);y=np.where(y<=.0031308,y*12.92,1.055*np.maximum(y,1e-9)**(1/2.4)-.055);return np.clip(y*(1-con)+(y*y*(3-2*y))*con,0,1)
HONK=4.0
LIGHT=json.load(open(FD+'light.json')) if os.path.exists(FD+'light.json') else None

_env=None
def sky(D,B=True):
    """the painted sky at the picture's own sharpness"""
    return skyb.radiance(D,EV,2).astype(np.float32)
def envlow(D):
    global _env
    if _env is None:_env=np.load(P0+'pub/skyb.npy').astype(np.float32)
    u=((np.arctan2(D[...,2],D[...,0])/(2*np.pi)+.5)*4096-.5)%4096;v=(.5-np.arcsin(np.clip(D[...,1],-1,1))/np.pi)*2048-.5;return remap(_env,u.astype(np.float32),v.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def gulls(x,t,cam,w,h):
    """small birds: curved tapering wings with dark tips and a slim body, wings beating, gliding between beats"""
    R=cam[1][:3,:3]
    for j,(X,Y,Z,vx,vz,s,ph) in enumerate([(2.2,9.0,-4,-.9,.5,1.1,.1),(3.4,10.6,-9,-1.1,.2,1.2,.45),(-.2,12.2,-16,1.0,.3,1.2,.8),(4.6,8.4,-18,-1.3,.6,1.3,.3),(1.4,13.5,-7,.8,.5,1.1,.6)]):
        p=np.array([X+vx*t,Y+.35*np.sin(1.1*t+ph*6),Z+vz*t]);u,z=project(cam,p[None],w,h);
        if z[0]<.5:continue
        u=u[0];q,_=project(cam,(p+R[:,0]*s*.6)[None],w,h);k=float(abs(q[0,0]-u[0]));m=int(k*1.6)+4;x0,y0=int(u[0])-m,int(u[1])-m
        if x0<0 or y0<0 or x0+2*m>=w or y0+2*m>=h:continue
        S=8;im=np.zeros((2*m*S,2*m*S,3),np.uint8);c=np.array([(u[0]-x0+.5),(u[1]-y0+.5)])*S;K=k*S;beat=np.sin((t*2.6+ph)*2*np.pi)*(.3+.7*(np.sin((t*.45+ph)*2*np.pi)>-.2));g=np.sign(vx)
        for e in(-1,1):
            v=np.linspace(0,1,24);rise=(.34*np.sin(v*2.0)-.20*v**2)*(.55+.75*beat)+.05*v;top=np.stack([e*v*(1-.06*beat),-rise-.03],1);th=(.085*(1-v)**.6*(1+.5*v))[:,None]*np.array([[0,1]]);pl=np.concatenate([top,(top+th)[::-1]])*K+c;cv2.fillPoly(im,[np.round(pl).astype(np.int32)],(235,235,0),cv2.LINE_AA)
            a=top[17:];b=(top+th)[17:];cv2.fillPoly(im,[np.round(np.concatenate([a,b[::-1]])*K+c).astype(np.int32)],(235,60,0),cv2.LINE_AA)
        cv2.ellipse(im,(int(c[0]+g*.03*K),int(c[1])),(int(.24*K),max(1,int(.062*K))),0,0,360,(235,235,0),-1,cv2.LINE_AA);cv2.circle(im,(int(c[0]+g*.24*K),int(c[1]-.03*K)),max(1,int(.055*K)),(235,235,0),-1,cv2.LINE_AA)
        im=cv2.resize(im,(2*m,2*m),interpolation=cv2.INTER_AREA).astype(np.float32)/235;a=im[...,:1];d=np.divide(im[...,1:2],np.maximum(a,1e-3));col=np.array([.98,.93,.86],np.float32)*(.18+.82*np.clip(d,0,1));P=x[y0:y0+2*m,x0:x0+2*m];P[:]=P*(1-a)+col*a
    return x

EV=.7;WL=-.0105;PUD=[[.75,27.95,1.25,.55],[1.95,25.7,.55,1.0]];TINT=np.array([.80,.76,.68],np.float32)
def raster(d,f,w,h,step=1):
    cam=camera(f'{d}{f}.json');a=np.fromfile(f'{d}{f}.a8',np.uint8).reshape(h,w,4)[::-1][::step,::step].astype(np.float32)/255;n=np.fromfile(f'{d}{f}.n16',np.float16).reshape(h,w,4)[::-1][::step,::step].astype(np.float32)
    cov=np.minimum(1,a[...,3]*2);pt=np.clip(a[...,3]*2-1,0,1);alb=a[...,:3]**2;Z=np.where(cov>.3,n[...,3]/np.maximum(cov,.3),0);return cam,alb,n[...,:3].copy(),cov,pt,Z.astype(np.float32)
def choose(d,cams,w,h,extra,maxn=13):
    """as few light plates as will do: each frame's points must be seen, sharply enough, by at least one of them"""
    st=16;n=len(cams);F={};fr=list(range(0,n,3));tan=lambda c:np.tan(np.radians(c['fov']/2))
    for f in fr:cam,_,_,cov,_,Z=raster(d,f,w,h,st);F[f]=(cam,Z,rays(cam,Z.shape[1],Z.shape[0]),cov>.5)
    def sees(g,f):
        cg,Zg,_,_=F[g];cf,Z,D,ok=F[f];P=cf[1][:3,3]+D*Z[...,None];H,W=Z.shape;u,z=project(cg,P,W,H);e=np.linalg.norm(P-cg[1][:3,3],axis=-1);q=remap(Zg,u[...,0].astype(np.float32),u[...,1].astype(np.float32),cv2.INTER_NEAREST,borderValue=0);s=e*tan(cams[g])/np.maximum(Z*tan(cams[f]),1e-3);return (np.abs(q-e)<.06*e+.03)&(z>0)&(s<1.45)&ok,ok
    M={};
    for g in fr:M[g]=[sees(g,f) for f in fr]
    seen=[np.zeros_like(F[f][3]) for f in fr];pick=[]
    while len(pick)<maxn:
        best=max(fr,key=lambda g:sum((m[0]&~s).sum() for m,s in zip(M[g],seen)));gain=sum((m[0]&~s).sum() for m,s in zip(M[best],seen))
        if gain<.003*sum(q[1].sum() for q in M[best]):break
        pick.append(best);seen=[s|m[0] for m,s in zip(M[best],seen)]
    share=lambda:[s.sum()/F[f][3].sum() for s,f in zip(seen,fr)]
    for _ in range(9): # no view may be left that no plate saw: a plate goes where the gap is
        c=share();i=int(np.argmin(c));g=fr[i]
        if c[i]>.95 or g in pick:break
        pick.append(g);seen=[s|m[0] for m,s in zip(M[g],seen)]
    c=share();print('plates at frames',sorted(pick),'seen: mean %.3f, worst %.3f at frame %d'%(np.mean(c),min(c),fr[int(np.argmin(c))]))
    json.dump([{**cams[g],'f':g} for g in sorted(pick)]+extra,open(d+'plates.json','w'))
C0=[.05,1.18,26.45] # the car's own surroundings, seen from just above its bonnet
def probes():
    look=lambda e,v,fov,roll=0:dict(eye=e,look=[e[0]+v[0],e[1]+v[1],e[2]+v[2]],fov=fov,roll=roll,spp=4,probe=1)
    return [look(C0,[0,.0,-1],122),look(C0,[-1,.0,0],122),look(C0,[1,.0,0],122),look(C0,[0,.0,1],122),look(C0,[0,1,-.02],122),look([.95,.05,28.2],[-.18,.42,-1],88)]
def prepare(d,w,h,only=None):
    L=json.load(open(d+'plates.json'))
    for i,q in enumerate(L):
        if only is not None and i not in only or os.path.exists(f'{d}L{i}.npz') or not os.path.exists(f'{d}L{i}.ok'):continue
        c,a,N=load(d,w,h,f'L{i}');al=np.clip(a[...,:3],0,1).copy();r=denoise(c,al,N[...,:3].copy());cov=np.clip(a[...,3],0,1);Z=np.abs(N[...,3]);Z=np.where(np.isfinite(Z),Z,6e4)/np.maximum(cov,.3);Z=np.where(cov>.3,Z,0).astype(np.float32)
        np.savez(f'{d}L{i}.npz',E=np.minimum(r/(al+.05),6e4).astype(np.float16),c=np.minimum(r,6e4).astype(np.float16) if q.get('probe') else 0,Z=Z,cov=(cov*255).astype(np.uint8));print('ready',i,flush=True)
def remap(im,u,v,it=cv2.INTER_LINEAR,**k):
    """cv2.remap, also for lists of points longer than it takes"""
    if min(u.shape)>1 or u.size<32000:return cv2.remap(im,u,v,it,**k)
    n=u.size;W=2048;H=-(-n//W);U=np.zeros((2,H*W),np.float32);U[0,:n]=u.ravel();U[1,:n]=v.ravel();r=cv2.remap(im,U[0].reshape(H,W),U[1].reshape(H,W),it,**k);c=r.shape[2:];return r.reshape((H*W,)+c)[:n].reshape(u.shape+c)
class World:
    def __init__(s,d,w,h):
        s.d,s.w,s.h=d,w,h;s.L=json.load(open(d+'plates.json'));s.P=[];s.R=[]
        for i,q in enumerate(s.L):
            if not os.path.exists(f'{d}L{i}.npz'):continue
            z=np.load(f'{d}L{i}.npz');cam=camera(f'{d}L{i}.json')
            if q.get('probe'):s.P.append((cam,z['E'].astype(np.float32),z['Z'],q))
            if q.get('probe'):s.R.append((cam,z['c'].astype(np.float32),z['Z'],z['cov'].astype(np.float32)/255,q))
            else:s.P.append((cam,z['E'].astype(np.float32),z['Z'],q))
        s.sky=np.load(FD+'skyhi.npy').astype(np.float32) if os.path.exists(FD+'skyhi.npy') else None
    def light(s,cam,fov,P,Z,cov,K=5):
        h,w=Z.shape;eye=cam[1][:3,3];tf=np.tan(np.radians(fov/2));F=-cam[1][:3,2];ds=[]
        for c,_,_,q in s.P:ds.append(np.linalg.norm(c[1][:3,3]-eye)*.5+max(0,np.tan(np.radians(q['fov']/2))/tf-1)*1.0+(1-float(F@-c[1][:3,2]))*1.5+.12+(3 if q.get('probe') else 0))
        o=np.argsort(ds);lim=ds[o[min(K,len(o)-1)]]*1.0001;solid=cov>.3;pts=P[solid].astype(np.float32);zs=Z[solid];n=len(pts);S_=np.zeros((n,3),np.float32);W_a=np.zeros(n,np.float32);allp=np.arange(n)
        def add(i,g,k): # k: which points still ask
            c,E,Zg,q=s.P[i];H_,W_=Zg.shape;p=pts[k];u,z=project(c,p,W_,H_);u=u.astype(np.float32);x,y=u[:,0],u[:,1];ed=np.minimum(np.minimum(x,W_-1-x),np.minimum(y,H_-1-y));t=(z>.05)&(ed>0);k=k[t]
            if not len(k):return
            p,x,y,ed=p[t],x[t],y[t],ed[t];dv=p-c[1][:3,3].astype(np.float32);e=np.sqrt(np.einsum('ij,ij->i',dv,dv));zz=remap(Zg,x[:,None],y[:,None],cv2.INTER_NEAREST)[:,0];t=np.abs(zz-e)<.014*e+.012;k=k[t]
            if not len(k):return
            r=e[t]*np.tan(np.radians(q['fov']/2))/np.maximum(zs[k]*tf,1e-3);v=np.minimum(1,1/np.maximum(r,.3))**3*g*np.minimum(ed[t]/40,1);src=cv2.blur(E,(2,2)) if np.median(r)<.6 else E;col=remap(src,x[t][:,None],y[t][:,None],cv2.INTER_LINEAR)[:,0];S_[k]+=col*v[:,None];W_a[k]+=v
        for i in o[:K]:add(i,(1-ds[i]/lim)**2/ds[i]**2,allp)
        for i in o[K:]:
            k=np.flatnonzero(W_a<1e-4)
            if len(k)<300:break
            add(i,.02,k)
        S=np.zeros((h,w,3),np.float32);W=np.zeros((h,w),np.float32);S[solid]=S_;W[solid]=W_a
        hole=W<1e-4
        if hole.any():
            for sg in(3,12,60):
                w2=cv2.GaussianBlur((W>1e-4).astype(np.float32),(0,0),sg);A=np.where((W>1e-4)[...,None],S/np.maximum(W,1e-6)[...,None],0);q=cv2.GaussianBlur(A,(0,0),sg)/np.maximum(w2,1e-6)[...,None];m=(W<1e-4)&(w2>.02);S[m]=q[m];W[m]=1
        return S/np.maximum(W,1e-6)[...,None],float((hole&solid).mean())
    def skyat(s,D):
        az=np.degrees(np.arctan2(D[...,0],-D[...,2]));el=np.degrees(np.arcsin(np.clip(D[...,1],-1,1)));u=((az-SK[0])*SK[4]).astype(np.float32);v=((SK[3]-el)*SK[4]).astype(np.float32);return remap(s.sky,u,v,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    def mirror(s,P1,R,which,o=None):
        """what a mirror at P1 shows in direction R (lists of points): the surroundings seen from a probe near by, moved to where they really stand"""
        n=len(P1);d=np.full(n,6.,np.float32);col=np.zeros((n,3),np.float32);RR=[s.R[i] for i in which if i<len(s.R)]
        for it in range(7):
            Q=P1+R*d[:,None];nd_=np.full(n,-1.,np.float32);last=it==6;cc=np.zeros((n,3),np.float32);cv_=np.zeros(n,np.float32);bw=np.zeros(n,np.float32)
            for cam,c,Z,cov,q in RR:
                C=cam[1][:3,3];h,w=Z.shape;u,z=project(cam,Q,w,h);u=np.nan_to_num(u,nan=-1e4,posinf=1e6,neginf=-1e6).astype(np.float32);g=(z>.02)&(u[:,0]>.5)&(u[:,0]<w-1.5)&(u[:,1]>.5)&(u[:,1]<h-1.5);ed=np.clip(np.minimum(np.minimum(u[:,0],w-u[:,0])/w,np.minimum(u[:,1],h-u[:,1])/h)*10,.01,1)*g
                if not g.any():continue
                ma=lambda a,it_:remap(a,u[:,:1],u[:,1:],it_)[:,0];zz=ma(Z,cv2.INTER_NEAREST);X=Q-C;X=C+X/np.maximum(np.linalg.norm(X,axis=1,keepdims=True),1e-5)*np.where(zz>0,zz,1e3)[:,None];t=((X-P1)*R).sum(1);b=ed>bw;nd_=np.where(b,np.clip(t,.04,1e3),nd_)
                if last:cc[b]=ma(c,cv2.INTER_LINEAR)[b];cv_[b]=ma(cov,cv2.INTER_LINEAR)[b]
                bw=np.maximum(bw,ed)
            d=np.where(nd_>0,.35*d+.65*nd_,d)
        sky=envlow(R[None])[0];sky=np.minimum(sky,12);col=np.where((bw>0)[:,None],cc*np.where(cv_>.02,1,0)[:,None]+sky*(cv_<=.02)[:,None],sky)
        for q in sorted(o or [],key=lambda q:-np.linalg.norm(q['p']-P1.mean(0))):
            t=((q['p']-P1)@q['z'])/np.where(np.abs(R@q['z'])<1e-4,1e-4,R@q['z']);H=P1+R*t[:,None]-q['p'];S=q['q'].shape[0];u=(((H@q['x'])/q['k']+1.8)/3.6*S-.5).astype(np.float32)[:,None];v=((4.2-H[:,1]/q['k'])/(4.2-q['y0'])*S-.5).astype(np.float32)[:,None];r=remap(q['q'],u,v,cv2.INTER_LINEAR,borderValue=0)[:,0]*((t>.02)&(t<d*1.05))[:,None];col=col*(1-r[:,3:])+r[:,:3]
        return col
SK=(-62.,62.,-6.,68.,33.)
def bakesky():
    W,H=int((SK[1]-SK[0])*SK[4]),int((SK[3]-SK[2])*SK[4]);az=np.radians(SK[0]+np.arange(W)/SK[4]);o=np.zeros((H,W,3),np.float16)
    for y in range(0,H,128):
        el=np.radians(SK[3]-np.arange(y,min(H,y+128))/SK[4]);E,A=np.meshgrid(el,az,indexing='ij');o[y:y+128]=skyb.radiance(np.stack([np.sin(A)*np.cos(E),np.sin(E),-np.cos(A)*np.cos(E)],-1),EV,2)
    np.save(FD+'skyhi.npy',o);print('sky',o.shape)
def ground(W,d):
    """colour of a cast shadow on the stones, as the light itself says: shadowed over lit, on level ground"""
    a=[];b=[]
    for cam,E,Z,q in W.P[::3]:
        h,w=Z.shape;D=rays(cam,w,h)[::6,::6];P=cam[1][:3,3]+D*Z[::6,::6][...,None];m=(np.abs(P[...,1])<.035)&(Z[::6,::6]>0)&(P[...,2]<30)&(P[...,2]>18);l=sunlit(P,d);a.append(E[::6,::6][m&(l<.02)]);b.append(E[::6,::6][m&(l>.98)])
    a,b=np.concatenate(a),np.concatenate(b);A,B=np.median(a,0),np.median(b,0);print('shade',A.round(2),'lit',B.round(2));return A,B
def one(W,f,out,A,B,fov,lamps=None):
    d,w,h=W.d,W.w,W.h;cam,alb,N,cov,pt,Z=raster(d,f,w,h);D=rays(cam,w,h);eye=cam[1][:3,3];P=(eye+D*Z[...,None]).astype(np.float32);E,miss=W.light(cam,fov,P,Z,cov);o=people(f,cam,w,h);t=f/META['FPS']
    lit=sunlit(P,d)*(cov>.3);n=N/np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-3);S=np.maximum(B-A,.01)/max(.2,SUN[1])*np.maximum(n@SUN,0)[...,None];R=A/(A+S);v=np.ones((h,w),np.float32)
    for q in o:
        tt=((q['p']-P)@q['z'])/(SUN@q['z']);H=P+SUN*tt[...,None]-q['p'];al=q['q'][...,3];s=al.shape[0];u=(((H@q['x'])/q['k']+1.8)/3.6*s-.5).astype(np.float32);vv=((4.2-H[...,1]/q['k'])/(4.2-q['y0'])*s-.5).astype(np.float32);a1=cv2.GaussianBlur(al,(0,0),max(.4,s/550));a2=cv2.GaussianBlur(al,(0,0),max(1.,s/120));g=lambda a:remap(a,u,vv,cv2.INTER_LINEAR,borderValue=0);b=np.clip(tt/2.2,0,1);v*=1-(g(a1)*(1-b)+g(a2)*b)*np.clip((tt-.015)/.02,0,1)
    r=E*(alb+.05)*(1-((1-v)*lit)[...,None]*(1-R))
    pt=pt*((np.abs(P[...,0]-.2)<1.8)&(P[...,1]<1.75)&(P[...,2]>20.5)&(P[...,2]<28));m=pt>.02 # the lacquer's own mirror, the car's alone (the sign boards share the material)
    if m.any():
        nn=n[m];Dm=D[m].astype(np.float32);c=np.abs((Dm*nn).sum(1));Rf=Dm-2*(Dm*nn).sum(1,keepdims=True)*nn;Fr=(.04+.96*(1-c)**5)[:,None]*pt[m][:,None];oc=np.clip(E[m].mean(1)/.32,0,1)[:,None]**1.5;ys,xs=np.nonzero(m);bb=np.s_[ys.min():ys.max()+1,xs.min():xs.max()+1];M=np.zeros((h,w,3),np.float32);M[m]=np.minimum(W.mirror(P[m],Rf,range(5),o),12);Mb=M[bb].copy();mb=m[bb].astype(np.float32);nb=n[bb]*mb[...,None]
        w3=cv2.blur(mb,(5,5))+1e-4;curve=np.linalg.norm(nb-cv2.blur(nb,(5,5))/w3[...,None],axis=-1);md=cv2.medianBlur(Mb,5);l0=Mb.mean(-1);l1=md.mean(-1);imp=(np.abs(l0-l1)>.25*(l1+.15))[...,None]&(mb[...,None]>0)&(cv2.erode(mb,np.ones((3,3)))[...,None]>0);Mb=np.where(imp,md,Mb)
        def soft(sg):return cv2.GaussianBlur(Mb*mb[...,None],(0,0),sg)/(cv2.GaussianBlur(mb,(0,0),sg)+1e-4)[...,None]
        k1=np.clip(cv2.blur(curve,(7,7))/.05,0,1)[...,None];M[bb]=soft(.7)*(1-k1)+soft(2.6)*k1;r[m]=r[m]*(1-Fr)+M[m]*Fr*oc
        k3=np.ones((3,3),np.uint8);zz=np.where(cov>.3,Z,200).astype(np.float32);ed=(cv2.dilate(zz,k3)-cv2.erode(zz,k3)>.04*zz)|(np.linalg.norm(N,axis=-1)<.93)|((pt>.02)&(pt<.98));jump=cv2.dilate(zz,k3)-cv2.erode(zz,k3)>.04*zz;ed=(ed&m)|(jump&(cv2.dilate(m.astype(np.uint8),k3)>0));md=cv2.medianBlur(r.astype(np.float32),5);r[ed]=np.minimum(r[ed],md[ed]*1.15);ej=jump&(cv2.dilate(m.astype(np.uint8),k3)>0);r[ej]=np.maximum(r[ej],md[ej]*.7)
    for i,(x,z,a_,b_) in enumerate(PUD): # water lies where the view meets its level before it meets the ground
        tw=(WL-eye[1])/np.where(D[...,1]<-1e-3,D[...,1],-1e-3);X=eye+D*tw[...,None];deep=(Z-tw)*-D[...,1];near=np.clip(1.9-((X[...,0]-x)/a_)**2-((X[...,2]-z)/b_)**2*1.0,0,1);wm=np.clip(deep/.0035,0,1)*(near>0)*(D[...,1]<-1e-3);m=wm>.02
        if not m.any():continue
        Xm=X[m].astype(np.float32);Dm=D[m].astype(np.float32);k=lambda fx,fz,sp,p:np.sin(Xm[:,0]*fx+Xm[:,2]*fz+t*sp+p);nn=np.stack([.0028*k(21,13,2.1,0)+.0018*k(-34,27,3.0,2),np.ones(len(Xm),np.float32),.0028*k(9,24,-1.7,1)+.0018*k(29,38,2.6,4)],1).astype(np.float32);nn/=np.linalg.norm(nn,axis=1,keepdims=True);c=-(Dm*nn).sum(1);Rf=Dm+2*c[:,None]*nn;Fr=(.053+.947*(1-np.clip(c,0,1))**5)[:,None];k_=wm[m][:,None];wet=r[m]*TINT*(1-Fr)+np.minimum(W.mirror(Xm,Rf,[5],o),2.6)*Fr;r[m]=r[m]*(1-k_)+wet*k_
    x=r*2**EV;hz=np.where(cov>.05,(1-np.exp(-np.maximum(np.where(cov>.5,Z,0)-60,0)/1500))*cov,0)[...,None];x=x*(1-hz)+hz*skyb.lin(np.array([.95,.86,.76]));x*=np.where(cov>.3,1,0)[...,None]
    sk=gulls(W.skyat(D)*2**EV,t,cam,w,h);x=x*cov[...,None]+sk*(1-cov)[...,None];before=x.copy();Zc=np.where(cov>.3,Z,1e4).astype(np.float32)
    for q in sorted(o,key=lambda q:-np.linalg.norm(q['p']-eye)):x=card(x,q,cam,D,Zc,EV,w,h)
    fl=1. if HONK<=t<HONK+.14 or HONK+.24<=t<HONK+.52 else 0. # the lamps flash with the horn
    if fl and lamps is not None:
        for L in lamps:
            u,z=project(cam,L[None],w,h);u=u[0]
            if z[0]<.3 or not(0<=u[0]<w and 0<=u[1]<h) or abs(Z[int(u[1]),int(u[0])]-np.linalg.norm(L-eye))>.25:continue
            k=h/2/np.tan(np.radians(fov/2))/z[0];yy,xx=np.mgrid[0:h,0:w].astype(np.float32);xx-=u[0];yy-=u[1];q=np.sqrt(xx*xx+yy*yy)/k;G=1.7*np.exp(-(q/.075)**2)+.5*np.exp(-q/.10)+.10*np.exp(-q/.45)+.55*np.exp(-np.abs(yy)/k/.012)*np.exp(-np.abs(xx)/k/.30);x=x+fl*G[...,None]*np.array([1,.93,.78],np.float32)
    y=grade(x.astype(np.float32),Z,(np.abs(x-before).max(-1)>1e-4).astype(np.float32));cv2.imwrite(out,cv2.cvtColor((y*255+.5).astype(np.uint8),cv2.COLOR_RGB2BGR));return miss
LIGHT=json.load(open(FD+'light.json')) if os.path.exists(FD+'light.json') else None
if __name__=='__main__':
    import time;c=sys.argv[1]
    if c=='fit':fit(P0+sys.argv[2],int(sys.argv[3]),int(sys.argv[4]))
    elif c=='sky':bakesky()
    elif c=='sizes': # how large each drawing is on the screen decides how large it is drawn
        cams=json.load(open(FD+'cams.json'));o=[];w,h=1080,1920
        for f,q in enumerate(cams):
            eye=np.array(q['eye']);F=np.array(q['look'])-eye;F/=np.linalg.norm(F);R=np.cross(F,[0,1,0]);R/=np.linalg.norm(R);U=np.cross(R,F);k=h/2/np.tan(np.radians(q['fov']/2));row=[]
            for i,A in enumerate(CAST):
                p,x,z=frame_of(A,eye,META['lift'][f][i]);c=np.array([p+np.array([0,b*A['k'],0])+a_*A['k']*x for a_ in(-1.2,0,1.2) for b in(max(0,A['y0']),2,2.9,4)])-eye;dz=c@F;v=dz>.15;px=w/2+k*(c@R)/np.maximum(dz,.15);py=h/2-k*(c@U)/np.maximum(dz,.15)
                vis=v.any() and px[v].max()>-250 and px[v].min()<w+250 and py[v].min()<h+250;row.append(int(min(3072,max(384,np.ceil(4.5*A['k']*k/max(.3,dz[v].min())*1.12/128)*128))) if vis else 384)
            o.append(row)
        json.dump(o,open(FD+'sizes.json','w'));a=np.array(o);print('largest',a.max(0),'mean',a.mean(0).round())
    else:
        d=P0+sys.argv[2];cf=json.load(open(d+'conf.json'));w,h,cams=cf['w'],cf['h'],cf['cams']
        if c=='choose':choose(d,cams,w,h,probes())
        elif c=='draft': # plain light, half size: is the staging right?
            os.makedirs(FD+'dr',exist_ok=True);sky=np.load(FD+'skyhi.npy').astype(np.float32)
            for f in range(*[int(q) for q in sys.argv[3].split(':')]):
                cam,alb,N,cov,pt,Z=raster(d,f,w,h,2);H,Wd=Z.shape;D=rays(cam,Wd,H);l=(.55+.75*np.maximum(N@SUN,0))[...,None];x=alb*l*1.5;az=np.degrees(np.arctan2(D[...,0],-D[...,2]));el=np.degrees(np.arcsin(D[...,1]));sk=remap(sky,((az-SK[0])*SK[4]).astype(np.float32),((SK[3]-el)*SK[4]).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)*2**EV
                x=(x*cov[...,None]+sk*(1-cov)[...,None]).astype(np.float32);Zc=np.where(cov>.3,Z,1e4).astype(np.float32);eye=cam[1][:3,3]
                for q in sorted(people(f,cam,Wd,H),key=lambda q:-np.linalg.norm(q['p']-eye)):x=card(x,q,cam,D,Zc,EV,Wd,H)
                y=np.clip(x,0,1)**(1/2.2);cv2.imwrite(f'{FD}dr/{f:04d}.jpg',cv2.cvtColor((y*255).astype(np.uint8),cv2.COLOR_RGB2BGR))
        elif c=='prepare':prepare(d,cf.get('lw',w),cf.get('lh',h),None if len(sys.argv)<4 else list(map(int,sys.argv[3].split(','))))
        else:
            W=World(d,w,h);A,B=ground(W,d);lamps=np.array(json.load(open(FD+'lamps.json')));os.makedirs(FD+'fr',exist_ok=True);a=sys.argv[3];L=list(map(int,a.split(','))) if ':' not in a else list(range(*[int(q) for q in a.split(':')]))
            if len(sys.argv)>4: # work through the list beside the raster pass: take what is ready and not yet done, several of these may run
                full=w*h*8;ok=lambda f:os.path.exists(f'{d}{f}.json') and os.path.exists(f'{d}{f}.n16') and os.path.getsize(f'{d}{f}.n16')==full and os.path.exists(f'{d}{f}.a8') and time.time()-os.path.getmtime(f'{d}{f}.json')>1
                while L:
                    for f in list(L):
                        o_=f'{FD}fr/{f:04d}'
                        if os.path.exists(o_+'.png'):L.remove(f);continue
                        if not ok(f):continue
                        try:os.close(os.open(o_+'.lock',os.O_CREAT|os.O_EXCL))
                        except FileExistsError:L.remove(f);continue
                        t=time.time();one(W,f,o_+'.tmp.png',A,B,cams[f]['fov'],lamps);os.rename(o_+'.tmp.png',o_+'.png');L.remove(f);print(f,round(time.time()-t,1),flush=True)
                    time.sleep(2)
                sys.exit()
            for f in L:t=time.time();m=one(W,f,f'{FD}fr/{f:04d}.png',A,B,cams[f]['fov'],lamps);print(f,'unseen %.4f'%m,round(time.time()-t,1),flush=True)
