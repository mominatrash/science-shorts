import sys,glob,re
from PIL import Image,ImageDraw
d,out,cols,w=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);step=int(sys.argv[5]) if len(sys.argv)>5 else 1
a,b=(int(x) for x in sys.argv[6].split(':')) if len(sys.argv)>6 else (0,10**9)
F=sorted((int(re.findall(r'(\d+)\D*$',f)[0])*step,f) for f in glob.glob(d+'/*.jp*g'));F=[x for x in F if a<=x[0]<=b]
h=w*16//9;R=-(-len(F)//cols);o=Image.new('RGB',(cols*(w+3),R*(h+3)),(20,20,20))
for i,(n,f) in enumerate(F):
    im=Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS);ImageDraw.Draw(im).text((4,4),f'{n} {n/30:.1f}s',fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0));o.paste(im,((i%cols)*(w+3),(i//cols)*(h+3)))
o.save(out,quality=88);print(o.size,len(F),F[0][0],F[-1][0])
