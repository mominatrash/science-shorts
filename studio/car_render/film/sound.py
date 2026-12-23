# five seconds of sound, every cue on its frame: street, pencil, paper, horn, gasp-hops, coins of birds taking off
import numpy as np,subprocess,json
SR=48000;L=8.4;n=int(SR*L);P='/home/user/science-shorts/studio/public/'
def rd(f,a=0,d=None):
    c=['ffmpeg','-v','error','-ss',str(a),'-i',P+f]+(['-t',str(d)] if d else [])+['-f','f32le','-ac','2','-ar',str(SR),'-'];return np.frombuffer(subprocess.run(c,capture_output=True,check=True).stdout,np.float32).reshape(-1,2).copy()
o=np.zeros((n,2),np.float32)
def put(x,t,g,pan=0,fade=.01):
    x=x*g;k=int(fade*SR);x[:k]*=np.linspace(0,1,k)[:,None];x[-k:]*=np.linspace(1,0,k)[:,None];x=x*np.array([1-max(0,pan),1+min(0,pan)]);i=int(t*SR);m=min(len(x),n-i);o[i:i+m]+=x[:m]
nr=lambda x:x/max(1e-6,np.abs(x).max())
s=nr(rd('ep33_crumple/sfx/street_amb.mp3'));k_=int(.4*SR);x_=np.linspace(0,1,k_)[:,None];s=np.concatenate([s[:-k_],s[-k_:]*(1-x_)+s[:k_]*x_,s[k_:]])[:n];put(s,0,.10,fade=.15)
put(nr(rd('ep30_carrot/sfx/pigeons.mp3',20,8.3)),0,.07,.4,.2)
# pencil on paper: short band-passed strokes at the drawing's own scribble rate
r=np.random.default_rng(3)
for k in [*range(1,13),*range(16,18)]:
    m=int(.085*SR);e=np.sin(np.linspace(0,np.pi,m))**1.5;x=r.normal(size=m);X=np.fft.rfft(x);f=np.fft.rfftfreq(m,1/SR);X*=np.exp(-((f-(3600+500*(k%2)))/1500)**2);x=np.fft.irfft(X,m);x=nr(x)*e;put(np.stack([x,x],1).astype(np.float32),.03+k*.1163,.12,-.45,.004)
put(nr(rd('ep30_carrot/sfx/page.mp3',0,.5)),2.27,.42,-.3)
for t,g,p in((1.05,.13,-.3),(2.62,.17,.1),(4.02,.22,0),(4.80,.17,.3),(5.62,.16,-.2),(6.52,.13,-.3),(7.50,.11,.2)):put(nr(rd('ep34_bridge/whoosh.mp3',0,.6)),t,g,p,.03)
def horn(d):
    # two reeds a third apart, as car horns are, with the bark of the metal cone
    m=int(d*SR);t=np.arange(m)/SR;x=0
    for f0,g in((415,1),(523,.85)):
        for h in range(1,15):x=x+g*np.sin(2*np.pi*f0*h*t*(1+.0012*np.sin(2*np.pi*5*t))+h*.7)/h**.75*np.exp(-((f0*h-2100)/2300)**2)
    e=np.minimum(1,t/.012)*np.minimum(1,(d-t)/.03);x=np.tanh(nr(x)*1.7)*e;y=np.stack([x,x],1);return y.astype(np.float32)
for t,d in((4.0,.14),(4.24,.28)):
    h=horn(d);put(h,t,.50,.05);
    for dl,g,p in((.071,.10,-.6),(.127,.07,.5),(.21,.035,-.2)):put(horn(d),t+dl,g,p) # the street answers
def boing(f0,f1,d):
    m=int(d*SR);t=np.arange(m)/SR;f=f0+(f1-f0)*(t/d)**.6;x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*9);return np.stack([x,x],1).astype(np.float32)
for i,(p,f) in enumerate(((-.1,330),(-.3,420),(-.6,250),(.6,290))):put(boing(f,f*2.1,.24),4.06+i*.012,.13,p)
def thud(d=.11):
    m=int(d*SR);t=np.arange(m)/SR;x=np.sin(2*np.pi*(95*np.exp(-t*14)+50)*t)*np.exp(-t*34)+r.normal(size=m)*np.exp(-t*90)*.22;return np.stack([x,x],1).astype(np.float32)
for i,p in enumerate((-.1,-.3,-.6,.6)):put(thud(),4.49+i*.013,.26,p)
# wings: birds startled by the horn
for k in range(9):
    m=int(.07*SR);x=r.normal(size=m)*np.sin(np.linspace(0,np.pi,m))**2;x=np.convolve(x,np.ones(18)/18,'same');put(np.stack([x,x],1).astype(np.float32),4.45+k*.085,.35*(1-k/11),.5)
def crunch():
    m=int(.16*SR);x=np.zeros(m)
    for _ in range(26):
        i=int(r.beta(1.4,3)*m*.8);l=int(r.uniform(.002,.007)*SR);b=r.normal(size=l)*np.exp(-np.linspace(0,5,l))*r.uniform(.3,1);x[i:i+l]+=b[:max(0,m-i)]
    return np.stack([x,x],1).astype(np.float32)
for t in(.66,7.36):put(nr(crunch()),t,.20,.25)
for a in(.95,1.27,1.6,7.62,7.94):put(nr(crunch()),a,.05,.25)
def pop(f0=520,d=.07):
    m=int(d*SR);t=np.arange(m)/SR;x=np.sin(2*np.pi*(f0*t+f0*6*t*t))*np.exp(-t*55);return np.stack([x,x],1).astype(np.float32)
put(thud(.08),4.78,.13,-.5);put(pop(340),5.20,.10,.3);put(pop(420),5.46,.14,.3);put(pop(620),6.08,.09,-.3);put(pop(700),6.4,.12,-.2);put(pop(760),6.5,.10,0);put(pop(480),6.93,.20,-.4)
for k in range(10):put(boing(150+8*(k%2),120,.05),4.8+k*.045,.05,-.3) # knees
pk=np.abs(o).max();o=np.tanh(o*1.0);raw='film/mix.f32';o.astype(np.float32).tofile(raw)
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i',raw,'-af','alimiter=limit=.85','-c:a','pcm_s24le','film/mix.wav'],check=True);print('peak before',round(float(pk),2))
subprocess.run("ffmpeg -hide_banner -i film/mix.wav -af ebur128=peak=true -f null - 2>&1 | tail -12 | grep -E 'I:|Peak:'",shell=True)
