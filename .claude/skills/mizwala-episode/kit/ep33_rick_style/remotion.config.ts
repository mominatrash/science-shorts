import {Config} from '@remotion/cli/config';

// WebGL على كرت الشاشة (ضروري لمشاهد three.js على ويندوز)
Config.setChromiumOpenGlRenderer('angle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setConcurrency(2);
Config.setCodec('h264');
Config.setCrf(16);
Config.setPixelFormat('yuv420p');
// big scanned models + HDRI load on each tab's first frame
Config.setDelayRenderTimeoutInMilliseconds(120000);
