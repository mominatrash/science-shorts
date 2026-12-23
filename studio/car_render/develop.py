import numpy as np,sys,json,ctypes
from PIL import Image
from scipy import ndimage as nd
import oidn
from oidn.capi import RawFunctions as F
d=sys.argv[1];o=json.load(open(d+'/conf.json'));w,h=o['w'],o['h'];ev=float(sys.argv[2]) if len(sys.argv)>2 else 0
c=np.fromfile(d+'/hdr',np.float32).reshape(h,w,4)[::-1,:,:3].copy();c=np.nan_to_num(c,posinf=100);c=np.clip(c,0,200)
a=np.clip(np.fromfile(d+'/aux.alb',np.float16).reshape(h,w,4)[::-1,:,:3].astype(np.float32),0,1).copy()
n=np.fromfile(d+'/aux.nrm',np.float16).reshape(h,w,4)[::-1,:,:3].astype(np.float32).copy()
if '--raw' not in sys.argv:
    D=oidn.NewDevice();oidn.CommitDevice(D);f=oidn.NewFilter(D,'RT');r=np.zeros_like(c)
    for k,x in(('color',c),('albedo',a),('normal',n),('output',r)):oidn.SetSharedFilterImage(f,k,x,oidn.FORMAT_FLOAT3,w,h)
    L=ctypes.CDLL(oidn.__path__[0]+'/lib.linux.x64/libOpenImageDenoise.so.1.4.3');L.oidnSetFilter1b.argtypes=[ctypes.c_void_p,ctypes.c_char_p,ctypes.c_bool];L.oidnSetFilter1b(f,b'hdr',True)
    oidn.CommitFilter(f);oidn.ExecuteFilter(f)
    if '--keep' in sys.argv:k=float(sys.argv[sys.argv.index('--keep')+1]);r=r*(1-k)+c*k
    c=np.maximum(r,0)
x=c*2**ev
# lens: glow + vignette
g=sum(np.dstack([nd.gaussian_filter(np.minimum(x[...,i],30),w*s) for i in range(3)])*k for s,k in((.0016,.035),(.008,.018),(.03,.010)));x=x*.94+g
yy,xx=np.mgrid[0:h,0:w];q=((xx/w-.5)**2+((yy/h-.5)*h/w)**2)*4;x*=(1/(1+.16*q)**2)[...,None]
# tone curve
if '--aces' in sys.argv:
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
gr=np.random.default_rng(1).standard_normal((h,w,1));gr=nd.gaussian_filter(gr,(.5,.5,0));y=y+gr*.006*(1-.6*y)
Image.fromarray((np.clip(y,0,1)*255+.5).astype(np.uint8)).save(d+'/'+(sys.argv[sys.argv.index('--o')+1] if '--o' in sys.argv else 'out.png'));print(c.mean(),x.max())
