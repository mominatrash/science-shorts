# the photographed sky with its sun moved: python sky.py AZ(deg from +z towards +x) ELEV IRR
import numpy as np,sys
from scipy import ndimage as nd
az,el,irr=map(float,sys.argv[1:4]);b=open('/home/user/science-shorts/studio/public/ep34_bridge/ph/kloofendal_48d_partly_cloudy_puresky/kloofendal_48d_partly_cloudy_puresky_4k.hdr','rb').read();i=b.index(b'\n\n')+2;p=b.index(b'\n',i)+1;d=np.frombuffer(b,np.uint8);h,w=2048,4096;out=np.zeros((h,w,4),np.uint8)
for y in range(h):
    p+=4
    for c in range(4):
        x=0
        while x<w:
            n=int(d[p]);p+=1
            if n>128:out[y,x:x+n-128,c]=d[p];p+=1;x+=n-128
            else:out[y,x:x+n,c]=d[p:p+n];p+=n;x+=n
r=out[...,:3].astype(np.float32)*(2.0**(out[...,3:].astype(int)-136)).astype(np.float32)
yy,xx=np.mgrid[0:h,0:w];th=(xx+.5)/w*2*np.pi-np.pi;ph=np.pi/2-(yy+.5)/h*np.pi;D=np.stack([np.cos(ph)*np.cos(th),np.sin(ph),np.cos(ph)*np.sin(th)],-1).astype(np.float32)
s0=D[479,2437];a=np.degrees(np.arccos(np.clip(D@s0,-1,1)));ring=np.median(r[(a>5)&(a<6)],0);k=np.clip((5-a)/2.5,0,1)[...,None];r=r*(1-k)+np.minimum(r,ring)*k;r=np.minimum(r,6)
# mirrored (its bright side goes to the sun's side) and turned: its column U0 stands behind the car (the camera looks 3.8 degrees left of -z)
U0=float(sys.argv[4]);r=r[:,::-1];r=np.roll(r,int(round((np.arctan2(-1,-.0657)/(2*np.pi)+.5-(1-U0))*w)),1);A=np.arctan2(np.cos(np.radians(az)),np.sin(np.radians(az)))
h_=np.exp(-np.maximum(np.degrees(ph),0)/11)[...,None];r=r*(1-h_)*np.array([1.02,.98,.95],np.float32)*1.15+r*h_*np.array([1.30,1.03,.76],np.float32)*1.15;e=np.radians(el);s=np.array([np.cos(e)*np.cos(A),np.sin(e),np.cos(e)*np.sin(A)]);a=np.degrees(np.arccos(np.clip(D@s,-1,1)));disc=np.clip((.42-a)/.08,0,1);do=np.cos(ph)*(np.pi/h)*(2*np.pi/w);I=irr/(disc*do).sum();r+=(disc*I)[...,None]*np.array([1.36,.98,.56],np.float32)+(.9*np.exp(-a/2.2)+.35*np.exp(-a/9))[...,None]*np.array([1.15,.95,.65],np.float32)
print('disc radiance',I,'sky',((r@[.2126,.7152,.0722])*(a>1)*np.maximum(np.sin(ph),0)*do).sum())
np.save('pub/sky.npy',np.minimum(r,60).astype(np.float32));m=r.max(-1);ex=np.where(m>1e-20,np.ceil(np.log2(np.maximum(m,1e-20)))+0,-128);ex=np.where(m>=2.0**ex,ex+1,ex);q=np.zeros((h,w,4),np.uint8);q[...,:3]=np.clip(r*(256*2.0**-ex)[...,None],0,255);q[...,3]=ex+128;q[:,:2]=np.where(q[:,:2]==2,3,q[:,:2])
open('pub/sky.hdr','wb').write(b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 2048 +X 4096\n'+q.tobytes())
