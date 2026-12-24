/** node cover.mjs <kit>/lit <frame.png> <Cairo.ttf> <out.png> [down] : the cover, a picture of the film with the title over it, as all covers of the page */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [lit, frame, font, out, down = 230] = process.argv.slice(2);
const { chromium } = (await import(pathToFileURL(path.join(lit, 'node_modules/playwright/index.js')).href)).default;
const data = (f, type) => `data:${type};base64,${fs.readFileSync(f).toString('base64')}`;
const html = `<style>
@font-face{font-family:Cairo;src:url(${data(font, 'font/ttf')});font-weight:200 1000}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;overflow:hidden;background:#1c0d06;font-family:Cairo;position:relative}
.a{position:absolute;inset:0}img{position:absolute;top:${down}px;left:0;width:1080px;-webkit-mask-image:linear-gradient(#0000,#000 22%)}
h1{position:absolute;left:40px;right:40px;top:345px;text-align:center;font-size:112px;font-weight:900;line-height:1.16;color:#fff;text-shadow:0 8px 40px #000c}
h1 b{font-weight:900;color:#ff8a3d;text-shadow:0 0 40px #ff8a3d66,0 8px 40px #000c}
p{position:absolute;left:0;right:0;top:286px;text-align:center;font-size:34px;font-weight:700;letter-spacing:1px;color:#fff;opacity:.85;text-shadow:0 2px 12px #000c}
</style><img src="${data(frame, 'image/png')}">
<div class="a" style="background:linear-gradient(#1c0d06dd 0%,#1c0d06cc 22%,#1c0d0670 33%,#1c0d0600 46%)"></div>
<div class="a" style="background:radial-gradient(ellipse 95% 70% at 50% 62%,#0000 60%,#0009 100%)"></div>
<p dir="ltr">@mizwala.ar</p><h1 dir="rtl">كيف سجين هرب<br><b>باستخدام الملح؟</b></h1>`;
const b = await chromium.launch(),
  page = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out });
await b.close();
