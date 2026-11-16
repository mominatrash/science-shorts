import numpy as np, scipy.io.wavfile as w, scipy.signal as s, sys
sr=48000; rng=np.random.default_rng(3)
vo=w.read(sys.argv[1])[1].astype(np.float32)/32768
dur=81.5; N=int(dur*sr); out=np.zeros(N,np.float32)
def hp(x,f): b,a=s.butter(2,f/(sr/2),'high'); return s.lfilter(b,a,x)
def lp(x,f): b,a=s.butter(2,f/(sr/2),'low'); return s.lfilter(b,a,x)
def env(n,dec): return np.exp(-np.arange(n)/sr/dec)
def crack():
    L=int(.5*sr); x=np.zeros(L)
    for k in range(9):
        o=int(rng.uniform(0,.16)*sr); n=int(.03*sr)
        x[o:o+n]+=hp(rng.standard_normal(n),1500)*env(n,.004)*rng.uniform(.4,1)
    tail=int(.35*sr); x[:tail]+=hp(rng.standard_normal(tail),2500)*env(tail,.06)*.15
    return x
def boom():
    L=int(1.6*sr); t=np.arange(L)/sr
    f=55*np.exp(-t*.6); ph=2*np.pi*np.cumsum(f)/sr
    return (np.sin(ph)*env(L,.45)+lp(rng.standard_normal(L),300)*env(L,.25)*.6)
def snap():
    L=int(.25*sr); x=hp(rng.standard_normal(L),2000)*env(L,.012)
    x[:200]+=np.linspace(1,0,200); return x
def put(t,x,db):
    x=x/np.max(np.abs(x))*10**(db/20); i=int(t*sr); n=min(len(x),N-i); out[i:i+n]+=x[:n]
put(3.62,crack(),-21); put(17.9,boom(),-20); put(32.53,crack(),-19); put(65.19,snap(),-24)
mix=out.copy(); mix[:len(vo)]+=vo[:N]
mix=np.clip(mix,-.98,.98)
w.write(sys.argv[2],sr,(mix*32767).astype(np.int16))
print('peak',np.max(np.abs(mix)))
