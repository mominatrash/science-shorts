"""The second sky: deep azure that pales towards the horizon, long feathered streaks of cloud with bright cores. Own procedural sky; look(D) = display colour (0..1 sRGB) for unit directions D."""
import numpy as np
from numpy.random import default_rng
_g=default_rng(12).standard_normal((512,512)).astype(np.float32)
def vn(x,y,s=0):
    x=x+s*37.7;y=y+s*91.3;i=np.floor(x).astype(np.int32);j=np.floor(y).astype(np.int32);u=(x-i).astype(np.float32);v=(y-j).astype(np.float32);u=u*u*u*(u*(6*u-15)+10);v=v*v*v*(v*(6*v-15)+10);a=lambda p,q:_g[(j+q)&511,(i+p)&511]
    return (a(0,0)*(1-u)+a(1,0)*u)*(1-v)+(a(0,1)*(1-u)+a(1,1)*u)*v
def fbm(x,y,o,s=0,g=.5):
    r=0;k=1;t=0;c,n=np.cos(.6),np.sin(.6)
    for q in range(o):r=r+k*vn(x,y,s+q);t+=k*k;k*=g;x,y=2.03*(c*x-n*y),2.03*(n*x+c*y)
    return r/np.sqrt(t)
SEED=21
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def look(D,det=0):
    e=np.degrees(np.arcsin(np.clip(D[...,1],-1,1)));az=np.degrees(np.arctan2(D[...,0],-D[...,2]));E=np.maximum(e,0)
    st=np.array([0,3,8,15,24,36,60,90.]);C=np.array([[255,226,186],[250,226,198],[206,217,218],[140,190,224],[92,158,214],[70,132,196],[54,108,172],[46,96,158]],float)/255
    c=np.stack([np.interp(E,st,C[:,k]) for k in range(3)],-1).astype(np.float32)
    # a cloud sheet overhead, seen in perspective, with the wind running up to the right
    w=1/np.maximum(np.sin(np.radians(E))+.10,.03);X=np.sin(np.radians(az))*np.cos(np.radians(E))*w*5.2;Z=np.cos(np.radians(az))*np.cos(np.radians(E))*w*2.6
    a=.30;x=np.cos(a)*X+np.sin(a)*Z;y=-np.sin(a)*X+np.cos(a)*Z
    wx=fbm(x*.55,y*.55,4,5);wy=fbm(x*.55,y*.55,4,9);x1=x+.20*wx;y1=y+.15*wy
    big=fbm(x1*.55,y1*.80,3,SEED);fl=fbm(x1*1.15,y1*2.7,6+det,31,.60);tex=fbm(x1*4.4+.25*fl,y1*8.5,5+det,41,.55)
    d=big*.85+fl*.55;m=S(.22,1.65,d+.22*tex);m=m*S(.2,4,e)
    core=S(.75,1.9,d+.22*tex)
    veil=S(0,2,e)*S(.0,1.8,fbm(x1*.4+3,y1*1.6,5,61))*.20*S(2,18,E)
    lit=S(-1.2,1.3,fbm(x1*1.15-.08,y1*2.7-.20,6+det,31,.60)-fl+.35*tex);cl=np.array([.80,.79,.87])*(1-lit[...,None])+np.array([1.0,.955,.875])*lit[...,None]
    c=c+(np.array([.97,.90,.84])-c)*veil[...,None];al=np.clip(.80*m+.24*core,0,.985)[...,None];c=c*(1-al)+cl*al
    g=np.clip(-e/6,0,1)[...,None];return np.clip(c*(1-g)+np.array([.72,.64,.56])*g,0,1)
lin=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
def radiance(D,ev,det=0):return lin(look(D,det))/2**ev
if __name__=='__main__':
    import sys;from PIL import Image
    az,el,irr,ev=map(float,sys.argv[1:5]);h,w=2048,4096;yy,xx=np.mgrid[0:h,0:w];th=(xx+.5)/w*2*np.pi-np.pi;ph=np.pi/2-(yy+.5)/h*np.pi;D=np.stack([np.cos(ph)*np.cos(th),np.sin(ph),np.cos(ph)*np.sin(th)],-1)
    FILL=1.25;r=FILL*radiance(D,ev).astype(np.float32);A=np.arctan2(np.cos(np.radians(az)),np.sin(np.radians(az)));e=np.radians(el);s=np.array([np.cos(e)*np.cos(A),np.sin(e),np.cos(e)*np.sin(A)]);a=np.degrees(np.arccos(np.clip(D@s,-1,1)));disc=np.clip((.42-a)/.08,0,1);do=np.cos(ph)*(np.pi/h)*(2*np.pi/w);I=irr/(disc*do).sum();r+=(disc*I)[...,None]*np.array([1.36,.98,.56],np.float32)+(.9*np.exp(-a/2.2)+.3*np.exp(-a/9))[...,None]*np.array([1.15,.95,.65],np.float32)
    print('sky irradiance',((r@[.2126,.7152,.0722])*(a>1)*np.maximum(np.sin(ph),0)*do).sum());np.save('pub/skyb.npy',np.minimum(r,60));m=r.max(-1);ex=np.where(m>1e-20,np.ceil(np.log2(np.maximum(m,1e-20))),-128);ex=np.where(m>=2.0**ex,ex+1,ex);q=np.zeros((h,w,4),np.uint8);q[...,:3]=np.clip(r*(256*2.0**-ex)[...,None],0,255);q[...,3]=ex+128;q[:,:2]=np.where(q[:,:2]==2,3,q[:,:2]);open('pub/skyb.hdr','wb').write(b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 2048 +X 4096\n'+q.tobytes())
