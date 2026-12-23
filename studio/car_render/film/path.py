# the camera, one long take: comes down the street, passes the picture's own view, slides to the policeman, swings to the driver on the horn, creeps in
import numpy as np,json,sys
FPS,LEN=30,5
K=[#  t    eye                look               fov roll
 (0.0,(2.55,2.35,33.6),(-.55,1.45,24.5),58,-4.0),
 (1.25,(1.50,1.65,30.8),(-.05,1.12,25.),62,-2.0),
 (2.3,(1.10,1.44,30.15),(-.30,1.14,25.2),62,.4),
 (2.85,(1.52,1.78,31.35),(-.06,1.30,25.),61,2.4),
 (5.0,(1.12,1.50,28.75),(.40,1.17,24.7),60,1.0)]
def cam(t):
    # smooth in every phase, never fully at rest: a Hermite curve with damped tangents
    T=np.array([k[0] for k in K]);V=np.array([[*k[1],*k[2],k[3],k[4]] for k in K]);n=len(T);M=np.zeros_like(V)
    for i in range(1,n-1):M[i]=.55*((V[i+1]-V[i])/(T[i+1]-T[i])+(V[i]-V[i-1])/(T[i]-T[i-1]))/2
    M[0]=1.0*(V[1]-V[0])/(T[1]-T[0]);M[-1]=.22*(V[-1]-V[-2])/(T[-1]-T[-2])
    i=min(n-2,max(0,int(np.searchsorted(T,t,'right')-1)));h=T[i+1]-T[i];u=(t-T[i])/h
    v=(2*u**3-3*u*u+1)*V[i]+(u**3-2*u*u+u)*h*M[i]+(-2*u**3+3*u*u)*V[i+1]+(u**3-u*u)*h*M[i+1]
    q=t-2.42 # the horn kicks the picture
    if q>0:a=.045*np.exp(-q*7);v[1]+=a*np.sin(q*55);v[4]+=a*.8*np.sin(q*55+.5);v[7]+=1.3*np.exp(-q*7)*np.sin(q*48)
    b=np.sin(t*2*np.pi*.37);v[0]+=.012*b;v[1]+=.008*np.sin(t*2*np.pi*.61+1) # a hand holds it
    return dict(eye=v[:3].round(5).tolist(),look=v[3:6].round(5).tolist(),fov=round(float(v[6]),4),roll=round(float(v[7]),4))
if __name__=='__main__':
    C=[cam(f/FPS) for f in range(FPS*LEN)];json.dump(C,open('film/cams.json','w'))
    d=np.array([c['eye'] for c in C]);print('step cm: max',round(np.abs(np.diff(d,axis=0)).max()*100,1),'still frames',int((np.linalg.norm(np.diff(d,axis=0),axis=1)<.0015).sum()))
