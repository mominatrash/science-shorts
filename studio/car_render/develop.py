import numpy as np,sys,json,ctypes
from PIL import Image
from scipy import ndimage as nd
import oidn
from oidn.capi import RawFunctions as F
q_=lambda f,v:sys.argv[sys.argv.index(f)+1] if f in sys.argv else v
d=sys.argv[1];o=json.load(open(d+'/conf.json'));w,h=o['w'],o['h'];ev=float(sys.argv[2]) if len(sys.argv)>2 else 0
c=np.fromfile(d+'/hdr',np.float32).reshape(h,w,4)[::-1,:,:3].copy();c=np.nan_to_num(c,posinf=100);c=np.clip(c,0,200)
a=np.clip(np.fromfile(d+'/aux.alb',np.float16).reshape(h,w,4)[::-1,:,:3].astype(np.float32),0,1).copy()
n=np.fromfile(d+'/aux.nrm',np.float16).reshape(h,w,4)[::-1,:,:3].astype(np.float32).copy()
def denoise(c,a,n):
    c,a,n=(np.ascontiguousarray(q,np.float32) for q in(c,a,n));h,w=c.shape[:2]
    D=oidn.NewDevice();oidn.CommitDevice(D);f=oidn.NewFilter(D,'RT');r=np.zeros_like(c)
    for k,x in(('color',c),('albedo',a),('normal',n),('output',r)):oidn.SetSharedFilterImage(f,k,x,oidn.FORMAT_FLOAT3,w,h)
    L=ctypes.CDLL(oidn.__path__[0]+'/lib.linux.x64/libOpenImageDenoise.so.1.4.3');L.oidnSetFilter1b.argtypes=[ctypes.c_void_p,ctypes.c_char_p,ctypes.c_bool];L.oidnSetFilter1b(f,b'hdr',True)
    oidn.CommitFilter(f);oidn.ExecuteFilter(f);return np.maximum(r,0)
if '--raw' not in sys.argv:
    r=denoise(c,a,n)
    if '--keep' in sys.argv:k=float(sys.argv[sys.argv.index('--keep')+1]);r=r*(1-k)+c*k
    if '--paint' in sys.argv: # the flakes are finer than the samples resolve: even out the lacquer (self-guided filter in log light, inside the painted area only), highlights keep their edges
        k=float(sys.argv[sys.argv.index('--paint')+1]);H=lambda q:(q[::2,::2]+q[1::2,::2]+q[::2,1::2]+q[1::2,1::2])/4
        m=nd.binary_erosion((a[...,0]>.3)&(a[...,1]<.03),iterations=4);W=np.clip(nd.gaussian_filter(m.astype(np.float32),2)*2-1,0,1)
        s=np.log(np.dstack([nd.zoom(q,2,order=1) for q in np.moveaxis(denoise(H(c),H(a),H(n)),2,0)])+.01);g=s@np.array([.4,.3,.3],np.float32);M=m.astype(np.float32)
        for R,e in((9,.16),(19,.10)):
            u=lambda q:nd.uniform_filter(nd.uniform_filter(q*M,R),R)/np.maximum(nd.uniform_filter(nd.uniform_filter(M,R),R),1e-3)
            mg=u(g);vg=np.maximum(u(g*g)-mg*mg,0);out=[]
            for i in range(3):p=s[...,i];mp=u(p);A=(u(g*p)-mg*mp)/(vg+e*e);b=mp-A*mg;out.append(u(A)*g+u(b))
            s=np.dstack(out).astype(np.float32);g=s@np.array([.4,.3,.3],np.float32)
        W=(W*k)[...,None];r=r*(1-W)+(np.exp(s)-.01)*W
    c=np.maximum(r,0)
x=c*2**ev
if '--sky' in sys.argv: # the far sky at the picture's own resolution, and the air between here and there
    sys.path.insert(0,'.');import sky_painted as skyb;C=json.load(open(d+'/cam.json'));Pi=np.array(C['p']).reshape(4,4).T;Mw=np.array(C['m']).reshape(4,4).T;yy,xx=np.mgrid[0:h,0:w].astype(np.float32);q=np.stack([(xx+.5)/w*2-1,1-(yy+.5)/h*2,np.ones_like(xx),np.ones_like(xx)],-1)@Pi.T;q=q[...,:3]/q[...,3:];D=q@Mw[:3,:3].T;D/=np.linalg.norm(D,axis=-1,keepdims=True)
    cov=np.clip(np.fromfile(d+'/aux.alb',np.float16).reshape(h,w,4)[::-1,:,3].astype(np.float32),0,1);Z=np.fromfile(d+'/aux.nrm',np.float16).reshape(h,w,4)[::-1,:,3].astype(np.float32);CARD=Z<0;Z=np.abs(Z);Z=np.where(np.isfinite(Z),Z,6e4)/np.maximum(cov,.25)
    hz=(1-np.exp(-np.maximum(Z-60,0)/1500))*cov;hz=np.where(cov>.05,hz,0)[...,None];x=x*(1-hz)+hz*skyb.lin(np.array([.95,.86,.76]))
    B=sys.argv[sys.argv.index('--sky')+1]=='B';E=np.load('pub/'+('skyb.npy' if B else 'sky.npy'));u=(np.arctan2(D[...,2],D[...,0])/(2*np.pi)+.5)*4096-.5;v=(.5-np.arcsin(D[...,1])/np.pi)*2048-.5;s_=lambda o:np.stack([nd.map_coordinates(E[...,k],[v,u%4096],order=o,mode='nearest') for k in range(3)],-1)
    low=s_(1);hi=skyb.radiance(D,ev,2).astype(np.float32) if B else np.maximum(s_(3),0)/1.25;x+=(1-cov)[...,None]*(hi-low)*2**ev
