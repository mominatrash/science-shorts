import {CarrotEpisode, CARROT_FRAMES} from './CarrotEpisode';
import {CarrotCover} from './CarrotCover';
import {ToonPlaneTest} from './ToonPlaneTest';
import {CloudEpisode, CLOUD_FRAMES} from './CloudEpisode';
import {SixtyEpisode, SIXTY_FRAMES} from './SixtyEpisode';
import {HandTest27} from './scenes/sixty/HandTest';
import {SixtyCover} from './scenes/sixty/SixtyCover';
import React from 'react';
import {YawnEpisode, YawnCover, FRAMES as YAWN_FRAMES} from './YawnEpisode';
import {Composition} from 'remotion';
import {HybridTest, HYBRID_FRAMES} from './HybridTest';
import {DayTest, DAY_FRAMES} from './DayTest';
import {LookTest, LOOK_FRAMES} from './LookTest';
import {DepthTest, DEPTH_FRAMES} from './DepthTest';
import {Ep1Opener, OPENER_FRAMES} from './Ep1Opener';
import {SceneWindow} from './scenes/SceneWindow';
import {SceneComet} from './scenes/SceneComet';
import {FPS, H, W} from './lib/anim';
import {Compare} from './Compare';
import {SceneBreakup} from './scenes/SceneBreakup';
import {SceneTank} from './scenes/SceneTank';
import {ScenePressure} from './scenes/ScenePressure';
import {SceneStress} from './scenes/SceneStress';
import {SceneFatigue} from './scenes/SceneFatigue';
import {SceneModern} from './scenes/SceneModern';
import {Ep1Full, FULL_FRAMES} from './Ep1Full';
import {FlyTest} from './scenes/fly/FlyTest';
import {HandTest} from './scenes/fly/HandTest';
import {FlyCover} from './scenes/fly/FlyCover';
import {FlyEpisode, FLY_FRAMES} from './FlyEpisode';
import {ThermosEpisode, THERMOS_FRAMES} from './ThermosEpisode';
import {SeaEpisode, SEA_FRAMES, SEA_FRAMES_30} from './SeaEpisode';
import {SeaCover} from './scenes/sea/SeaCover';
import {NoseEpisode, NOSE_FRAMES} from './NoseEpisode';
import {RootCanalEpisode, ROOT_FRAMES} from './RootCanalEpisode';
import {ToothCover} from './scenes/tooth/ToothCover';
import {NoseCover} from './scenes/nose/NoseCover';
import {CloudCover} from './scenes/cloud/CloudCover';
import {ChatEpisode, CHAT_FRAMES} from './ChatEpisode';
import {AcEpisode, AC_FRAMES} from './AcEpisode';
import {AcCover} from './scenes/ac/AcCover';
import {ChatCover} from './scenes/chatgpt/ChatCover';
import {ThermosCover} from './scenes/thermos/ThermosCover';
import {OilEpisode, OIL_FRAMES} from './OilEpisode';
import {OilCover} from './scenes/oil/OilCover';
import {PopcornEpisode, POPCORN_FRAMES} from './PopcornEpisode';
import {PopcornCover} from './scenes/popcorn/PopcornCover';
import {SmellEpisode, SMELL_FRAMES} from './SmellEpisode';
import {SmellCover} from './scenes/smell/SmellCover';
import {AntTest} from './scenes/ant/AntTest';
import {AntEpisode, ANT_FRAMES} from './AntEpisode';
import {AntCover} from './scenes/ant/AntCover';
import {PlaneCover} from './scenes/PlaneCover';
import {BirdTest} from './scenes/birds/BirdTest';
import {BirdsEpisode, BIRDS_FRAMES} from './BirdsEpisode';
import {BirdsCover} from './scenes/birds/BirdsCover';
import {CoffeeTest} from './scenes/coffee/CoffeeTest';
import {CoffeeCover} from './scenes/coffee/CoffeeCover';
import {CoffeeEpisode, COFFEE_FRAMES} from './CoffeeEpisode';

