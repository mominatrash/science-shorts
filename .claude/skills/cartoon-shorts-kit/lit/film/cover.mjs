/** The cover: a picture of the film with the title over it. Text and colour are options, so a new title takes seconds. */
import fs from 'node:fs';
import { chromium } from 'playwright';

const data = (f, type) => `data:${type};base64,${fs.readFileSync(f).toString('base64')}`,
  safe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** title: lines divided by |, the last one in `colour`; down: how far the picture is pushed down to leave room; by: the page's name */
export async function cover({ out, picture, title, by, colour, down, font }) {
  const lines = title.split('|').map(safe),
    last = lines.pop(),
    rtl = /[\u0590-\u08ff]/.test(title);
  const html = `<style>
@font-face{font-family:T;src:url(${data(font, 'font/ttf')});font-weight:200 1000}
*{margin:0;box-sizing:border-box}
body{width:1080px;height:1920px;overflow:hidden;background:#1c0d06;font-family:T;position:relative}
.a{position:absolute;inset:0}
img{position:absolute;top:${down}px;left:0;width:1080px;-webkit-mask-image:linear-gradient(#0000,#000 22%)}
h1{position:absolute;left:40px;right:40px;top:345px;text-align:center;font-size:112px;font-weight:900;line-height:1.16;color:#fff;text-shadow:0 8px 40px #000c}
b{font-weight:900;color:${safe(colour)}}
p{position:absolute;left:0;right:0;top:286px;text-align:center;font-size:34px;font-weight:700;color:#fff;opacity:.85;text-shadow:0 2px 12px #000c}
</style><img src="${data(picture, 'image/png')}">
<div class="a" style="background:linear-gradient(#1c0d06dd 0%,#1c0d06cc 22%,#1c0d0670 33%,#1c0d0600 46%)"></div>
<div class="a" style="background:radial-gradient(ellipse 95% 70% at 50% 62%,#0000 60%,#0009 100%)"></div>
<p dir="ltr">${safe(by)}</p><h1 dir="${rtl ? 'rtl' : 'ltr'}">${lines.map((l) => l + '<br>').join('')}<b>${last}</b></h1>`;
  const b = await chromium.launch();
  try {
    const page = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: out });
  } finally {
    await b.close();
  }
}
