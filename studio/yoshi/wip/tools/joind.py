# all takes -> one 15 fps draft with the voice and the subtitles; where two takes overlap, one melts into the other
import cv2,glob,json,subprocess,numpy as np,sys
sys.path.insert(0,'yl/film'); import short
END=52.0
T0={'yoshi1':0,'yoshi2':20.9,'yoshi3':28.2,'yoshi4':41.8,'yoshi6':45.0,'yoshi5':49.9}
F={k:{int(f[-8:-4]):f for f in glob.glob(f'move/{k}/*.jpg')} for k in T0}
def pic(k,t):
    i=round((t-T0[k])*30); q=min(F[k],key=lambda j:abs(j-i)); return cv2.resize(cv2.imread(F[k][q]),(720,1280),interpolation=cv2.INTER_CUBIC)
w=json.load(open('voice/words_film.json')); open('d.ass','w').write(short.subtitles(w,'Cairo',118,END))
p=subprocess.Popen('ffmpeg -y -v error -f rawvideo -pix_fmt bgr24 -s 720x1280 -r 15 -i - -i voice/voice_film.mp3 -vf ass=d.ass:fontsdir=yw/pub -c:v libx264 -crf 27 -preset medium -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart -t 52.0 yoshi_story_draft.mp4',shell=True,stdin=subprocess.PIPE)
N=list(T0)
for f in range(int(END*15)):
    t=f/15; j=[i for i,n in enumerate(N) if t>=T0[n]-1e-6][-1]; x=pic(N[j],t); u=(t-T0[N[j]])/.2
    if j>=4 and u<1: x=cv2.addWeighted(x,(u+.25)/1.25,pic(N[j-1],t),1-(u+.25)/1.25,0)
    p.stdin.write(x.tobytes())
p.stdin.close(); p.wait()
