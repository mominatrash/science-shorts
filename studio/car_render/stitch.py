import numpy as np,json,os
W,H=3840,2160;w,h=1920,1080;os.makedirs('out/full',exist_ok=True)
for f,t in(('hdr',np.float32),('aux.alb',np.float16),('aux.nrm',np.float16)):
    A=np.zeros((H,W,4),t)
    for i in range(4):
        q=np.fromfile(f'out/q{i}/{f}',t).reshape(h,w,4)[::-1];y,x=divmod(i,2);A[y*h:y*h+h,x*w:x*w+w]=q
    A[::-1].tofile('out/full/'+f)
o=json.load(open('out/q0/conf.json'));o.update(w=W,h=H);json.dump(o,open('out/full/conf.json','w'));print([open(f'out/q{i}/spp').read() for i in range(4)])
