/**
 * Regenerates the images that are drawn from the site's own code:
 *   public/images/avatar/*.webp   posed stills of the 3D character
 *   public/og/*.jpg               share images, one per language
 *   app/icon.png, app/apple-icon.png, public/icons/*.png
 *
 * Run it after changing the avatar, his gestures, or the names and role lines:
 *   npm i --no-save esbuild playwright && node scripts/render-assets/index.mjs
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import * as esbuild from 'esbuild';
import { chromium } from 'playwright';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '../..');
const at = (...parts) => path.join(root, ...parts);

/** Seconds into each gesture that make a good still. */
const STILLS = {
  greet: 1.25,
  remember: 2,
  proud: 5,
  point: 2,
  present: 2.4,
  explain: 1.2,
  laptop: 4.9,
  farewell: 2,
};
const WIDTH = 756;
const HEIGHT = 900;

const bundle = await esbuild.build({
  entryPoints: [at('scripts/render-assets/still.ts')],
  bundle: true,
  write: false,
  format: 'iife',
  alias: { '@': at('src') },
});

const files = {
  '/still.js': [Buffer.from(bundle.outputFiles[0].contents), 'text/javascript'],
  '/model.glb': [fs.readFileSync(at('public/models/avatar.glb')), 'model/gltf-binary'],
  '/latin.woff2': [
    fs.readFileSync(
      at('node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2')
    ),
    'font/woff2',
  ],
  '/arabic.woff2': [fs.readFileSync(at('src/fonts/Vazirmatn-Variable.woff2')), 'font/woff2'],
};
const server = http
  .createServer((req, res) => {
    const file = files[req.url];
    res.setHeader('content-type', file ? file[1] : 'text/html');
    res.setHeader('access-control-allow-origin', '*');
    res.end(file ? file[0] : '<!doctype html><script src="/still.js"></script>');
  })
  .listen(0);
const origin = `http://localhost:${server.address().port}`;

const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

const decode = (url) => Buffer.from(url.split(',')[1], 'base64');

async function renderStill(gesture, seconds) {
  const page = await browser.newPage();
  await page.goto(origin);
  await page.waitForFunction('window.ready', null, { timeout: 90_000 });
  const url = await page.evaluate((args) => window.renderStill(...args), [gesture, seconds, WIDTH, HEIGHT]);
  await page.close();
  return decode(url);
}

fs.mkdirSync(at('public/images/avatar'), { recursive: true });
fs.mkdirSync(at('public/og'), { recursive: true });
fs.mkdirSync(at('public/icons'), { recursive: true });

const stills = {};
const queue = Object.entries(STILLS);
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      stills[job[0]] = await renderStill(...job);
      await sharp(stills[job[0]])
        .webp({ quality: 82, alphaQuality: 90 })
        .toFile(at(`public/images/avatar/${job[0]}.webp`));
    }
  })
);

const fonts = `
  @font-face { font-family: Latin; src: url(${origin}/latin.woff2); font-weight: 200 800; }
  @font-face { font-family: Arabic; src: url(${origin}/arabic.woff2); font-weight: 100 900; }`;

async function shot(html, width, height, file, options) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file, ...options });
  await page.close();
}

const NAMES = { en: 'Obaidullah Miakhil', fa: 'عبیدالله میاخیل', ps: 'عبیدالله میاخیل', ur: 'عبیداللہ میاخیل' };
const figure = `data:image/png;base64,${stills.greet.toString('base64')}`;

for (const [locale, name] of Object.entries(NAMES)) {
  const { identity } = JSON.parse(fs.readFileSync(at(`messages/${locale}.json`), 'utf8'));
  const rtl = locale !== 'en';
  await shot(
    `<!doctype html><html dir="${rtl ? 'rtl' : 'ltr'}"><style>${fonts}
      * { box-sizing: border-box; margin: 0; }
      body { width: 1200px; height: 630px; overflow: hidden; background: #F4F1EA; color: #141413;
             font-family: ${rtl ? 'Arabic, Latin' : 'Latin, Arabic'}; position: relative; }
      .sun { position: absolute; width: 400px; height: 400px; border-radius: 50%; background: #F04400;
             inset-inline-end: 96px; bottom: 122px; }
      .ground { position: absolute; inset-inline: 0; bottom: 0; height: 78px; background: #EDE7DB; border-top: 2px solid #141413; }
      img { position: absolute; height: 640px; inset-inline-end: 27px; bottom: -24px; ${rtl ? 'transform: scaleX(-1);' : ''} }
      .text { position: absolute; inset-inline-start: 72px; top: 0; bottom: 78px; width: 640px; display: flex;
              flex-direction: column; justify-content: center; gap: 22px; }
      h1 { font-size: ${rtl ? 92 : 104}px; line-height: ${rtl ? 1.3 : 0.95}; font-weight: 750; letter-spacing: ${rtl ? 0 : '-0.045em'}; }
      p { font-size: 34px; line-height: ${rtl ? 1.6 : 1.3}; font-weight: 600; }
      small { font-size: 25px; line-height: 1.5; color: #57544E; }
      footer { position: absolute; bottom: 21px; inset-inline-start: 72px; font-size: 25px; font-weight: 600; font-family: Latin; }
    </style>
    <div class="sun"></div><div class="ground"></div><img src="${figure}">
    <div class="text"><h1>${name}</h1><p>${identity.roleLine.replace('&', '&amp;')}</p><small>${identity.subLine}</small></div>
    <footer>obaidullah.online</footer></html>`,
    1200,
    630,
    at(`public/og/${locale}.jpg`),
    { type: 'jpeg', quality: 88 }
  );
}

const icon = (size, radius) => `<!doctype html><style>${fonts}
  * { margin: 0; } html, body { background: transparent; }
  div { width: ${size}px; height: ${size}px; border-radius: ${radius * 100}%; background: #F04400; color: #141413;
        display: grid; place-items: center; font: 800 ${size * 0.62}px/1 Latin; letter-spacing: -0.06em; }
  span { translate: -2% -4%; }</style><div><span>O.</span></div>`;
await shot(icon(96, 0.22), 96, 96, at('app/icon.png'), { omitBackground: true });
await shot(icon(180, 0), 180, 180, at('app/apple-icon.png'));
await shot(icon(192, 0), 192, 192, at('public/icons/192.png'));
await shot(icon(512, 0), 512, 512, at('public/icons/512.png'));

await browser.close();
server.close();
console.log('Rendered stills, share images and icons.');
