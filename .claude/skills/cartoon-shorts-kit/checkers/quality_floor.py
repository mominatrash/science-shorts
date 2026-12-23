#!/usr/bin/env python3
"""The quality floor: no video leaves below the approved harbour scene.
python quality_floor.py VIDEO [--sheet out.jpg]      needs ffmpeg, numpy, opencv
Prints PASS or FAIL per line and ends with RESULT. Exit code 1 on FAIL.
It measures how clean and rich the picture is, not whether the drawing is good: look at the sheet as well."""
import sys,os,json,subprocess,re,numpy as np,cv2
HERE=os.path.dirname(os.path.abspath(__file__));REF=os.path.join(HERE,'..','references','quality_floor')
def probe(v):
    j=json.loads(subprocess.run(['ffprobe','-v','error','-show_entries','stream=codec_type,width,height,r_frame_rate,pix_fmt:format=duration','-of','json',v],capture_output=True,text=True,check=True).stdout)
    s=next(q for q in j['streams'] if q['codec_type']=='video');a,b=map(int,s['r_frame_rate'].split('/'));return dict(w=s['width'],h=s['height'],fps=a/b,dur=float(j['format']['duration']),sound=any(q['codec_type']=='audio' for q in j['streams']))
def frames(v,p,every):
    c=subprocess.Popen(['ffmpeg','-v','error','-i',v,'-vf',f"select='not(mod(n,{every}))'",'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE);n=p['w']*p['h']*3
    while True:
        b=c.stdout.read(n)
        if len(b)<n:break
        yield np.frombuffer(b,np.uint8).reshape(p['h'],p['w'],3)
def picture(f):
    g=cv2.cvtColor(f,cv2.COLOR_BGR2GRAY).astype(np.float32);b1=cv2.GaussianBlur(g,(0,0),.7);b2=cv2.GaussianBlur(g,(0,0),1.4);b4=cv2.GaussianBlur(g,(0,0),2.8)
    fine=np.abs(g-b1);mid=np.abs(b1-b2);low=np.abs(b2-b4);e=low>np.percentile(low,80) # only where there is something to see
    crisp=float(fine[e].mean()/low[e].mean());h,w=g.shape;T=[float(low[y:y+h//12,x:x+w//7].mean()) for y in range(0,h-h//12+1,h//12) for x in range(0,w-w//7+1,w//7)]
    dx=np.abs(np.diff(g,axis=1)).mean(0);k=np.arange(len(dx));edge=dx[k%8==7].mean()/max(1e-3,dx[(k%8!=7)].mean())
    return crisp,float(mid[e].mean()/low[e].mean()),float(np.mean(np.array(T)>.55)),float(edge),float(np.percentile(g,95)/255),float((f.min(-1)>=252).mean())
def measure(v):
    p=probe(v);every=max(1,round(p['fps']*max(.25,p['dur']/120)));M=np.array([picture(f) for f in frames(v,p,every)])
    L=[cv2.resize(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY),(108,192),interpolation=cv2.INTER_AREA).astype(np.float32) for f in frames(v,p,1)] if p['dur']<200 else [];d=np.array([np.abs(a-b).mean() for a,b in zip(L,L[1:])])
    o=dict(p,crisp=float(np.median(M[:,0])),crisp_low=float(np.percentile(M[:,0],10)),middle=float(np.median(M[:,1])),filled=float(np.median(M[:,2])),blocks=float(np.median(M[:,3])),p95=float(np.median(M[:,4])),burnt=float(np.percentile(M[:,5],90)),still=float((d<.12).mean()) if len(d) else 0)
    if p['sound']:
        t=subprocess.run(['ffmpeg','-hide_banner','-i',v,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr;t=t[t.rfind('Summary:'):];o['lufs']=float(re.search(r'I:\s+(-?[\d.]+)',t)[1]);o['peak']=float(re.search(r'Peak:\s+(-?[\d.]+)',t)[1])
    return o
if __name__=='__main__':
    v=sys.argv[1];o=measure(v)
    if '--json' in sys.argv:print(json.dumps(o));sys.exit()
    F=json.load(open(os.path.join(REF,'floor.json')));bad=0
    for k,(what,lo,hi) in F['limits'].items():
        x=o.get(k);ok=x is not None and (lo is None or x>=lo) and (hi is None or x<=hi);bad+=not ok
        print('PASS' if ok else 'FAIL',what+':','missing' if x is None else round(x,3),'| floor','' if lo is None else f'>= {lo}','' if hi is None else f'<= {hi}','| approved',round(F['approved'].get(k,0),3))
    if '--sheet' in sys.argv: # approved crops above, the same number of frames of this video below, one to one
        R=[cv2.imread(os.path.join(REF,q)) for q in sorted(os.listdir(REF)) if q.endswith('.jpg')];h,w=R[0].shape[:2];N=len(R);p=o;B=[]
        for i in range(N):
            r=subprocess.run(['ffmpeg','-v','error','-ss',str(p['dur']*(i+.5)/N),'-i',v,'-frames:v','1','-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True).stdout;f=np.frombuffer(r,np.uint8).reshape(p['h'],p['w'],3)
            g=cv2.cvtColor(f,cv2.COLOR_BGR2GRAY);y,x=max(((y,x) for y in range(0,p['h']-h+1,80) for x in range(0,p['w']-w+1,80)),key=lambda q:cv2.Laplacian(g[q[0]:q[0]+h:2,q[1]:q[1]+w:2],cv2.CV_32F).std());B.append(f[y:y+h,x:x+w])
        cv2.imwrite(sys.argv[sys.argv.index('--sheet')+1],np.vstack([np.hstack([np.pad(a,((0,8),(0,8),(0,0))) for a in q]) for q in(R,B)]),[cv2.IMWRITE_JPEG_QUALITY,93]);print('sheet: approved crops on top, this video below, pixels one to one')
    print('RESULT:','FAIL' if bad else 'PASS');sys.exit(bad>0)
