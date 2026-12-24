"""Joins finished scenes to one short, with the voice and word-by-word subtitles.

    python short.py out.mp4 scene1.mp4 scene2.mp4 ... [--voice voice.wav] [--words words.json] [--font Montserrat]
                    [--fonts folder] [--dissolve 6]

words.json is what audio/voice_prep.py writes: [{"w": word, "a": start in seconds, "b": end in seconds}, ...].
One white word at a time with a black outline, 70 % down the picture. Arabic is joined and ordered by libass.
--dissolve N lets each scene melt into the next over N pictures; without it they are cut.
The picture is encoded once, from the scenes' masters: give the large files, not the ones for the phone.
"""
import argparse
import json
import os
import subprocess
import tempfile

HEAD = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, Encoding
Style: word,{font},{size},&H00FFFFFF,&H00000000,&H00000000,-1,1,9,0,5,1

[Events]
Format: Layer, Start, End, Style, MarginL, MarginR, MarginV, Text
"""


def clock(t):
    c = round(t * 100)
    return f'{c // 360000}:{c // 6000 % 60:02}:{c // 100 % 60:02}.{c % 100:02}'


def subtitles(words, font, size, end):
    """each word stays until the next one comes, or half a second into a pause"""
    lines = []
    for i, w in enumerate(words):
        stop = min(words[i + 1]['a'] if i + 1 < len(words) else end, w['b'] + 0.5)
        text = w['w'].strip().replace('{', '(').replace('}', ')')
        lines.append(f'Dialogue: 0,{clock(w["a"])},{clock(max(stop, w["a"] + 0.05))},word,0,0,0,{{\\pos(540,1344)}}{text}')
    return HEAD.format(font=font, size=size) + '\n'.join(lines) + '\n'


def length(f):
    c = ['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', f]
    return float(subprocess.run(c, capture_output=True, text=True, check=True).stdout.strip().strip(','))


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('out')
    p.add_argument('scenes', nargs='+')
    p.add_argument('--voice')
    p.add_argument('--words')
    p.add_argument('--font', default='Arial')
    p.add_argument('--fonts', help='folder with the font file, when the font is not installed')
    p.add_argument('--size', type=int, default=110)
    p.add_argument('--dissolve', type=int, default=0)
    a = p.parse_args()

    fade, lengths = a.dissolve / 30, [length(s) for s in a.scenes]
    total = sum(lengths) - fade * (len(lengths) - 1)
    files, graph = [os.path.abspath(s) for s in a.scenes], []
    if fade and len(files) > 1:
        v, s, t = '0:v', '0:a', lengths[0]
        for i in range(1, len(files)):
            graph.append(f'[{v}][{i}:v]xfade=transition=fade:duration={fade:.4f}:offset={t - fade:.4f}[v{i}]')
            graph.append(f'[{s}][{i}:a]acrossfade=d={fade:.4f}[a{i}]')
            v, s, t = f'v{i}', f'a{i}', t + lengths[i] - fade
    else:
        graph.append(''.join(f'[{i}:v][{i}:a]' for i in range(len(files))) + f'concat=n={len(files)}:v=1:a=1[v][a]')
        v, s = 'v', 'a'
    with tempfile.TemporaryDirectory() as tmp:
        if a.words:
            with open(os.path.join(tmp, 'words.ass'), 'w', encoding='utf-8') as f:
                f.write(subtitles(json.load(open(a.words, encoding='utf-8')), a.font, a.size, total))
            where = ''
            if a.fonts:
                # a copy beside the subtitles: a path with a colon, as on Windows, would confuse the filter
                os.mkdir(os.path.join(tmp, 'fonts'))
                for n in os.listdir(a.fonts):
                    if n.lower().endswith(('.ttf', '.otf')):
                        with open(os.path.join(a.fonts, n), 'rb') as src, open(os.path.join(tmp, 'fonts', n), 'wb') as dst:
                            dst.write(src.read())
                where = ':fontsdir=fonts'
            graph.append(f'[{v}]ass=words.ass{where}[titled]')
            v = 'titled'
        if a.voice:
            # the voice on top, the scenes' own sounds well under it and lower still while somebody speaks
            graph.append(f'[{len(files)}:a]aresample=48000,aformat=channel_layouts=stereo,apad,asplit[voice][key]')
            graph.append(f'[{s}]volume=-8dB[low];[low][key]sidechaincompress=threshold=0.03:ratio=4:attack=15:release=250[under]')
            graph.append('[voice][under]amix=inputs=2:normalize=0:duration=shortest[mix]')
            files.append(os.path.abspath(a.voice))
            s = 'mix'
        graph.append(f'[{s}]loudnorm=I=-14.5:TP=-1.5:LRA=11,aresample=48000[sound]')
        c = ['ffmpeg', '-y', '-v', 'error']
        for f in files:
            c += ['-i', f]
        c += ['-filter_complex', ';'.join(graph), '-map', f'[{v}]' if ':' not in v else v, '-map', '[sound]', '-t', f'{total:.3f}']
        c += ['-r', '30', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k']
        subprocess.run([*c, '-movflags', '+faststart', os.path.abspath(a.out)], check=True, cwd=tmp)
    print(f'{a.out}: {len(a.scenes)} scenes, {total:.1f} s')


if __name__ == '__main__':
    main()
