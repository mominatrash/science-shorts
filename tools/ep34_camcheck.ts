// ep34 camera measured with the kit's own checker (camera_check.ts): still frames, roll, field, cuts; plus the loop (last frame vs first)
import {camAt, BRIDGE_FRAMES, BR_FPS} from '../studio/src/BridgeEpisode';
import {checkCamera} from '../.claude/skills/cartoon-shorts-kit/checkers/camera_check';
const shot = (F: number) => { const c = camAt(F / BR_FPS); return {pos: [c.x, c.y, c.z] as [number, number, number], target: [c.tx, c.ty, c.tz] as [number, number, number], fov: c.fov, roll: ((c.roll ?? 0) * 180) / Math.PI}; };
// declared on purpose: the whip up to the bolt (3 f) and the flight over the clouds from 1831 to today (the brief: one shot, no cuts)
const sweeps = [{f0: 915, f1: 922}, {f0: 1150, f1: 1250}];
const r = checkCamera({frames: BRIDGE_FRAMES, shot, cuts: [], sweeps} as never);
console.log(`declared fast moves: ${sweeps.map((s) => `f${s.f0}-f${s.f1}`).join(", ")}`);
console.log(r.lines.join('\n'));
const a = shot(0), b = shot(BRIDGE_FRAMES - 1);
const d = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]);
console.log(`LOOP camera: last frame vs first, position offset ${d.toFixed(2)} m, fov ${a.fov.toFixed(1)}° vs ${b.fov.toFixed(1)}°`);
