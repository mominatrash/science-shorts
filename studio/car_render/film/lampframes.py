import json,numpy as np
C=json.load(open('film/cams.json'));L=np.array(json.load(open('film/lamps.json')));WL=-.0105;PUD=[[.75,27.95,1.25,.55],[1.95,25.7,.55,1.0]];o=[]
for f,q in enumerate(C):
    e=np.array(q['eye']);F=np.array(q['look'])-e;F/=np.linalg.norm(F);R=np.cross(F,[0,1,0]);R/=np.linalg.norm(R);U=np.cross(R,F);t=np.tan(np.radians(q['fov']/2))
    for l in L:
      for j in np.linspace(-.12,.12,5):
        m=l+[j,0,0];m[1]=2*WL-m[1];k=(WL-e[1])/(m[1]-e[1]);X=e+(m-e)*k;v=X-e;z=v@F
        if z>0 and abs(v@U)/z<t*1.03 and abs(v@R)/z<t*9/16*1.03 and any(((X[0]-a)/c)**2+((X[2]-b)/d)**2<2 for a,b,c,d in PUD):o.append(f)
print(' '.join(map(str,sorted(set(o)))))
