# granite (tile 1 m), worn paint weathering for the tank, wood stays photographic
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
N=2048;R=np.random.default_rng(11);OUT='pub/tex/'
sv=lambda a,n:Image.fromarray(np.clip(a*255+.5,0,255).astype(np.uint8)).save(OUT+n)
def fft(beta,lo,hi,n=N,seed=0):
    f=np.fft.fftfreq(n)*n;k=np.hypot(*np.meshgrid(f,f));k[0,0]=1;a=k**(-beta/2)*(k>=lo)*(k<=hi);x=np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).standard_normal((n,n)))*a).real;return (x-x.mean())/x.std()
g=lambda a,s:nd.gaussian_filter(a,s,mode='wrap');sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
yy,xx=np.mgrid[0:N,0:N];Q=np.stack([xx.ravel(),yy.ravel()],1).astype(np.float32);wx=(Q+np.stack([fft(1.5,30,400,seed=1).ravel(),fft(1.5,30,400,seed=2).ravel()],1)*2.2)%N
def cells(m,k=1,seed=0):
    p=np.random.default_rng(seed).uniform(0,N,(m,2));d,i=cKDTree(p,boxsize=N).query(wx,k=k,workers=4);return d,i
_,i=cells(90000,seed=3);kind=R.uniform(0,1,90000);tone=R.normal(0,1,90000)
pal=np.array([[.60,.565,.51],[.44,.43,.415],[.33,.33,.33],[.075,.07,.068]]);ix=np.searchsorted([.44,.74,.88],kind);c=pal[ix]*(1+.10*tone[:,None]);col=c[i].reshape(N,N,3)
_,i2=cells(420000,seed=4);k2=R.uniform(0,1,420000);fine=(k2[i2]).reshape(N,N);col=col*(.86+.28*fine[...,None]);col=np.where((k2[i2].reshape(N,N)>.955)[...,None],col*.35,col)
col=np.dstack([g(col[...,q],.75) for q in range(3)])
stain=fft(2.2,2,60,seed=5);pit=sm(fft(.9,60,340,seed=6),1.35,2.3);pit2=sm(fft(1.4,14,90,seed=7),1.5,2.6);wear=sm(stain,-.2,1.4)
col*=(1+.11*stain)[...,None];col*=1-.55*pit[...,None];col*=(1-.38*pit2[...,None]*np.array([.85,1,1.15]));col=col*(1-.22*wear[...,None])+np.array([.36,.31,.24])*.22*wear[...,None]
col=np.clip(col,.02,.95);sv(np.where(col<=.0031308,col*12.92,1.055*col**(1/2.4)-.055),'granite_d.png')
mica=(ix[i]==3).reshape(N,N).astype(np.float32);h=(tone[i].reshape(N,N)*.10+fft(1.8,8,200,seed=8)*.55+fft(1.0,150,700,seed=9)*.14-1.5*g(pit,1)-2.6*g(pit2,2)-g(mica,.8)*.35);h=g(h,.6)
dx=(np.roll(h,-1,1)-np.roll(h,1,1))/2;dy=(np.roll(h,-1,0)-np.roll(h,1,0))/2;n=np.dstack([-dx*1.1,dy*1.1,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True);sv(n*.5+.5,'granite_n.png')
r=np.clip(.70+.05*fft(2,3,80,seed=10)+.16*pit+.12*pit2-.14*g(mica,.6)+.05*(fine-.5),.3,1);sv(np.dstack([np.ones_like(r),r,np.zeros_like(r)]),'granite_r.png')
# tank weather: R = multiply, G = rust amount, B = chalky fade; 3072 px = 17.7 m
n=3072;a=fft(2.4,2,300,n,21);s=np.random.default_rng(5);run=np.zeros((n,n),np.float32);pw=n/6.94;ph=n/6
for _ in range(1500):
    v=s.uniform()<.4;x=int((round(s.uniform(0,7))*pw+s.normal(0,16)) if v else s.uniform(0,n))%n;y=int(s.uniform(0,n) if v else round(s.uniform(0,5))*ph+s.uniform(-8,16));L=int(s.exponential(170)+30);w=s.uniform(.8,3.6);A=s.uniform(.15,1)**1.6
    y=max(y,0);yb=min(n,y+L);xs=np.arange(max(0,x-14),min(n,x+15));t=np.linspace(0,1,yb-y)[:,None];run[y:yb,xs]+=A*(1-t)**1.4*np.exp(-((xs-x)/(w*(1+.6*t)))**2/2)
run*=np.clip(.75+.35*fft(1.6,30,900,n,22),0,1.6);W=np.dstack([np.clip(.93+.045*a+.03*fft(1.2,60,900,n,23)-.10*sm(run,.05,.9),0,1),np.clip(run,0,1)*.8+.35*sm(fft(1.9,12,600,n,24),2.25,3),np.clip(.5+.2*fft(2.6,2,40,n,25),0,1)]);sv(W,'weather.png')
