import cv2,glob,sys,numpy as np
take,cols=sys.argv[1],int(sys.argv[2]); a=int(sys.argv[3]) if len(sys.argv)>3 else 0; z=int(sys.argv[4]) if len(sys.argv)>4 else 9999; every=int(sys.argv[5]) if len(sys.argv)>5 else 1
F=[f for f in sorted(glob.glob(f'move/{take}/*.jpg')) if a<=int(f[-8:-4])<z][::every]
T={'yoshi1':0,'yoshi2':20.9,'yoshi3':28.2,'yoshi4':41.55,'yoshi7':42.25,'yoshi6':44.15}[take]; I=[]
for f in F:
    q=cv2.resize(cv2.imread(f),(216,384),interpolation=cv2.INTER_AREA); cv2.putText(q,'%.1f'%(T+int(f[-8:-4])/30),(6,24),0,.7,(0,0,255),2); I.append(q)
while len(I)%cols: I.append(np.zeros_like(I[0]))
cv2.imwrite(f'{take}_sheet.jpg',np.vstack([np.hstack(I[i:i+cols]) for i in range(0,len(I),cols)]))
