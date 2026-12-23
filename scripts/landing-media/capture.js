/* eslint-disable no-await-in-loop, no-restricted-syntax, no-console, import/no-unresolved, import/no-extraneous-dependencies */
// Films the real app with made-up data for the landing page, in Thai and
// English. Writes public/landing/*. Re-run it when the screens it shows change:
//
//   NEXT_PUBLIC_SUPABASE_URL=https://demo.supabase.co \
//   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=demo npx next build
//   npx http-server out --port 4173 --silent &
//   node scripts/landing-media/capture.js
//
// Needs ffmpeg, and a Chromium: `npx playwright install chromium`, or point
// CHROMIUM_PATH at one. Every Supabase call is answered here, so no real account or
// data is ever involved.
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { chromium } = require('playwright');

const { sampleRows } = require('./sampleData');

const BASE_URL = process.env.BASE_URL || 'http://localhost:4173';
const OUT_DIR = path.join(__dirname, '../../public/landing');
const NOW = '2026-12-23T12:00:00+07:00';
const VIEWPORT = { width: 390, height: 780 };

const USER = {
  id: '00000000-0000-4000-8000-000000000001',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'demo@example.com',
};
const session = () => {
  const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const exp = Math.floor(new Date(NOW).getTime() / 1000) + 10 * 365 * 86400;
  return {
    access_token: `${encode({ alg: 'HS256' })}.${encode({
      sub: USER.id,
      exp,
    })}.demo`,
    refresh_token: 'demo',
    token_type: 'bearer',
    expires_in: 86400,
    expires_at: exp,
    user: USER,
  };
};

const mockSupabase = async (context, lang) => {
  const rows = sampleRows(lang);
  await context.route('https://demo.supabase.co/**', async (route) => {
    const request = route.request();
    const table = new URL(request.url()).pathname.split('/').pop();
    const headers = { 'access-control-allow-origin': '*' };
    if (request.method() === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: {
          ...headers,
          'access-control-allow-headers': '*',
          'access-control-allow-methods': '*',
        },
      });
      return;
    }
    if (request.method() !== 'GET') {
      const body = request.postDataJSON();
      await route.fulfill({
        status: 201,
        headers,
        json: Array.isArray(body) ? body : { id: 'new', ...body },
      });
      return;
    }
    const url = new URL(request.url());
    let json = table === 'user' ? USER : rows[table] ?? [];
    if (Array.isArray(json)) {
      json = json.slice(Number(url.searchParams.get('offset') ?? 0));
    }
    await route.fulfill({ headers, json });
  });
};

const openApp = async (browser, lang) => {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 2,
    hasTouch: true,
    locale: lang === 'th' ? 'th-TH' : 'en-GB',
    timezoneId: 'Asia/Bangkok',
    serviceWorkers: 'block',
  });
  await mockSupabase(context, lang);
  await context.addInitScript(
    ([savedSession, savedLang]) => {
      localStorage.setItem('sb-demo-auth-token', JSON.stringify(savedSession));
      localStorage.setItem('msb_lang', savedLang);
      // The scrollbar isn't there on a phone.
      document.addEventListener('DOMContentLoaded', () => {
        const style = document.createElement('style');
        style.textContent = `::-webkit-scrollbar{display:none}
          .demo-tap{position:fixed;z-index:9999;width:44px;height:44px;margin:-22px;border-radius:50%;
          background:rgb(30 30 30/.28);border:2px solid rgb(255 255 255/.85);pointer-events:none;
          animation:demo-tap .6s ease-out forwards}
          @keyframes demo-tap{0%{transform:scale(1.5);opacity:0}35%{transform:scale(1);opacity:1}
          60%{transform:scale(.85);opacity:1}100%{transform:scale(1.2);opacity:0}}`;
        document.head.append(style);
      });
    },
    [session(), lang]
  );
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(NOW));
  await page.goto(BASE_URL);
  await page.locator('nav button').first().waitFor();
  await page.getByText('฿').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  return { context, page };
};

const tab = (page, index) => page.locator('nav button').nth(index);

const webp = (png, name) =>
  execFileSync('ffmpeg', [
    ...['-y', '-loglevel', 'error', '-i', png],
    ...['-c:v', 'libwebp', '-quality', '86', path.join(OUT_DIR, name)],
  ]);

