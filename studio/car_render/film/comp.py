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
    Pi,M=cam;V=np.linalg.inv(Pi)@np.linalg.inv(M);q=np.concatenate([p,np.ones(p.shape[:-1]+(1,))],-1)@V.T;return np.stack([(q[...,0]/q[...,3]+1)/2*w-.5,(1-q[...,1]/q[...,3])/2*h-.5],-1),q[...,3]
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
    m,H,N,Z=_sun;q=P@m[:3,:3].T+m[:3,3];u=((q[...,0]/H+1)/2*N-.5).astype(np.float32);v=((q[...,1]/H+1)/2*N-.5).astype(np.float32);z=cv2.remap(np.minimum(Z,200),u,v,cv2.INTER_NEAREST,borderValue=200);return cv2.GaussianBlur((-q[...,2]<z+.045).astype(np.float32),(0,0),.8)
def people(f,cam,w,h):
    eye=cam[1][:3,3];o=[]
    for i,A in enumerate(CAST):
        im=cv2.cvtColor(cv2.imread(f'{FD}cast/{i}_{f}.png',-1),cv2.COLOR_BGRA2RGBA).astype(np.float32)/255;n=im.shape[0];al=im[...,3];nr=cv2.resize(relief(al),(n,n));p,x,z=frame_of(A,eye,META['lift'][f][i]);k=A['k'];nw=nr[...,:1]*x+nr[...,1:2]*np.array([0,1,0])+nr[...,2:]*z
        X=np.array(LIGHT[i]);E=np.maximum(np.concatenate([basis(nw),np.maximum(nw@SUN,0)[...,None]],-1)@X,0);alb=np.dstack([lin(im[...,j]) for j in range(3)])*.97*A['dim'];o.append(dict(i=i,rgb=(alb*E).astype(np.float32),a=al,p=p,x=x,z=z,k=k,y0=A['y0'],E=X))
    return o
def shadows(x,P,N,o,lit):
    amb=np.mean([q['E'] for q in o],0);n=N/np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-3);A=np.maximum(basis(n)@amb[:9],.02);S=np.maximum(n@SUN,0)[...,None]*amb[9];R=A/(A+S);v=np.ones(P.shape[:2],np.float32)
    for q in o:
        t=((q['p']-P)@q['z'])/(SUN@q['z']);H=P+SUN*t[...,None]-q['p'];s=q['a'].shape[0];u=((H@q['x'])/q['k']+1.8)/3.6*s-.5;w=(4.2-H[...,1]/q['k'])/(4.2-q['y0'])*s-.5
        a1=cv2.GaussianBlur(q['a'],(0,0),1.2);a2=cv2.GaussianBlur(q['a'],(0,0),7);g=lambda a:cv2.remap(a,u.astype(np.float32),w.astype(np.float32),cv2.INTER_LINEAR,borderValue=0);b=np.clip(t/2.2,0,1);v*=1-(g(a1)*(1-b)+g(a2)*b)*np.clip((t-.015)/.02,0,1)
    dark=(1-v)*lit;return x*(1-dark[...,None]*(1-R))
def card(x,q,cam,D,dist,ev,w,h):
    eye=cam[1][:3,3];s=q['a'].shape[0];c=[(-1.8,4.2),(1.8,4.2),(1.8,q['y0']),(-1.8,q['y0'])];W=np.array([q['p']+q['x']*a*q['k']+np.array([0,b*q['k'],0]) for a,b in c]);U,z=project(cam,W,w,h)
    if z.min()<.1:return x
    size=max(np.linalg.norm(U[0]-U[1]),np.linalg.norm(U[1]-U[2]));m=int(np.clip(size*1.15,64,s));pm=np.dstack([q['rgb']*q['a'][...,None],q['a']]);pm=cv2.resize(pm,(m,m),interpolation=cv2.INTER_AREA) if m<s else pm
    Hm=cv2.getPerspectiveTransform(np.array([[-.5,-.5],[m-.5,-.5],[m-.5,m-.5],[-.5,m-.5]],np.float32),U.astype(np.float32));r=cv2.warpPerspective(pm,Hm,(w,h),flags=cv2.INTER_LINEAR);t=((q['p']-eye)@q['z'])/(D@q['z']);v=cv2.GaussianBlur((t<dist+.012).astype(np.float32),(0,0),.55);return x*(1-(r[...,3]*v)[...,None])+r[...,:3]*2**ev*v[...,None]
def grade(x,Z,CARD,hi=.45,con=.24,seed=1):
    h,w=x.shape[:2];g=np.log2(np.maximum(x@np.array([.2126,.7152,.0722]),1e-4)).clip(-8,3);R=2*(w//90)+1;u=lambda q:cv2.blur(q,(R,R),borderType=cv2.BORDER_REPLICATE);mg=u(g);A=u(g*g)-mg*mg;A=A/(A+.12);B=u(mg*(1-A));base=u(A)*g+B;ov=np.maximum(base-np.log2(.36),0);ov=ov*ov/(ov+.35);ov=ov*(1-.2*CARD);x=x*(2**(-hi*ov))[...,None]
    yy,xx=np.mgrid[0:h,0:w];q=((xx/w-.5)**2+((yy/h-.5)*h/w)**2)*4;x=x*(1/(1+.13*q)**2)[...,None];mn=x.min(-1);x=x-.6*np.where(mn<.08,mn-6.25*mn*mn,.04)[...,None];pk=np.maximum(x.max(-1),1e-6);S=.76;D=1-S;n_=1-D*D/(pk+D-S);k=np.where(pk<S,1,n_/pk)[...,None];y=x*k;g_=np.where(pk<S,0,1-1/(.15*(pk-n_)+1))[...,None];y=np.clip(y*(1-g_)+n_[...,None]*g_,0,1);y=np.where(y<=.0031308,y*12.92,1.055*np.maximum(y,1e-9)**(1/2.4)-.055);return np.clip(y*(1-con)+(y*y*(3-2*y))*con,0,1)
LIGHT=json.load(open(FD+'light.json')) if os.path.exists(FD+'light.json') else None
if __name__=='__main__' and sys.argv[1]=='fit':fit(P0+'pt/out/b2/')
