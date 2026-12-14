// prints the ep34 sound track as lines "<start seconds> <file under public/> <volume>" plus "dur <seconds>",
// so the cloud render can mix it with ffmpeg in a minute instead of stepping a browser through every frame
import {BRIDGE_DUR, HAS_VO, SFX34} from '../studio/src/BridgeEpisode';
console.log(`dur ${BRIDGE_DUR}`);
if (HAS_VO) console.log('0 ep34_bridge/vo.wav 1');
for (const [t, file, vol] of SFX34) console.log(`${Math.max(0, t).toFixed(3)} ${file.includes('/') ? file : `ep33_crumple/sfx/${file}.mp3`} ${vol}`);
// loudness: Rick's sits at about -14 LUFS with the voice; with no voice yet the beds alone go lower so they don't roar
console.log(`lufs ${HAS_VO ? -14 : -20}`);
