# the camera, one long take: comes down the street, passes the picture's own view, slides to the policeman, swings to the driver on the horn, creeps in
import numpy as np,json,sys
FPS,LEN=30,8.4
K=[#  t    eye                look               fov roll
 (0.0,(2.45,2.35,33.4),(-.45,1.45,24.5),58,-5.0),     # down from above the street
 (0.95,(1.35,1.62,30.6),(-.10,1.14,25.),62,-1.5),     # the picture's own view, passed on the move
 (1.62,(-.84,1.42,27.62),(-1.40,1.36,25.8),50,2.5),   # the policeman's face
 (2.62,(-.70,1.40,27.28),(-1.34,1.37,25.8),47,1.0),   # creeping in while he enjoys it
 (3.18,(1.02,1.56,26.55),(.60,1.27,24.67),50,-3.0),   # swing over the bonnet to the driver
 (3.96,(.92,1.50,26.22),(.62,1.27,24.67),46,-1.0),    # closer, closer
 (4.46,(1.45,1.80,30.7),(-.05,1.42,25.),63,4.0),      # the horn throws the camera back
 (4.74,(1.38,1.72,30.4),(-.02,1.28,25.),62,2.0),
 (5.22,(1.42,1.50,24.75),(1.74,1.38,22.66),50,-2.5),  # crash into the banker
 (5.64,(1.44,1.47,24.42),(1.74,1.39,22.66),47,-.5),
 (5.86,(.78,2.18,25.25),(.25,1.42,23.0),52,3.0),     # over the driver's head
 (6.10,(-.62,1.72,26.05),(-1.16,1.46,23.3),49,2.5),    # the lady and the docker
 (6.52,(-.70,1.66,25.78),(-1.17,1.47,23.3),46,1.0),
 (6.96,(-.80,1.42,27.45),(-1.42,1.37,25.8),49,-2.5),  # the policeman pushes his cap up
 (7.42,(-.74,1.40,27.25),(-1.38,1.38,25.8),47,-1.0),
 (8.0,(1.22,1.58,28.1),(.38,1.18,24.7),56,1.5),       # and the driver bites his bread
 (8.4,(1.16,1.54,27.6),(.42,1.18,24.7),55,.8)]
TAN=.55
def cam(t):
    # smooth in every phase, never fully at rest: a Hermite curve with damped tangents
    T=np.array([k[0] for k in K]);V=np.array([[*k[1],*k[2],k[3],k[4]] for k in K]);n=len(T);M=np.zeros_like(V)
    for i in range(1,n-1):M[i]=TAN*((V[i+1]-V[i])/(T[i+1]-T[i])+(V[i]-V[i-1])/(T[i]-T[i-1]))/2
    M[0]=.9*(V[1]-V[0])/(T[1]-T[0]);M[-1]=.8*(V[-1]-V[-2])/(T[-1]-T[-2])
    i=min(n-2,max(0,int(np.searchsorted(T,t,'right')-1)));h=T[i+1]-T[i];u=(t-T[i])/h
    v=(2*u**3-3*u*u+1)*V[i]+(u**3-2*u*u+u)*h*M[i]+(-2*u**3+3*u*u)*V[i+1]+(u**3-u*u)*h*M[i+1]
    q=t-4.02 # the horn kicks the picture
    if q>0:a=.045*np.exp(-q*7);v[1]+=a*np.sin(q*55);v[4]+=a*.8*np.sin(q*55+.5);v[7]+=1.3*np.exp(-q*7)*np.sin(q*48)
    b=np.sin(t*2*np.pi*.37);v[0]+=.012*b;v[1]+=.008*np.sin(t*2*np.pi*.61+1) # a hand holds it
    return dict(eye=v[:3].round(5).tolist(),look=v[3:6].round(5).tolist(),fov=round(float(v[6]),4),roll=round(float(v[7]),4))
if __name__=='__main__':
    C=[cam(f/FPS) for f in range(round(FPS*LEN))];json.dump(C,open('film/cams.json','w'))
    d=np.array([c['eye'] for c in C]);e=[(np.array(c['eye']),(lambda v:v/np.linalg.norm(v))(np.array(c['look'])-np.array(c['eye'])),c['fov']) for c in C];sp=np.array([np.degrees(np.arccos(min(1,float(a[1]@b[1]))))/(b[2]*9/16)*100*FPS+np.linalg.norm(a[0]-b[0])/2.2*100*FPS+abs(b[2]-a[2])/b[2]*100*FPS for a,b in zip(e,e[1:])]);print('picture speed %/s: slowest',sp.min().round(1),'5th pct',np.percentile(sp,5).round(1),'median',np.median(sp).round(1),'under 4:',(sp<4).mean().round(3),'at',np.where(sp<8)[0]);print('step cm: max',round(np.abs(np.diff(d,axis=0)).max()*100,1),'still frames',int((np.linalg.norm(np.diff(d,axis=0),axis=1)<.0015).sum()))
