# all four takes -> one 15 fps draft with the voice and the subtitles
import cv2,glob,json,subprocess,sys
sys.path.insert(0,'yl/film'); import short
T0={'yoshi1':0,'yoshi2':20.9,'yoshi3':28.2,'yoshi4':41.8,'yoshi5':46.0}
L=[]
for f in range(int(47.3*15)):
    t=f/15; k=[n for n in T0 if t>=T0[n]-1e-6][-1]; i=int(round((t-T0[k])*30/2))*2
    fs=sorted(glob.glob(f'move/{k}/*.jpg')) if f==0 or k!=last else fs
    last=k; i=min(i,int(fs[-1][-8:-4])); L.append(f"file 'move/{k}/{i:04d}.jpg'\nduration {1/15:.5f}")
open('d.txt','w').write('\n'.join(L))
w=json.load(open('voice/words.json')); open('d.ass','w').write(short.subtitles(w,'Cairo',118,47.3))
subprocess.run('ffmpeg -y -v error -f concat -safe 0 -i d.txt -i /home/user/science-shorts/studio/yoshi/voice.mp3 -vf "scale=720:1280,ass=d.ass:fontsdir=yw/pub,fps=15" -c:v libx264 -crf 28 -preset fast -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart -t 47.3 yoshi_story_draft.mp4',shell=True,check=True)
