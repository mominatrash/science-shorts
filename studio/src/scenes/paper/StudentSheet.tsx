import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill} from 'remotion';
import {drawStudent, drawProf, REST2, Pose2, STUDENT_PALS, StudentPal, PROF_PALS} from '../../char/Char2D';

const A = (a1: number, a2: number) => ({a1, a2});
const PP = (o: Partial<Pose2>): Pose2 => ({...REST2, ...o});
const M = STUDENT_PALS.mizwala;
type Item = {name: string; draw: (c: CanvasRenderingContext2D) => void; pal?: StudentPal};
const ITEMS: Item[] = [
  {name: STUDENT_PALS.mizwala.name, draw: (c) => drawStudent(c, PP({L: A(0.22, 0.12), R: A(0.3, 0.5)}), 'happy', 'smile', 0.3, STUDENT_PALS.mizwala), pal: STUDENT_PALS.mizwala},
  {name: STUDENT_PALS.mustard.name, draw: (c) => drawStudent(c, PP({L: A(0.22, 0.12), R: A(0.3, 0.5)}), 'happy', 'smile', 0.3, STUDENT_PALS.mustard), pal: STUDENT_PALS.mustard},
  {name: STUDENT_PALS.teal.name, draw: (c) => drawStudent(c, PP({L: A(0.22, 0.12), R: A(0.3, 0.5)}), 'happy', 'smile', 0.3, STUDENT_PALS.teal), pal: STUDENT_PALS.teal},
  {name: 'تفكير (قعدت تحسب)', draw: (c) => drawStudent(c, PP({L: A(0.25, 0.4), tilt: 0.06}), 'lidded', 'line', 0.9, M, 'chin')},
  {name: 'فرحانة (12 طيّة!)', draw: (c) => drawStudent(c, PP({L: A(2.45, 2.9), R: A(2.3, 2.8)}), 'happy', 'grin', 0.4, M)},
  {name: 'صدمة', draw: (c) => drawStudent(c, PP({L: A(1.25, 2.95), R: A(1.25, 2.95)}), 'shock', 'O', 1.0, M)},
];

const Cell: React.FC<{item: Item; x: number; y: number}> = ({item, x, y}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext('2d')!; item.draw(c); }, [item]);
  const sw = item.pal ? [item.pal.sweater[1], item.pal.skirt[0], item.pal.hair[0], item.pal.tie, item.pal.pencil, item.pal.tights] : [];
  return (
    <div style={{position: 'absolute', left: x, top: y, width: 340}}>
      <div dir="rtl" style={{fontFamily: 'Cairo', fontWeight: 800, fontSize: 30, color: '#1b2430', textAlign: 'center'}}>{item.name}</div>
      <canvas ref={ref} width={952} height={1400} style={{width: 340, height: 500}} />
      <div style={{display: 'flex', gap: 8, justifyContent: 'center'}}>
        {sw.map((c, i) => <div key={i} style={{width: 44, height: 44, background: c, border: '2px solid #1b2430', borderRadius: 6}} />)}
      </div>
    </div>
  );
};

export const StudentSheet: React.FC = () => (
  <AbsoluteFill style={{background: '#d8cdb8'}}>
    <div dir="rtl" style={{position: 'absolute', top: 40, width: '100%', textAlign: 'center', fontFamily: 'Cairo', fontWeight: 900, fontSize: 52, color: '#1b2430'}}>بريتني — 3 خيارات ألوان</div>
    {ITEMS.slice(0, 3).map((it, i) => <Cell key={i} item={it} x={20 + i * 350} y={130} />)}
    <div dir="rtl" style={{position: 'absolute', top: 1010, width: '100%', textAlign: 'center', fontFamily: 'Cairo', fontWeight: 900, fontSize: 44, color: '#1b2430'}}>تعابير (بلون A)</div>
    {ITEMS.slice(3).map((it, i) => <Cell key={i} item={it} x={20 + i * 350} y={1080} />)}
  </AbsoluteFill>
);

// للمقارنة بالحجم: البروفيسور
export const profDraw = (c: CanvasRenderingContext2D) => drawProf(c, REST2, 'neutral', 'smile', 0, 1, PROF_PALS.bold);
