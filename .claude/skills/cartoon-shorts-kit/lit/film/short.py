"""Joins finished scenes to one short, with the voice and the subtitles.

    python short.py out.mp4 scene1.mp4 scene2.mp4 ... [--voice voice.wav] [--words words.json] [--font Montserrat]
                    [--fonts folder] [--dissolve 6] [--together 2] [--cards cards.txt]

words.json is what audio/voice_prep.py writes: [{"w": word, "a": start in seconds, "b": end in seconds}, ...].
White with a thin black outline, 70 % down the picture. Arabic is joined and ordered by libass.
--together 1 shows one word at a time; 2 shows two that are said in one breath, three when they are short.
--cards takes a text with the whole script, one card a line: the best way, since you know which words belong together.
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
Style: word,{font},{size},&H00FFFFFF,&H00000000,&H00000000,-1,1,{outline},0,5,-1

[Events]
Format: Layer, Start, End, Style, MarginL, MarginR, MarginV, Text
"""


def clock(t):
    c = round(t * 100)
    return f'{c // 360000}:{c // 6000 % 60:02}:{c // 100 % 60:02}.{c % 100:02}'


def together(words, most):
    """how many words each card has: `most`, or one more when they are short; a pause always ends a card"""
    counts, i = [], 0
    while i < len(words):
        n = 1
        while most > 1 and i + n < len(words) and n <= most and words[i + n]['a'] - words[i + n - 1]['b'] < 0.2:
            size = len(' '.join(w['w'] for w in words[i : i + n + 1]))
            if size > (18 if n < most else 12):
                break
            n += 1
        counts.append(n)
        i += n
    return counts


def by_hand(words, text):
    """the cards somebody wrote, one a line: they must hold exactly the words that are said"""
    lines = [q.split() for q in text.splitlines() if q.strip()]
    said, written = [w['w'].strip() for w in words], [q for line in lines for q in line]
    for n, (a, b) in enumerate(zip(said, written)):
        if a != b:
            raise SystemExit(f'cards: word {n + 1} is "{b}", but "{a}" is said')
    if len(said) != len(written):
        raise SystemExit(f'cards: {len(written)} words, but {len(said)} are said')
    return [len(q) for q in lines]


def subtitles(words, font, size, end, counts=None, outline=6):
    """each card stays until the next one comes, or half a second into a pause; counts: the number of words on each"""
    lines, i = [], 0
    for n in counts or [1] * len(words):
        first, last = words[i], words[i + n - 1]
        stop = min(words[i + n]['a'] if i + n < len(words) else end, last['b'] + 0.5)
        text = ' '.join(w['w'].strip() for w in words[i : i + n]).replace('{', '(').replace('}', ')')
        lines.append(f'Dialogue: 0,{clock(first["a"])},{clock(max(stop, first["a"] + 0.05))},word,0,0,0,{{\\pos(540,1344)}}{text}')
        i += n
    return HEAD.format(font=font, size=size, outline=outline) + '\n'.join(lines) + '\n'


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
    p.add_argument('--outline', type=float, default=6)
    p.add_argument('--together', type=int, default=1)
    p.add_argument('--cards')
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
                words = json.load(open(a.words, encoding='utf-8'))
                counts = by_hand(words, open(a.cards, encoding='utf-8').read()) if a.cards else together(words, a.together)
                f.write(subtitles(words, a.font, a.size, total, counts, a.outline))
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
