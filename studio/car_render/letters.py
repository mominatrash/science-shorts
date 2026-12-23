# shop names as real outlines (HarfBuzz shaping, so the Arabic letters join): pub/letters.json
import uharfbuzz as hb,json,io,glob
from fontTools.ttLib import TTFont
F={'lalezar':'lalezar-arabic-400','ruqaa':'aref-ruqaa-arabic-700','rakkas':'rakkas-arabic-400'}
T=[('مخبز الحارة','lalezar'),('خيّاط','lalezar'),('سمك طازج','lalezar'),('حبال وأشرعة','lalezar'),('بريد','lalezar'),('ساعات','ruqaa'),('حلّاق','rakkas'),('أحذية','lalezar'),('فندق','ruqaa')]
K=chr(0x640)
L={'مخبز الحارة':'مخب33ز الح33ارة','خيّاط':'خ44يّ44اط','سمك طازج':'سم33ك ط33ازج','حبال وأشرعة':'حب33ال وأش3رع3ة','بريد':'بر33ي44د','ساعات':'س44اع44ات','حلّاق':'ح44لّاق','أحذية':'أح33ذي33ة','فندق':'ف33ن44دق'} # stretched like a sign painter would: 3 and 4 = one and two kashidas
out={}
for t,f in T:
    q=TTFont(glob.glob(f'node_modules/@fontsource/*/files/{F[f]}-normal.woff')[0]);q.flavor=None;b=io.BytesIO();q.save(b);face=hb.Face(b.getvalue());font=hb.Font(face);buf=hb.Buffer();buf.add_str(L[t].replace('3',K).replace('4',K*2));buf.guess_segment_properties();hb.shape(font,buf)
    x=0;C=[];miss=0
    for i,p in zip(buf.glyph_infos,buf.glyph_positions):
        miss+=i.codepoint==0 and True;D=[]
        fn=hb.DrawFuncs();ox,oy=x+p.x_offset,p.y_offset;k=1/face.upem
        fn.set_move_to_func(lambda a,b,_:D.append(['M',(a+ox)*k,(b+oy)*k]));fn.set_line_to_func(lambda a,b,_:D.append(['L',(a+ox)*k,(b+oy)*k]));fn.set_quadratic_to_func(lambda a,b,c,d,_:D.append(['Q',(a+ox)*k,(b+oy)*k,(c+ox)*k,(d+oy)*k]));fn.set_cubic_to_func(lambda a,b,c,d,e,f_,_:D.append(['C',(a+ox)*k,(b+oy)*k,(c+ox)*k,(d+oy)*k,(e+ox)*k,(f_+oy)*k]));fn.set_close_path_func(lambda _:None)
        font.draw_glyph(i.codepoint,fn);C.append([[c[0]]+[round(v,4) for v in c[1:]] for c in D]);x+=p.x_advance
    out[t]=C;print(t,f,len(C),'missing',miss)
json.dump(out,open('pub/letters.json','w'),ensure_ascii=False)
