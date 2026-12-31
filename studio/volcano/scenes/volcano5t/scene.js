import { seenFrom } from '../../parts/props.js';
import * as island from '../volcano/scene.js';
import { KEYS } from './camera.mjs';

export const build = (o) => {
  seenFrom(KEYS);
  return island.build(o);
};