import {InternetTest} from './scenes/internet/InternetTest';
import {InternetEpisode, INTERNET_FRAMES} from './InternetEpisode';
import {InternetCover} from './scenes/internet/InternetCover';
import {TestCardStill} from './scenes/blindspot/TestCard';
import {BlindSpotEpisode, BLIND_FRAMES} from './BlindSpotEpisode';
import {BlindCover} from './scenes/blindspot/BlindCover';
import {Yawn1Episode, YAWN1_FRAMES} from './Yawn1Episode';
import {ArmStill} from './scenes/veins/ArmStill';
import {PainStill} from './scenes/painkiller/PainStill';
import {OrganStill} from './scenes/painkiller/OrganStill';
import {PainkillerEpisode, PAINKILLER_FRAMES} from './PainkillerEpisode';
import {PainkillerCover} from './scenes/painkiller/PainkillerCover';
import {LockTest} from './scenes/lock/LockTest';
import {LockEpisode, LOCK_FRAMES} from './LockEpisode';
import {LockCover} from './scenes/lock/LockCover';
import {RainEpisode, RAIN_FRAMES} from './RainEpisode';
import {RainCover} from './scenes/rain/RainCover';
import {TingleCover} from './scenes/tingle/TingleCover';
import {TingleLegCover} from './scenes/tingle/TingleLegCover';
import {ToonTest, TOON_TEST_FRAMES} from './scenes/toon/ToonTest';
import {TingleTest, TINGLE_TEST_FRAMES} from './scenes/tingle/TingleTest';
import {TingleWorlds, TINGLE_WORLDS_FRAMES} from './scenes/tingle/TingleWorlds';
import {TingleHero, TINGLE_HERO_FRAMES} from './scenes/tingle/TingleHero';
import {TingleEpisode, TINGLE_FRAMES} from './TingleEpisode';
import {TingleInk, TINGLE_INK_FRAMES} from './scenes/tingle/ink/TingleInk';
import {ToonYawnEpisode, TOON_YAWN_FRAMES} from './ToonYawnEpisode';
import {ToonCover} from './scenes/toon/ToonCover';
import {PainHookTest, PAIN_HOOK_TEST_FRAMES} from './scenes/painkiller/PainHookTest';
import {CrumpleTest} from './scenes/crumple/CrumpleTest';
import {CrumpleEpisode, CRUMPLE_FRAMES, CR_FPS} from './CrumpleEpisode';
import {BridgeEpisode, BRIDGE_FRAMES, BR_FPS} from './BridgeEpisode';
import {CrumpleCover} from './CrumpleCover';
import {CarPreview, WheelPreview, WheelStreet} from './scenes/crumple/WheelPreview';
import {FigPreview} from './scenes/crumple/FigPreview';