const captureStills = async (browser, lang, tmp) => {
  const { context, page } = await openApp(browser, lang);
  const shoot = async (name) => {
    const png = path.join(tmp, `${name}-${lang}.png`);
    await page.waitForTimeout(700);
    await page.screenshot({ path: png });
    webp(png, `${name}-${lang}.webp`);
  };

  await shoot('overview');
  await tab(page, 1).click();
  await shoot('graph');
  await tab(page, 3).click();
  await shoot('tax');
  await tab(page, 4).click();
  await page
    .getByRole('button', { name: lang === 'th' ? /แผนที่เงิน/ : /money map/i })
    .click();
  await shoot('map');
  await context.close();
};

const captureVideo = async (browser, lang, tmp) => {
  const { context, page } = await openApp(browser, lang);
  const frames = [];
  const cdp = await context.newCDPSession(page);
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const file = path.join(tmp, `${lang}-${frames.length}.jpg`);
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
    frames.push({ file, at: metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });

  const tap = async (locator) => {
    const box = await locator.boundingBox();
    await page.evaluate(
      ([x, y]) => {
        const dot = document.createElement('div');
        dot.className = 'demo-tap';
        dot.style.left = `${x}px`;
        dot.style.top = `${y}px`;
        document.documentElement.append(dot);
        setTimeout(() => dot.remove(), 700);
      },
      [box.x + box.width / 2, box.y + box.height / 2]
    );
    await page.waitForTimeout(350);
    await locator.click();
  };

  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 92,
    maxWidth: VIEWPORT.width * 2,
    maxHeight: VIEWPORT.height * 2,
  });
  const started = Date.now() / 1000;
  await page.waitForTimeout(1300);
  await tap(tab(page, 2));
  await page.waitForTimeout(900);
  await page.locator('#tx-amount').pressSequentially('120', { delay: 170 });
  await page.waitForTimeout(400);
  await tap(
    page.getByRole('button', {
      name: lang === 'th' ? 'ต้องการ' : 'Wants',
      exact: true,
    })
  );
  await page.waitForTimeout(500);
  await tap(page.locator('#tx-note'));
  await page
    .locator('#tx-note')
    .pressSequentially(
      lang === 'th' ? 'กาแฟกับเพื่อน' : 'Coffee with friends',
      {
        delay: 60,
      }
    );
  await page.waitForTimeout(500);
  await tap(page.locator('[role=dialog] button[type=submit]'));
  await page.waitForTimeout(900);
  // Show the new row land in the list.
  await page.evaluate(() => window.scrollTo({ top: 330, behavior: 'smooth' }));
  await page.waitForTimeout(2200);
  await tap(tab(page, 1));
  await page.waitForTimeout(1500);
  await tap(page.getByRole('tab').nth(1));
  await page.waitForTimeout(2200);
  await cdp.send('Page.stopScreencast');
  const ended = Date.now() / 1000;
  await context.close();

  // Chrome only sends a frame when something changed, so each one is held
  // until the next.
  const list = frames
    .map(({ file, at }, i) => {
      const from = i === 0 ? started : at;
      const until = frames[i + 1]?.at ?? ended;
      return `file '${file}'\nduration ${Math.max(0.001, until - from)}`;
    })
    .concat(`file '${frames[frames.length - 1].file}'`)
    .join('\n');
  const listFile = path.join(tmp, `${lang}.txt`);
  fs.writeFileSync(listFile, list);
  const target = path.join(OUT_DIR, `demo-${lang}.mp4`);
  execFileSync('ffmpeg', [
    ...['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0'],
    ...['-i', listFile, '-vf', 'fps=30,scale=640:-2:flags=lanczos'],
    ...['-c:v', 'libx264', '-crf', '25', '-preset', 'slow', '-tune'],
    ...['animation', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', target],
  ]);
  const poster = path.join(tmp, `poster-${lang}.png`);
  execFileSync('ffmpeg', [
    ...['-y', '-loglevel', 'error', '-i', target, '-frames:v', '1', poster],
  ]);
  webp(poster, `demo-poster-${lang}.webp`);
  console.log(lang, frames.length, 'frames');
};

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'landing-media-'));
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
  });
  try {
    for (const lang of ['th', 'en']) {
      await captureStills(browser, lang, tmp);
      await captureVideo(browser, lang, tmp);
    }
  } finally {
    await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})();
