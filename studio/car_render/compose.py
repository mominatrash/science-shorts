"""compose.py PHOTO REFLECTION(png of the glassOnly render) PASSES_DIR OUT: the photo's own pixels, unretouched, onto the passes of src/CarShot.tsx (p_world, p_bare, p_car, p_glass, p_title)."""
import sys,json,numpy as np
from PIL import Image
from scipy import ndimage as nd
ph,rf,D,out=sys.argv[1:5];S,AX,AY,CR=.56,1060,2478,(.45,.31,.35)
im=lambda n,m='RGB':np.asarray(Image.open(f'{D}/p_{n}.png').convert(m),np.float32)/255
A,B,M,G=im('world'),im('bare'),im('car')[...,:1],im('glass')[...,:1];H,W=A.shape[:2]
P0=Image.open(ph).convert('RGB');pw,p_h=P0.size;pad,top=200,3600
def place(img):
    q=Image.new('RGB',(pw+2*pad,p_h+2*top));q.paste(img,(pad,top));x0=pw/2-AX/S+pad;y0=p_h/2-AY/S+top
    b=(x0,y0,x0+W/S,y0+H/S);assert min(b)>=0 and b[2]<=q.width and b[3]<=q.height,(b,q.size)
    return np.asarray(q.resize((W,H),Image.LANCZOS,box=b),np.float32)/255
P=place(P0);r=np.asarray(Image.open(rf).convert('RGB'));r=Image.fromarray(np.dstack([nd.median_filter(r[...,i],7) for i in range(3)]));R0=Image.new('RGB',(pw,p_h));R0.paste(r,(round(CR[0]*pw-r.width/2),round(CR[1]*p_h-r.height/2)));R=place(R0)
# round the car: no ink line, but keep the contact shade that the stand-in throws on the street
m=M[...,0]>.02;ring=nd.binary_dilation(m,iterations=7)&~m;w=(~(ring|m)).astype(np.float32);g=lambda q:nd.gaussian_filter(q*w,14)
k=np.clip(g(A.mean(2))/np.maximum(g(B.mean(2)),1e-4),.25,1.05);t=nd.gaussian_filter(nd.binary_dilation(m,iterations=7).astype(np.float32),1.2)[...,None]
C=A*(1-t)+B*k[...,None]*t
# where it stands: the street darkens towards the tyres and the sills
core=M[...,0]>.98;d,ix=nd.distance_transform_edt(~core,return_indices=True);yy=np.arange(H)[:,None];under=np.clip((yy-ix[0])/np.maximum(d,1),0,1)*(yy>2560)*(~core)
o=(~core).astype(np.float32);sh=(.62*np.exp(-d/9)+.34*np.exp(-d/42))*under**.5;sh=nd.gaussian_filter(sh*o,6)/np.maximum(nd.gaussian_filter(o,6),1e-3)
C=C*(1-sh)[...,None]
C=C*(1-G)+(1-(1-C*.86)*(1-R))*G # seen through its glass
C=C*(1-M)+P*M
T=np.asarray(Image.open(f'{D}/p_title.png').convert('RGBA'),np.float32)/255;C=C*(1-T[...,3:])+T[...,:3]*T[...,3:]
Image.fromarray((np.clip(C,0,1)*255+.5).astype(np.uint8)).save(out)
v=M[...,0]>.999;print('car pixels',int(v.sum()),'largest difference from the photo',float(np.abs(C-P)[v].max()*255))
