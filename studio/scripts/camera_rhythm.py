"""The rhythm of a camera: how fast, how often, how long it rushes, settles and rests.

    python camera_rhythm.py OUT [OUT2 ...]     folders that every_frame.py wrote; several are parts of one video, in order

Speed is % of the picture's width per second, pan and zoom together. A move is fast above 45 for 4 frames, calm is below 14 for 10.
"""
import csv, sys, numpy as np
R = {}
for f in (d + '/frames.csv' for d in sys.argv[1:]):
    for k,r in enumerate(csv.DictReader(open(f))):
        if k==0 and int(r['frame']) : continue
        R[int(r['frame'])]=[float(r[c]) for c in 'dx dy zoom roll diff left cut'.split()]
n=max(R)+1; A=np.array([R.get(i,[0]*7) for i in range(n)])
pan=np.hypot(A[:,0],A[:,1]); v=np.hypot(pan,np.abs(A[:,2])*.6)
bad=(np.abs(A[:,2])>400)|(pan>900); v[bad]=np.nan
x=np.arange(n); ok=~np.isnan(v); v=np.interp(x,x[ok],v[ok])
m=np.array([np.median(v[max(0,i-1):i+2]) for i in x])   # 3-frame median
fps=30
def runs(b):
    o=[];s=None
    for i,q in enumerate(list(b)+[False]):
        if q and s is None: s=i
        if not q and s is not None: o.append((s,i)); s=None
    return o
print('frames',n,'speed %w/s p10 p50 p75 p90 p97',np.percentile(m,[10,50,75,90,97]).round(1))
for a,b in ((0,3),(3,12),(12,40),(40,100),(100,1e9)): print(f'  {a}-{b}: {((m>=a)&(m<b)).mean()*100:.0f}%',end='')
print()
B=[r for r in runs(m>45) if r[1]-r[0]>=4]
# join bursts less than 5 frames apart
J=[]
for r in B:
    if J and r[0]-J[-1][1]<5: J[-1]=(J[-1][0],r[1])
    else: J.append(r)
print('bursts',len(J),'per min',round(len(J)/(n/fps/60),1),'length median',np.median([b-a for a,b in J]),'peak median',np.median([m[a:b].max() for a,b in J]).round())
up=[];dn=[]
for a,b in J:
    p=a+int(np.argmax(m[a:b])); k=m[p]
    i=p
    while i>0 and m[i]>.2*k: i-=1
    j=p
    while j<n-1 and m[j]>.2*k: j+=1
    up.append(p-i); dn.append(j-p)
print('rise median',np.median(up),'fall median',np.median(dn))
C=[r for r in runs(m<14) if r[1]-r[0]>=10]
print('calm stretches >=10 fr',len(C),'median',np.median([b-a for a,b in C]),'share %.0f%%'%(sum(b-a for a,b in C)/n*100), 'calm median speed',np.median(np.concatenate([m[a:b] for a,b in C])).round(1))
ro=np.abs(A[:,3]); print('roll p50 p90',np.percentile(ro,[50,90]).round(1))
print('jitter %w/s (speed minus 5-frame mean) in calm', np.median([np.abs(m[a:b]-np.convolve(m[a:b],np.ones(5)/5,'same'))[2:-2].mean() for a,b in C]).round(2))
print('bursts at',[(a,b,int(m[a:b].max())) for a,b in J])
