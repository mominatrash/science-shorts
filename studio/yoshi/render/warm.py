import cv2,numpy as np,sys
x=cv2.imread(sys.argv[1]).astype(np.float32)[...,::-1]/255
h,w=x.shape[:2];l=x**2.2
L=(l@np.array([.2126,.7152,.0722],np.float32))[...,None]
y=l*np.array([1.16,.86,.56],np.float32)
y=y*(L/((y@np.array([.2126,.7152,.0722],np.float32))[...,None]+1e-5)).clip(0,1.08)   # as bright as before
yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
g=np.exp(-(((xx/w-.12)/.75)**2+((yy/h-.12)/.6)**2))[...,None]
glow=cv2.GaussianBlur(np.maximum(y-.45,0),(0,0),28)
y=y*(1+.06*g)+glow*np.array([.14,.06,.015],np.float32)+g*np.array([.016,.006,.001],np.float32)
p=y.max(-1,keepdims=True);t=np.where(p>.7,.7+.24*(1-np.exp(-(p-.7)/.24)),p);y=y*t/(p+1e-6)
o=np.clip(y,0,1)**(1/2.2)
cv2.imwrite(sys.argv[2],(o[...,::-1]*255).round().astype(np.uint8))
