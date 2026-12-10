import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill} from 'remotion';
import {CW, CH, PPM, drawFig, LOOKS, REST, Face, Pose, Look} from './fig';

/** contact sheet of the figure looks: front, head turns, side stance, back (ep33 style check) */
const Cell: React.FC<{look: Look; pose: Pose; face: Face; label: string}> = ({look, pose, face, label}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext('2d')!; drawFig(c, look, pose, face); }, [look, pose, face]);
  return (
    <div style={{width: 340, height: 640, position: 'relative'}}>
      <canvas ref={ref} width={CW * PPM} height={CH * PPM} style={{width: 340, height: 340 * CH / CW, position: 'absolute', top: 40, left: 0}} />
      <div style={{position: 'absolute', top: 0, width: '100%', textAlign: 'center', fontSize: 30, color: '#222', fontFamily: 'Cairo'}}>{label}</div>
    </div>
  );
};
const F: Face = {eyes: 'lid', mouth: 'line', brow: 0.2};
export const FigPreview: React.FC = () => {
  const walk = (ph: number): Pose => ({...REST, walk: ph, stride: 1});
  const cells: [Look, Pose, Face, string][] = [
    [LOOKS.engineer, REST, F, 'قدّام'],
    [LOOKS.engineer, REST, {...F, look: 1}, 'بيطلّع يمين'],
    [LOOKS.chief, REST, {eyes: 'angry', mouth: 'frown', brow: -0.8, look: -1}, 'بيطلّع شمال'],
    [LOOKS.boss, {...REST, side: 1, L: {a1: 0.1, a2: 0.3}, R: {a1: 0.2, a2: 0.5}}, {eyes: 'lid', mouth: 'frown', brow: 0.3, look: 1, sweat: 1}, 'واقف عجنب'],
    [LOOKS.coworker, {...walk(1.2), side: -1}, {...F, look: -1}, 'ماشي عجنب'],
    [LOOKS.engineer, {...walk(0.6), back: true}, F, 'من ورا'],
    [LOOKS.salesman, {...REST, side: 1, kneel: 1, R: {a1: 1.5, a2: 0.2}, L: {a1: 0.6, a2: -1.2}}, {eyes: 'smug', mouth: 'grin', brow: 0.6, look: 0.9}, 'قاعد عرجل ونص'],
    [LOOKS.chief, {...REST, back: true}, F, 'من ورا'],
  ];
  return (
    <AbsoluteFill style={{background: '#e9eef3', display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start', padding: 20, gap: 10}}>
      {cells.map(([l, p, f, t], i) => <Cell key={i} look={l} pose={p} face={f} label={t} />)}
    </AbsoluteFill>
  );
};
