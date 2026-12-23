import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
rng=np.random.default_rng(7);N=2048
def fft(beta,lo=0,hi=1e9,n=N,seed=None):
    r=np.random.default_rng(seed if seed is not None else rng.integers(1e9))
    f=np.fft.fftfreq(n)*n;k=np.hypot(*np.meshgrid(f,f));k[0,0]=1
    a=k**(-beta/2)*(k>=lo)*(k<=hi)
    x=np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*a).real
    return (x-x.mean())/x.std()
def save(a,n):Image.fromarray(np.clip(a*255+.5,0,255).astype(np.uint8)).save('pub/tex/'+n)
def normal(h,s):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s/2;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s/2
    n=np.dstack([-dx,dy,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True);return n*.5+.5
sm=lambda x,a,b:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
# polished concrete floor, tile = 7 m
big=fft(2.6,1,40);mid=fft(2,8,300);fine=fft(.6,150);agg=fft(0,250,700)
v=.30+.045*big+.03*mid+.022*fine
v-= .07*sm(agg,1.7,2.6)
stain=sm(fft(2.4,1,60),.6,1.8);v*=1-.22*stain
col=np.dstack([v*1.0,v*.985,v*.955]);save(np.clip(col,.05,.8),'floor_d.jpg')
r=.27+.055*fft(2.2,2,120)+.035*mid+.10*stain+.02*fine
# scuffs
im=Image.new('L',(N,N),0);d=ImageDraw.Draw(im)
for _ in range(260):
    x,y=rng.integers(0,N,2);a=rng.uniform(0,np.pi);L=rng.exponential(110)+15;d.line([x,y,x+L*np.cos(a),y+L*np.sin(a)],fill=int(rng.uniform(40,150)),width=1)
sc=nd.gaussian_filter(np.asarray(im)/255.,.6,mode='wrap');r+=.25*sc
r=np.clip(r,.1,.75);save(np.dstack([np.ones_like(r),r,np.zeros_like(r)]),'floor_r.png')
save(normal(fft(2.6,3,60)*.9+fine*.06,.10),'floor_n.png')
# metallic flakes: random tilted cells (Voronoi-like by nearest seeds)
n=2048;m=150000
from scipy.spatial import cKDTree
p=rng.uniform(0,n,(m,2));t=cKDTree(p,boxsize=n);yy,xx=np.mgrid[0:n,0:n];_,i=t.query(np.stack([xx.ravel(),yy.ravel()],1),workers=4)
g=rng.normal(0,.33,(m,2));nx=g[i,0].reshape(n,n);ny=g[i,1].reshape(n,n);q=1/np.sqrt(1+nx**2+ny**2)
save(np.dstack([nx*q,ny*q,q])*.5+.5,'flake_n.png')
# orange peel (tile .6 m)
save(normal(fft(1.0,40,130),1.6),'peel_n.png')
# leather: cellular grain
m=26000;p=rng.uniform(0,n,(m,2));t=cKDTree(p,boxsize=n);dd,_=t.query(np.stack([xx.ravel(),yy.ravel()],1),k=2,workers=4);e=(dd[:,1]-dd[:,0]).reshape(n,n)
h=np.clip(nd.gaussian_filter(e,1,mode='wrap')/6,0,1);save(normal(h+.05*fine,2.2),'leather_n.png')
# carbon twill 2x2 (32 tows)
T=32;s=n//T;u=(xx//s);w=(yy//s);over=((u+w)%4<2);fx=(xx%s)/s-.5;fy=(yy%s)/s-.5
curve=np.where(over,fx,fy);lum=np.where(over,.050,.022)*(1-.5*np.abs(curve)*2)+.006*np.sin(np.where(over,xx,yy)*2*np.pi/ (s/10))
save(np.dstack([np.clip(lum,.004,1)**(1/2.2)]*3),'carbon_d.png')
sx=np.where(over,-curve*.9,0);sy=np.where(over,0,-curve*.9);q=1/np.sqrt(1+sx**2+sy**2);save(np.dstack([-sx*q,sy*q,q])*.5+.5,'carbon_n.png')
# tyre sidewall height: u = half circumference, v = radial (0 bead .. 1 shoulder)
import glob
fs=[f for f in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if 'Bold' in f and ('Dejavu' in f or 'DejaVuSans-' in f or 'LiberationSans-' in f)];print(fs[:4])
im=Image.new('L',(4096,1024),0);d=ImageDraw.Draw(im)
def txt(s,x,y,size,wd=1.0,fill=255):
    f=ImageFont.truetype(fs[0],size);b=d.textbbox((0,0),s,font=f);t=Image.new('L',(b[2]+10,b[3]+10),0);ImageDraw.Draw(t).text((0,0),s,font=f,fill=fill);t=t.resize((int(t.width*wd),t.height));im.paste(t,(x,y),t)
txt('GRAN TURISMO',160,330,250,.95);txt('235/35 ZR20  88Y',2300,400,150,.95)
txt('RADIAL TUBELESS   EXTRA LOAD   MAX PRESS 340 kPa',2300,590,58,1.0);txt('DOT 1482 R4X 3223',300,650,64)
a=nd.gaussian_filter(np.asarray(im)/255.,2.2)
y=np.arange(1024)[:,None]
for c in(180,205,230,840,865):a=np.maximum(a,np.exp(-((y-c)/5.)**2)*.7*np.ones((1,4096)))
rib=((np.arange(4096)//16)%2)[None]*((y>890)&(y<980))*.6;a=np.maximum(a,nd.gaussian_filter(rib,1.5))
a=np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).resize((n,n)),float)/255
# px: u .55 mm, v .035 mm -> slopes
H=a*1.0 # mm
dx=(np.roll(H,-1,1)-np.roll(H,1,1))/2/.55;dy=(np.roll(H,-1,0)-np.roll(H,1,0))/2/.035
dy=np.clip(dy,-1.2,1.2);dx=np.clip(dx,-1.2,1.2)
q=1/np.sqrt(1+dx**2+dy**2);save(np.dstack([-dx*q,dy*q,q])*.5+.5,'tyre_n.png')
# concrete wall neutral
w=np.asarray(Image.open('pub/tex/concrete_wall_008_diff_1k.jpg'),float)/255;g=w.mean(2,keepdims=True);save(g*np.array([1.,.985,.96])+ (w-g)*.15,'wall_d.jpg')
