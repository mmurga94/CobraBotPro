const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const path = require('path');
const FPS = 30, DUR = 37;
const only = process.argv[2] ? process.argv[2].split(',').map(Number) : null;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.join(__dirname, 'ad.html'));
  const frames = only ? only.map(s => Math.round(s * FPS)) : [...Array(FPS * DUR).keys()];
  for (const f of frames) {
    await p.evaluate(t => window.render(t), f / FPS);
    await p.screenshot({ path: path.join(__dirname, only ? `preview_${f}.png` : `frames/f${String(f).padStart(4, '0')}.png`) });
  }
  await b.close();
})();
