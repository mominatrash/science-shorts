import numpy as np
from PIL import Image
from scipy import ndimage as nd
N=2048;r=np.random.default_rng(3);yy,xx=np.mgrid[0:N,0:N].astype(np.float32);R=16;C=14;ch=N/R;cw=N/C # slates, tile 2.6 m
j=(yy/ch).astype(int);X=xx+(j%2)*cw/2;i=(X/cw).astype(int)%C;u=X%cw;v=yy%ch;T=r.normal(0,1,(R,C));H=r.uniform(0,1,(R,C));f=lambda b,lo,s:(lambda x:(x-x.mean())/x.std())(np.fft.ifft2(np.fft.fft2(np.random.default_rng(s).standard_normal((N,N)))*(lambda k:np.where(k<lo,0,np.maximum(k,1)**(-b/2)))(np.hypot(*np.meshgrid(np.fft.fftfreq(N)*N,np.fft.fftfreq(N)*N)))).real)
n1=f(1.6,6,1);e=np.minimum(u,cw-u)+n1;low=ch-v+1.5*n1;gap=np.clip(e/5,0,1);h=(v/ch)*7*1.0;h=np.where(low<3,-5,h)*gap+n1*.5+T[j,i]*.8
t=(.62+.07*T[j,i]+.045*n1)[...,None]*np.dstack([1+.05*(H[j,i]-.5),np.ones((N,N)),1+.10*(H[j,i]-.3)]);t*=(.35+.65*gap)[...,None];t*=(1-.55*np.exp(-(v/7)**2))[...,None];g=np.clip(t,.02,.98);g=np.where(g<=.0031308,g*12.92,1.055*g**(1/2.4)-.055)
Image.fromarray((g*255).astype(np.uint8)).save('pub/tex/slate_d.png');h=nd.gaussian_filter(h,.9,mode='wrap');dx=(np.roll(h,-1,1)-np.roll(h,1,1))*.4;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*.4;n=np.dstack([-dx,dy,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True);Image.fromarray(((n*.5+.5)*255).astype(np.uint8)).save('pub/tex/slate_n.png')
