#!/usr/bin/env python3
"""Transcribe a video's narration word by word with openai-whisper (the research's ASR) into a JSON file.

measure.py runs this as its own process: whisper's torch brings its own OpenMP runtime, which must not be loaded
into a process that already holds scipy's.

  python3 transcribe.py VIDEO words.json [--model base]
  python3 transcribe.py --check      # only says whether whisper is installed
Exit code 3: openai-whisper is not installed."""
import argparse
import json
import os
import sys
from pathlib import Path

# Whisper's word timing runs a parallel numba kernel. Numba's OpenMP pool can load a second libomp beside torch's,
# which aborts the process on macOS (OMP Error #15); numba's own workqueue pool needs no OpenMP runtime.
os.environ.setdefault('NUMBA_THREADING_LAYER', 'workqueue')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('video', nargs='?')
    ap.add_argument('out', nargs='?')
    ap.add_argument('--check', action='store_true', help='only say whether openai-whisper is installed')
    ap.add_argument('--model', default='base')
    a = ap.parse_args()
    try:
        import whisper
        whisper.load_model  # another package is also called whisper
    except (ImportError, AttributeError):
        print('openai-whisper is not installed (pip install openai-whisper)', file=sys.stderr)
        sys.exit(3)
    if a.check:
        print('openai-whisper is installed')
        return
    if not (a.video and a.out):
        ap.error('VIDEO and OUT are needed')
    r = whisper.load_model(a.model).transcribe(str(a.video), word_timestamps=True, language='en', fp16=False)
    words = [{'w': w['word'].strip(), 's': round(w['start'], 3), 'e': round(w['end'], 3)}
             for seg in r['segments'] for w in seg.get('words', [])]
    Path(a.out).write_text(json.dumps({'model': f'openai-whisper {a.model}', 'text': r['text'].strip(), 'words': words}, indent=0))


if __name__ == '__main__':
    main()
