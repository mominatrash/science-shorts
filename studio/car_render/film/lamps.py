import sys,json,numpy as np;sys.argv=['x','none','x'];sys.path.insert(0,'film')
import importlib.util as u
s=u.spec_from_file_location('comp','film/comp.py');c=u.module_from_spec(s);s.loader.exec_module(c)
d='pt/out/film/';cam,al,N,cov,pt,Z=c.raster(d,9,1080,1920);D=c.rays(cam,1080,1920);o=[]
for x,y in((310,1187),(615,1200)):o.append((cam[1][:3,3]+D[y,x]*Z[y,x]).tolist())
print(o);json.dump(o,open('film/lamps.json','w'))
