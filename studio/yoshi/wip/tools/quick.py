import cv2,numpy as np,glob,sys
k,t0,c=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); a,b=(float(sys.argv[4]),float(sys.argv[5])) if len(sys.argv)>4 else (0,99); ev=int(sys.argv[6]) if len(sys.argv)>6 else 1
I=[]
for f in sorted(glob.glob(f'move/{k}/*.jpg')):
    t=t0+int(f[-8:-4])/30
    if not a<=t<=b: continue
    q=cv2.resize(cv2.imread(f),(2300//c,2300*16//9//c)); cv2.putText(q,'%.2f'%t,(6,20),0,.65,(0,255,255),2); I.append(q)
I=I[::ev]
while len(I)%c: I.append(I[0]*0)
cv2.imwrite(f's_{k}.jpg',np.vstack([np.hstack(I[i:i+c]) for i in range(0,len(I),c)]))