export const Root: React.FC = () => (
  <>
    <Composition id="CarrotEpisode" component={CarrotEpisode} durationInFrames={CARROT_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="CarrotCover" component={CarrotCover} durationInFrames={1} fps={60} width={1080} height={1920} />
    <Composition id="ToonPlaneTest" component={ToonPlaneTest} durationInFrames={480} fps={FPS} width={W} height={H} />
    <Composition id="HandTest27" component={HandTest27} durationInFrames={12} fps={FPS} width={W} height={H} />
    <Composition id="SixtyCover" component={SixtyCover} durationInFrames={3} fps={FPS} width={W} height={H} />
    <Composition id="SixtyEpisode" component={SixtyEpisode} durationInFrames={SIXTY_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="CloudEpisode" component={CloudEpisode} durationInFrames={CLOUD_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="ToonCover" component={ToonCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="ToonYawnEpisode" component={ToonYawnEpisode} durationInFrames={TOON_YAWN_FRAMES} fps={FPS} width={W} height={H} defaultProps={{audio: 'ep19_yawn_toon/mix.wav'}} />
    <Composition id="ToonTest" component={ToonTest} durationInFrames={TOON_TEST_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="TingleTest" component={TingleTest} durationInFrames={TINGLE_TEST_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="TingleWorlds" component={TingleWorlds} durationInFrames={TINGLE_WORLDS_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="TingleHero" component={TingleHero} durationInFrames={TINGLE_HERO_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="TingleInk" component={TingleInk} durationInFrames={TINGLE_INK_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TingleEpisode" component={TingleEpisode} durationInFrames={TINGLE_FRAMES} fps={FPS} width={W} height={H} defaultProps={{audio: 'ep20_tingling/mix.wav'}} />
    <Composition id="RainCover" component={RainCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="TingleCover" component={TingleCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="TingleLegCover" component={TingleLegCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="RainEpisode" component={RainEpisode} durationInFrames={RAIN_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="LockEpisode" component={LockEpisode} durationInFrames={LOCK_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="LockCover" component={LockCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="LockTest" component={LockTest} durationInFrames={5} fps={FPS} width={W} height={H} />
    <Composition id="ArmStill" component={ArmStill} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="PainStill" component={PainStill} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="PainkillerCover" component={PainkillerCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="OrganStill" component={OrganStill} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="PainkillerEpisode" component={PainkillerEpisode} durationInFrames={PAINKILLER_FRAMES} fps={FPS} width={W} height={H} defaultProps={{audio: 'ep12_painkiller/mix.wav'}} />
    <Composition id="PainHookTest" component={PainHookTest} durationInFrames={PAIN_HOOK_TEST_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="Yawn1Episode" component={Yawn1Episode} durationInFrames={YAWN1_FRAMES} fps={FPS} width={W} height={H} defaultProps={{audio: 'ep13_yawn1/mix.wav'}} />
    <Composition id="DepthTest" component={DepthTest} durationInFrames={DEPTH_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="LookTest" component={LookTest} durationInFrames={LOOK_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="DayTest" component={DayTest} durationInFrames={DAY_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="HybridTest" component={HybridTest} durationInFrames={HYBRID_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="YawnEpisode" component={YawnEpisode} durationInFrames={YAWN_FRAMES} fps={FPS} width={W} height={H} defaultProps={{audio: 'yawn/mix.wav'}} />
    <Composition id="YawnCover" component={YawnCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="InternetEpisode" component={InternetEpisode} durationInFrames={INTERNET_FRAMES} fps={FPS} width={W} height={H} defaultProps={{audio: 'ep8/mix.wav'}} />
    <Composition id="BlindSpotEpisode" component={BlindSpotEpisode} durationInFrames={BLIND_FRAMES} fps={FPS} width={W} height={H} defaultProps={{audio: 'ep9/mix.wav'}} />
    <Composition id="BlindCover" component={BlindCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="BlindTestCard" component={TestCardStill} durationInFrames={1} fps={FPS} width={W} height={H} defaultProps={{line: false}} />
    <Composition id="InternetCover" component={InternetCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="InternetTest"component={InternetTest} durationInFrames={10} fps={FPS} width={W} height={H} />
    <Composition id="AntEpisode" component={AntEpisode} durationInFrames={ANT_FRAMES} fps={FPS} width={W} height={H} defaultProps={{audio: 'ant/mix.wav'}} />
    <Composition id="BirdsEpisode" component={BirdsEpisode} durationInFrames={BIRDS_FRAMES} fps={FPS} width={W} height={H} defaultProps={{audio: 'birds/mix.wav'}} />
    <Composition id="BirdsCover" component={BirdsCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="BirdTest" component={BirdTest} durationInFrames={40} fps={FPS} width={W} height={H} />
    <Composition id="AntCover" component={AntCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="PlaneCover" component={PlaneCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="AntTest" component={AntTest} durationInFrames={90} fps={FPS} width={W} height={H} />
    <Composition id="SmellEpisode" component={SmellEpisode} durationInFrames={SMELL_FRAMES} fps={FPS} width={W} height={H} defaultProps={{audio: 'smell/mix.wav'}} />
    <Composition id="SmellCover" component={SmellCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="PopcornEpisode" component={PopcornEpisode} durationInFrames={POPCORN_FRAMES} fps={FPS} width={W} height={H} defaultProps={{audio: 'popcorn/mix.wav'}} />
    <Composition id="PopcornCover" component={PopcornCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="AcCover" component={AcCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="AcEpisode" component={AcEpisode} durationInFrames={AC_FRAMES} fps={FPS} width={W} height={H} defaultProps={{}} />
    <Composition id="ChatCover" component={ChatCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="ChatEpisode" component={ChatEpisode} durationInFrames={CHAT_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="OilEpisode" component={OilEpisode} durationInFrames={OIL_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="OilCover" component={OilCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="ThermosCover" component={ThermosCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="CoffeeTest" component={CoffeeTest} durationInFrames={3} fps={FPS} width={W} height={H} />
    <Composition id="CoffeeCover" component={CoffeeCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="CoffeeEpisode" component={CoffeeEpisode} durationInFrames={COFFEE_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="NoseEpisode" component={NoseEpisode} durationInFrames={NOSE_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="RootCanalEpisode" component={RootCanalEpisode} durationInFrames={ROOT_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="ToothCover" component={ToothCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="NoseCover" component={NoseCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="SeaEpisode" component={SeaEpisode} durationInFrames={SEA_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="SeaCover" component={SeaCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="CloudCover" component={CloudCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="SeaEpisode30" component={SeaEpisode} durationInFrames={SEA_FRAMES_30} fps={30} width={W} height={H} />
    <Composition id="ThermosEpisode" component={ThermosEpisode} durationInFrames={THERMOS_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="FlyEpisode" component={FlyEpisode} durationInFrames={FLY_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="FlyCover" component={FlyCover} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="HandTest" component={HandTest} durationInFrames={10} fps={FPS} width={W} height={H} defaultProps={{}} />
    <Composition id="FlyTest" component={FlyTest} durationInFrames={60} fps={FPS} width={W} height={H} defaultProps={{}} />
    <Composition id="Ep1Full" component={Ep1Full} durationInFrames={FULL_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="Ep1Opener" component={Ep1Opener} durationInFrames={OPENER_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="SceneWindow" component={SceneWindow} durationInFrames={Math.round(5.833 * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="Compare" component={Compare} durationInFrames={OPENER_FRAMES} fps={FPS} width={W} height={960} />
    <Composition id="SceneBreakup" component={SceneBreakup} durationInFrames={Math.round(6.3 * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="SceneTank" component={SceneTank} durationInFrames={Math.round(15.4 * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="ScenePressure" component={ScenePressure} durationInFrames={Math.round(11.7 * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="SceneStress" component={SceneStress} durationInFrames={Math.round(10.4 * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="SceneFatigue" component={SceneFatigue} durationInFrames={Math.round(10.4 * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="SceneModern" component={SceneModern} durationInFrames={Math.round(5.4 * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="SceneComet" component={SceneComet} durationInFrames={Math.round(9.167 * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="CrumpleEpisode" component={CrumpleEpisode} durationInFrames={CRUMPLE_FRAMES} fps={CR_FPS} width={W} height={H} />
    <Composition id="BridgeEpisode" component={BridgeEpisode} durationInFrames={BRIDGE_FRAMES} fps={BR_FPS} width={W} height={H} />
    <Composition id="CrumpleCover" component={CrumpleCover} durationInFrames={1} fps={CR_FPS} width={W} height={H} />
    <Composition id="FigPreview" component={FigPreview} durationInFrames={1} fps={CR_FPS} width={1440} height={1340} />
    <Composition id="WheelPreview" component={WheelPreview} durationInFrames={1} fps={CR_FPS} width={W} height={H} />
    <Composition id="WheelStreet" component={WheelStreet} durationInFrames={1} fps={CR_FPS} width={W} height={H} />
    <Composition id="CarPreview" component={CarPreview} durationInFrames={3} fps={CR_FPS} width={W} height={H} defaultProps={{view: 0}} />
    <Composition id="CrumpleTest" component={CrumpleTest} durationInFrames={2} fps={30} width={W} height={H} />
  </>
);
