"""Sign lettering as real outlines, so signs can be raised, gilded and lit: python letters.py <work folder> <signs.json>

HarfBuzz joins and orders the letters, so Arabic comes out as a sign painter would write it. signs.json lists
{ "text": what the scene asks for, "font": a font in <work>/fonts, without .ttf, "stretched": the same text with `-` where a
letter's joining stroke may be drawn out }.
"""
import json
import os
import sys

import uharfbuzz as hb

KASHIDA = chr(0x640)


def outline(text, path):
    face = hb.Face(hb.Blob.from_file_path(path))
    font = hb.Font(face)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(font, buf)
    k, x, glyphs = 1 / face.upem, 0, []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        if info.codepoint == 0:
            raise SystemExit(f'{os.path.basename(path)} has no letter for something in "{text}": choose another font')
        ox, oy, d = x + pos.x_offset, pos.y_offset, []
        pt = lambda *v: [round((q + (oy if i % 2 else ox)) * k, 4) for i, q in enumerate(v)]
        draw = hb.DrawFuncs()
        draw.set_move_to_func(lambda a, b, _: d.append(['M', *pt(a, b)]))
        draw.set_line_to_func(lambda a, b, _: d.append(['L', *pt(a, b)]))
        draw.set_quadratic_to_func(lambda a, b, c, e, _: d.append(['Q', *pt(a, b, c, e)]))
        draw.set_cubic_to_func(lambda a, b, c, e, f, g, _: d.append(['C', *pt(a, b, c, e, f, g)]))
        draw.set_close_path_func(lambda _: None)
        font.draw_glyph(info.codepoint, draw)
        glyphs.append(d)
        x += pos.x_advance
    return glyphs


if __name__ == '__main__':
    work, signs = sys.argv[1:3]
    out = {}
    for s in json.load(open(signs, encoding='utf-8')):
        out[s['text']] = outline(s.get('stretched', s['text']).replace('-', KASHIDA), os.path.join(work, 'fonts', s['font'] + '.ttf'))
    json.dump(out, open(os.path.join(work, 'pub', 'letters.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print(len(out), 'signs lettered')
