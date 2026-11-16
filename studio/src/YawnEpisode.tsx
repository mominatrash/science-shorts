import React from 'react';
import {AbsoluteFill,Html5Audio,staticFile,useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {TransitionSeries,linearTiming} from '@remotion/transitions';
import {clearZoom} from './scenes/yawn/Transition';
import {CoverText,Hi,Handle} from './components/CoverText';
import {Captions as OriginalCaptions,CapLine} from './components/Captions';
import {Cerebrum as Brain} from './scenes/yawn/Brain';
import {C,MotorStrip,Pipe} from './scenes/yawn/parts';
import {B,SCENES,Stage,Phone} from './scenes/yawn/scenes';
import caps from './captions/yawn.words.json';

loadFont({family:'MizwalaCairo',url:staticFile('fonts/Cairo-Google.ttf'),weight:'200 1000'});
export const FRAMES=3331;
const F=B.map(t=>Math.round(t*60)),TR=18;
const Captions:React.FC=()=> <OriginalCaptions lines={caps as CapLine[]} t={useCurrentFrame()/60} top={300} blur={false}/>;

export const YawnEpisode:React.FC<{audio?:string}>=({audio='yawn/mix.wav'})=><AbsoluteFill style={{background:C.bg2,fontFamily:'MizwalaCairo'}}>
 <TransitionSeries>{SCENES.map((S,i)=><React.Fragment key={i}><TransitionSeries.Sequence durationInFrames={F[i+1]-F[i]+(i===SCENES.length-1?0:TR)}><S/></TransitionSeries.Sequence>{i<SCENES.length-1&&<TransitionSeries.Transition presentation={clearZoom()} timing={linearTiming({durationInFrames:TR})}/>}</React.Fragment>)}</TransitionSeries>
 <AbsoluteFill style={{background:'linear-gradient(#0a0f18ba 0%,#0a0f1866 18%,#0a0f1800 40%)',pointerEvents:'none'}}/>
 <Handle top={190} size={30} op={.55}/><Captions/>
 <Html5Audio src={staticFile(audio)}/>
</AbsoluteFill>;

export const YawnCover:React.FC=()=> <AbsoluteFill style={{background:C.bg2,fontFamily:'MizwalaCairo'}}>
 <Stage t={2.1} cam={{x:1.2,y:1.2,z:10.8,tx:0,ty:-.1,tz:0,fov:36}} focus={[.6,.1,0]} bokeh={1.4}>
  <group position={[-1.0,-.1,.05]} rotation={[0,.20,-.055]} scale={.9}><Phone t={2.1} start={.05}/></group>
  <group position={[1.05,-.02,.25]} rotation={[.16,-.55,-.06]} scale={1.05}><Brain/><MotorStrip t={1.4}/></group>
  <Pipe points={[[-.3,-.3,.3],[.2,-.24,.8],[.65,.03,.8],[1.1,.3,.4]]} color={C.orange} glow={1.2} r={.022}/>
 </Stage>
 <CoverText title={<>ليش <Hi>التثاؤب</Hi><br/>يعدي؟</>} titleSize={119}/>
 <div dir='rtl' style={{position:'absolute',bottom:230,left:0,right:0,textAlign:'center',fontSize:43,fontWeight:900,color:C.cyan,textShadow:'0 3px 20px #000'}}>21 من 29 كلب تثاوبوا!</div>
</AbsoluteFill>;
