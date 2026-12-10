"""The ten Rick's Clips Shorts as compare.py and patterns.py need them, read from ../research.

- shots(): one row per reference shot (164). It carries:
  - the stage-3 per-shot picture aggregates (shot_frame_aggregates, measured by the stage-1 tools that measure.py ports);
  - the incoming transition;
  - held frames on source frame pairs (update_rate_per_shot, level 'source').
- videos(): one row per reference video. It carries the video table with its audio columns.
- patterns(): the pattern registry (P, R, O and U records)."""
from functools import lru_cache
from pathlib import Path
import json

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent / 'research'
DATA = ROOT / 'results/stage_03_patterns/data'
REGISTRY = ROOT / 'results/stage_03_patterns/registry'


@lru_cache(None)
def shots():
    agg = pd.read_csv(DATA / 'shot_frame_aggregates.csv', low_memory=False)
    tr = pd.read_csv(DATA / 'transitions.csv', low_memory=False)[['to_shot', 'type3', 'mix_dur_s']]
    agg = agg.merge(tr.rename(columns={'to_shot': 'shot_id', 'type3': 'transition_in', 'mix_dur_s': 'transition_in_mix_s'}),
                    on='shot_id', how='left')
    up = pd.read_csv(DATA / 'update_rate_per_shot.csv')
    up = up[up.level == 'source'][['shot_id', 'n_pairs', 'n_new_content', 'share_no_change', 'new_content_rate_per_s',
                                   'hold_run_max']]
    agg = agg.merge(up.rename(columns={'n_pairs': 'upd_n_pairs', 'n_new_content': 'upd_n_new',
                                       'share_no_change': 'upd_share_no_change',
                                       'new_content_rate_per_s': 'upd_new_content_rate_per_s',
                                       'hold_run_max': 'upd_hold_run_max'}), on='shot_id', how='left')
    return agg.sort_values(['video', 'start_f24']).reset_index(drop=True)


@lru_cache(None)
def videos():
    v = pd.read_csv(DATA / 'videos.csv')
    a = pd.read_csv(DATA / 'audio_per_video.csv')
    a = a[['video'] + [c for c in a.columns if c.startswith('audio.')]]
    return v.merge(a, on='video', how='left').set_index('video')


@lru_cache(None)
def patterns():
    p = pd.read_csv(REGISTRY / 'patterns.csv')
    p['per_video'] = [json.loads(x) if isinstance(x, str) and x.startswith('{') else {} for x in p.per_video]
    return p.set_index('id')