if '--hi' in sys.argv: # only what is too strong comes down: the exposure of the bright areas, their own detail stays (edge-aware base in log light)
    k=float(sys.argv[sys.argv.index('--hi')+1]);g=np.log2(np.maximum(x@np.array([.2126,.7152,.0722]),1e-4)).clip(-8,3);R=2*(w//90)+1;u=lambda q:nd.uniform_filter(q,R,mode='nearest');mg=u(g);A=u(g*g)-mg*mg;A=A/(A+.12);B_=u(mg*(1-A));base=u(A)*g+B_
    t=np.log2(.36);ov=np.maximum(base-t,0);ov=ov*ov/(ov+.35);ov=np.where(CARD,ov*.55,ov) if '--sky' in sys.argv else ov;x=x*(2**(-k*ov))[...,None]
# lens: glow + vignette
g=sum(np.dstack([nd.gaussian_filter(np.minimum(x[...,i],30),w*s) for i in range(3)])*k for s,k in((.0016,.035),(.008,.018),(.03,.010)));x=x*.94+g if '--clean' not in sys.argv else x
yy,xx=np.mgrid[0:h,0:w];q=((xx/w-.5)**2+((yy/h-.5)*h/w)**2)*4;x*=(1/(1+(.16 if '--clean' not in sys.argv else .13)*q)**2)[...,None]
# tone curve
if '--clean' in sys.argv: # colours stay what they are up to 0.76, only the highlights roll off (Khronos PBR Neutral), then a gentle S and saturation in display space
    mn=x.min(-1);x=x-.6*np.where(mn<.08,mn-6.25*mn*mn,.04)[...,None];pk=np.maximum(x.max(-1),1e-6);S=.76;D=1-S;np_=1-D*D/(pk+D-S);k=np.where(pk<S,1,np_/pk)[...,None];y=x*k;g_=1-1/(.15*(pk-np_)+1);g_=np.where(pk<S,0,g_)[...,None];y=y*(1-g_)+np_[...,None]*g_;y=np.clip(y,0,1);y=np.where(y<=.0031308,y*12.92,1.055*np.maximum(y,1e-9)**(1/2.4)-.055)
    q=lambda f,v:float(sys.argv[sys.argv.index(f)+1]) if f in sys.argv else v
    c_=q('--con',.25);y=y*(1-c_)+(y*y*(3-2*y))*c_;L=(y@np.array([.2126,.7152,.0722]))[...,None];y=np.clip(L+(y-L)*q('--clean',1.15),0,1)
elif '--aces' in sys.argv:
    A=np.array([[.59719,.35458,.04823],[.076,.90834,.01566],[.0284,.13383,.83777]]);B=np.array([[1.60475,-.53108,-.07367],[-.10208,1.10813,-.00605],[-.00327,-.07276,1.07602]])
    v=(x*1.0)@A.T;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);y=np.clip(v@B.T,0,1)
    k=float(sys.argv[sys.argv.index('--aces')+1]);L=(y@np.array([.2126,.7152,.0722]))[...,None];y=np.clip(L+(y-L)*k,0,1);y=np.where(y<=.0031308,y*12.92,1.055*np.maximum(y,1e-9)**(1/2.4)-.055)
else:
  # AgX
  I=np.array([[.842479062253094,.0784335999999992,.0792237451477643],[.0423282422610123,.878468636469772,.0791661274605434],[.0423756549057051,.0784336,.879142973793104]]);O=np.linalg.inv(I)
  y=np.clip((np.log2(np.maximum(x@I.T,1e-10))+12.47393)/(4.026069+12.47393),0,1)
  y=15.5*y**6-40.14*y**5+31.96*y**4-6.868*y**3+.4298*y**2+.1191*y-.00232
  l=(y@np.array([.2126,.7152,.0722]))[...,None];pw,sa=1.32,1.32;y=np.maximum(y,0)**pw;l=np.maximum(l,0)**pw;y=l+sa*(y-l)
  y=np.clip(y@O.T,0,1) # already display encoded (2.2)
if '--sky' in sys.argv: # the painted people keep the colours they were painted in: the street's light tints them by a quarter
    al=np.fromfile(d+'/aux.alb',np.float16).reshape(h,w,4)[::-1,:,:3].astype(np.float32)/.78;al=np.clip(al,0,1);al=np.where(al<=.0031308,al*12.92,1.055*np.maximum(al,1e-9)**(1/2.4)-.055);K=nd.gaussian_filter(nd.binary_erosion(CARD,iterations=1+w//900).astype(np.float32),.6)[...,None]*float(q_('--card',0));y=y*(1-K)+al*K
gr=np.random.default_rng(1).standard_normal((h,w,1));gr=nd.gaussian_filter(gr,(.5,.5,0));y=y+gr*(.006 if '--clean' not in sys.argv else .0025)*(1-.6*y)
Image.fromarray((np.clip(y,0,1)*255+.5).astype(np.uint8)).save(d+'/'+(sys.argv[sys.argv.index('--o')+1] if '--o' in sys.argv else 'out.png'));print(c.mean(),x.max())
