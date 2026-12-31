"""voice 20.0-23.6 s of the film, real recordings under it at the test's own moments"""
import sys
K = '/home/user/science-shorts/'
src = open(K + 'studio/volcano/sound.py').read()
sys.argv = ['sound.py', K + '.claude/skills/cartoon-shorts-kit/lit', '', sys.argv[1]]
head = src[: src.index('# starts of the takes')].replace('os.path.dirname(os.path.abspath(__file__))', repr(K + 'studio/volcano')).replace('RATE, END = 48000, 51.0', 'RATE, END = 48000, 4.1')
exec(head)
def ting(f=2350, long=0.7):  # a glint: two soft high notes, no buzz
    t = np.arange(int(long * RATE)) / RATE
    return made.full((np.sin(6.283 * f * t) + 0.45 * np.sin(6.283 * f * 1.5 * t)) * np.exp(-t * 7) * np.minimum(1, t / 0.006))
bed(out_, 'lava', 0, 4.1, -28, 40, 2200, 0.1, inn=0.15, out=0.3)
near.put(shape(R['pop'], 200, 6000), 0.45, -19)
near.put(shape(R['clank'], 300, 4000, 1.15), 0.52, -29, 0.1)
near.put(shape(R['whoosh'], 90, 1500, 0.75), 0.86, -28, -0.1, 0.2, 0.3)  # the camera goes round him
near.put(ting(), 1.24, -25, 0.05, 0.004, 0.2)
near.put(shape(R['cloth'], 150, 4500), 1.6, -25, 0, 0.03, 0.2)
near.put(shape(R['whoosh'], 90, 2600, 1.0), 1.98, -20, 0.05, 0.08, 0.2)
near.put(shape(R['bucket'], 120, 8000), 2.18, -14, 0.1, 0.01, 0.5)
near.put(shape(R['hiss'], 400, 9000), 2.37, -16, 0.2, 0.03, 1.4)
for t, n in ((2.62, 'cool_a'), (2.86, 'cool_c'), (3.12, 'cool_b')):
    near.put(shape(R[n], 300, 7000), t, -20, 0.15)
near.put(shape(R['step_1'], 110, 2600), 2.47, -20)
near.put(shape(R['pop'], 200, 6000, 1.1), 3.54, -21)
near.put(ting(2640), 3.68, -26, 0.1, 0.004, 0.2)
tail = src[src.index('# ------------------------------------------------ rooms, then together'):]
tail = tail.replace("HERE + '/voice.mp3', '-f'", "HERE + '/voice.mp3', '-ss', '19.99', '-t', '3.61', '-f'").replace('voice[:N]', 'voice[:N] * np.minimum(1, np.minimum(np.arange(min(N, len(voice))) / 480, (min(N, len(voice)) - np.arange(min(N, len(voice)))) / 1200))').replace('int(0.6 * RATE)', 'int(0.25 * RATE)')
exec(tail)
