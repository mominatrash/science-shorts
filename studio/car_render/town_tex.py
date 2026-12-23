import numpy as np
from PIL import Image
from scipy import ndimage as nd
N=2048;OUT='pub/tex/'
sv=lambda a,n:Image.fromarray(np.clip(a*255+.5,0,255).astype(np.uint8)).save(OUT+n)
def fft(beta,lo,hi,n=N,seed=0,an=1):
    f=np.fft.fftfreq(n)*n;fx,fy=np.meshgrid(f,f);k=np.hypot(fx*an,fy);k[0,0]=1;a=k**(-beta/2)*(k>=lo)*(k<=hi);x=np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).standard_normal((n,n)))*a).real;return (x-x.mean())/x.std()
g=lambda a,s:nd.gaussian_filter(a,s,mode='wrap');sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));enc=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
def nrm(h,s):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))/2*s;dy=(np.roll(h,-1,0)-np.roll(h,1,0))/2*s;n=np.dstack([-dx,dy,np.ones_like(h)]);return n/np.linalg.norm(n,axis=2,keepdims=True)*.5+.5
yy,xx=np.mgrid[0:N,0:N].astype(np.float32)
# brick, tile 2.78 m: 36 courses, 12 stretchers; grey-white, the wall colour multiplies it
R=36;C=12;wx=xx+2.2*fft(2,4,200,seed=1);wy=yy+1.8*fft(2,4,200,seed=2);ch=N/R;cw=N/C;j=np.floor(wy/ch).astype(int)%R;X=wx+(j%2)*cw/2;i=np.floor(X/cw).astype(int)%C;u=(X/cw)%1*cw;v=(wy/ch)%1*ch;e=np.minimum(np.minimum(u,cw-u),np.minimum(v,ch-v))+1.1*fft(1.2,60,600,seed=3);b=sm(e,3.6,6.4)
r=np.random.default_rng(4);T=r.normal(0,1,(R,C));D=r.uniform(0,1,(R,C));tone=(.70+.10*T[j,i]-.22*(D[j,i]>.88))[...,None]*np.array([1,1,1]);hu=r.normal(0,.05,(R,C))[j,i];tone=tone*np.dstack([1+hu,1-hu*.3,1-hu])
tone*=(1+.09*fft(1.4,20,900,seed=5)-.16*sm(fft(1.1,80,700,seed=6),1.4,2.4))[...,None];mort=np.array([.80,.74,.66])*(.86+.07*fft(1,60,900,seed=7))[...,None];c=mort*(1-b[...,None])+tone*b[...,None];c*=(1+.07*fft(2.4,1,14,seed=8))[...,None];c=c*(1-.18*sm(-fft(2,2,30,seed=9),.8,2))[...,None];sv(enc(np.clip(c,.02,.98)),'brick_d.png')
sv(nrm(g(b*(3.2+.7*T[j,i])+.35*fft(1.1,60,900,seed=10)*b+.5*fft(1,60,500,seed=11)*(1-b),.9),.75),'brick_n.png')
# painted boards, tile 2.38 m: 16 boards
B=16;bh=N/B;jb=np.floor(yy/bh).astype(int);t=(yy/bh)%1;gr=fft(1.5,4,900,seed=12,an=14);h=-t*6.+0;h=np.where(t>.965,-12,h)+.35*gr;c=.86+.035*r.normal(0,1,B)[jb]+.018*gr;c*=1-.55*np.exp(-((1-t)*bh/4.5)**2)-.10*np.exp(-(t*bh/6)**2);w=sm(fft(1.7,6,500,seed=13,an=6),1.7,2.5);c=np.repeat(np.clip(c,0,1)[...,None],3,2);c=c*(1-w[...,None]*.55)+np.array([.33,.29,.24])*w[...,None]*.55;c*=(1-.10*sm(fft(2.2,2,40,seed=14,an=.4),.4,2))[...,None];sv(enc(np.clip(c,.02,.98)),'clap_d.png');sv(nrm(g(h,.8),.8),'clap_n.png')
# harbour water, tile 9 m
w=np.zeros((N,N));
w=1.0*fft(2.6,5,40,seed=15)+.45*fft(2.4,24,160,seed=16)+.16*fft(2.2,120,700,seed=17);sv(nrm(w*3.2,1),'water_n.png')
# sailcloth, tile 3 m: seams, creases
s=(xx/N*6)%1;c=.80+.02*fft(1.6,2,300,seed=18);c-=.16*np.exp(-((np.minimum(s,1-s))*N/6/3)**2);c-=.10*sm(fft(2,2,60,seed=19),.9,2.2);sv(enc(np.dstack([c,c*.945,c*.83])),'sail_d.png')
