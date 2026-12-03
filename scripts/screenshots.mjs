// Takes screenshots of every page (phone + desktop, light + dark) from the production build.
// Used by .github/workflows/screenshots.yml so changes can be reviewed visually.
// Run locally: npm run build && npx vite preview --port 4173 & node scripts/screenshots.mjs
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const BASE = process.env.BASE_URL ?? 'http://localhost:4173/dev-reference/';
const OUT = 'shots';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;

/** Topic ids, read from each topic's index.tsx (the top-level `  id: '…'` line). */
async function topicIds() {
  const ids = [];
  for (const dir of await readdir('src/topics', { withFileTypes: true })) {
    if (!dir.isDirectory() || dir.name.startsWith('_')) continue;
    const source = await readFile(`src/topics/${dir.name}/index.tsx`, 'utf8');
    const match = /^ {2}id: '([^']+)'/m.exec(source);
    if (match) ids.push(match[1]);
  }
  return ids;
}

const VIEWPORTS = [
  { name: 'phone', width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: 'desktop', width: 1280, height: 820, deviceScaleFactor: 1 },
];

const routes = ['', 'search', ...(await topicIds())].filter((r) => !ONLY || ONLY.includes(r || 'home'));
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();

for (const scheme of ['light', 'dark']) {
  for (const { name, width, height, ...device } of VIEWPORTS) {
    const viewport = { width, height };
    const context = await browser.newContext({ viewport, ...device, colorScheme: scheme, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', (error) => console.error(`[${name}/${scheme}] page error:`, error.message));
    for (const route of routes) {
      await page.goto(`${BASE}#${route}`);
      await page.waitForSelector('main h1');
      await page.waitForTimeout(300);
      // Report anything wider than the screen (horizontal overflow breaks phone layouts).
      const layout = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const wide = [...document.querySelectorAll('body *')]
          .filter((el) => el.getBoundingClientRect().right > vw + 1)
          .slice(0, 5)
          .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} → ${Math.round(el.getBoundingClientRect().right)}px`);
        return { innerWidth: window.innerWidth, clientWidth: vw, scrollWidth: document.documentElement.scrollWidth, wide };
      });
      if (name === 'phone' && scheme === 'light') console.log(`[layout] ${route || 'home'}`, JSON.stringify(layout));
      const file = `${OUT}/${route || 'home'}-${name}-${scheme}.png`;
      // Phones: the first two screens; desktop: the first screen.
      await page.screenshot({
        path: file,
        clip: { x: 0, y: 0, width: viewport.width, height: name === 'phone' ? viewport.height * 2 : viewport.height },
        fullPage: name === 'phone',
      });
      console.log('saved', file);
    }
    await context.close();
  }
}
await browser.close();
