import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { chromium, webkit } from 'playwright';
import { preview } from 'vite';
import { galleryServer } from './browser-fixture.mjs';

const prefixes = ['/', '/en/', '/ja/'];
const examples = [
  ['andromeda-17k', '.store-button'],
  ['answer-by-chance', '.coming-soon-badge'],
];
const pages = prefixes.flatMap((prefix) => examples.map(([slug]) => prefix + slug + '/'));
pages.push('/en/word-rush/');
const sources = [
  'src/data/site.json',
  ...new Set(pages.map((path) => 'src/data/apps/' + path.split('/').at(-2) + '.json')),
  'src/components/apps/AppScene.astro',
  'src/scripts/scroll-scenes.ts',
  'src/views/AppDetailPage.astro',
  'src/assets/styles/site.css',
];
for (const path of pages) {
  const file = 'dist' + path + 'index.html';
  const output = statSync(file, { throwIfNoEntry: false });
  assert.ok(output?.isFile(), 'Missing ' + file + '. Run pnpm build before pnpm test:browser.');
  for (const source of sources) {
    assert.ok(statSync(source).mtimeMs <= output.mtimeMs, source + ' changed since build. Run pnpm build again.');
  }
}

async function scrollScene(page, target) {
  await page.locator('[data-scene="product"]').evaluate((scene, time) => {
    const stage = scene.querySelector('[data-product]');
    const header = parseFloat(getComputedStyle(stage).top);
    const rect = scene.getBoundingClientRect();
    window.scrollTo({
      top: scrollY + rect.top - header + (rect.height - stage.getBoundingClientRect().height) * time,
      behavior: 'instant',
    });
  }, target);
  await page.waitForFunction((target) => {
    const time = Number(document.querySelector('[data-scene="product"]').style.getPropertyValue('--progress'));
    return Math.abs(time - target) < 0.001;
  }, target);
}

async function checkTransitions(page, galleryURL) {
  await page.goto(galleryURL);
  await page.getByRole('slider').waitFor();
  // Index 0 is the icon. The first two screenshots cross at about 39.12%.
  for (const [time, expected] of [
    [0.122, 0],
    [0.128, 1],
    [0.389, 1],
    [0.394, 2],
    [0.389, 1],
    [0.122, 0],
  ]) {
    await scrollScene(page, time);
    const state = await page.locator('.montage').evaluate(async (el) => {
      const images = [...el.querySelectorAll('img')];
      const opacity = images.map((img) => Number(getComputedStyle(img).opacity));
      const selected = opacity.indexOf(Math.max(...opacity));
      const image = images[selected];
      await image.decode();
      if (!image.complete || !image.naturalWidth) throw new Error('Gallery image unavailable: ' + image.src);
      const input = document.querySelector('[data-scene-range]');
      const labels = [input.dataset.iconLabel, ...JSON.parse(input.dataset.captions)];
      return [selected, labels.indexOf(input.getAttribute('aria-valuetext').split(', ').slice(1).join(', '))];
    });
    assert.deepEqual(state, [expected, expected], 'Gallery image and announcement at ' + time);
  }
  await page.goto('/en/word-rush/');
  await page.getByRole('slider').waitFor();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  for (const [time, expected] of [
    [0.286, ''],
    [0.291, 'M'],
    [0.385, 'M'],
    [0.39, 'MO'],
    [0.385, 'M'],
  ]) {
    await scrollScene(page, time);
    const state = await page.locator('.keys').evaluate((el) => {
      // AppScene.astro: an untouched key starts at 0.22 before --hit increases.
      const idleOpacity = 0.22;
      const typed = [...el.querySelectorAll('kbd')]
        .filter((key) => Number(getComputedStyle(key).opacity) > idleOpacity)
        .map((key) => key.textContent)
        .join('');
      const label = document.querySelector('[data-scene-range]').getAttribute('aria-valuetext');
      return [typed, label.split(', ')[1] || ''];
    });
    assert.deepEqual(state, [expected, expected], 'Typed keys and announcement at ' + time);
  }
}

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } });
let gallery;
try {
  gallery = await galleryServer();
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ baseURL: server.resolvedUrls.local[0], reducedMotion: 'reduce' });
      page.setDefaultTimeout(5000);
      for (const prefix of prefixes) {
        for (const [slug, action] of examples) {
          await page.goto(prefix + slug + '/');
          const nav = page.locator('.product-nav');
          await nav.locator(action).waitFor();
          for (const width of [960, 961]) {
            for (const height of [480, 481]) {
              await page.setViewportSize({ width, height });
              const context = [engine.name(), prefix, slug, width, height].join(' ');
              assert.equal(await nav.locator('.jump:visible').count(), width > 960 ? 3 : 0, context);
              assert.equal(
                await nav.evaluate((el) => getComputedStyle(el).position),
                height > 480 ? 'sticky' : 'static',
                context
              );
              assert.ok(await nav.locator('.shell').evaluate((el) => el.scrollWidth <= el.clientWidth), context);
              if (width > 960) {
                for (const id of ['features', 'screenshots', 'faq']) {
                  const heading = page.locator('#' + id + ' h2').first();
                  await heading.waitFor();
                  await nav.locator('[href="#' + id + '"]').click();
                  await page.waitForFunction(
                    (element) => {
                      const title = element.getBoundingClientRect();
                      const bottom = document.querySelector('.product-nav').getBoundingClientRect().bottom;
                      const root = getComputedStyle(document.documentElement);
                      const header = parseFloat(root.getPropertyValue('--header-height'));
                      return title.top >= Math.max(bottom, header) - 1 && title.bottom <= innerHeight;
                    },
                    await heading.elementHandle()
                  );
                }
              }
            }
          }
        }
      }

      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.setViewportSize({ width: 961, height: 800 });
      await checkTransitions(page, gallery.resolvedUrls.local[0]);
      await page.goto('/en/answer-by-chance/');
      const slider = page.getByRole('slider', { name: 'Turn the page' });
      await slider.waitFor();
      await page.evaluate(() => document.fonts.ready.then(() => true));
      for (const time of [0.975, 0.982, 0.975]) {
        await scrollScene(page, time);
        await page.waitForFunction((target) => {
          const time = Number(document.querySelector('[data-scene="product"]').style.getPropertyValue('--progress'));
          const label = document.querySelector('[data-scene-range]').getAttribute('aria-valuetext');
          const color = getComputedStyle(document.querySelector('.book .right')).color;
          const visible = target >= 0.98;
          return (
            Math.abs(time - target) < 0.001 &&
            label === Math.round(time * 10000) / 100 + '%' + (visible ? ', Take your time.' : '') &&
            (color === 'rgb(66, 42, 21)') === visible
          );
        }, time);
      }
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const check = async (value, description) => {
        await page.waitForFunction(
          ([value, description]) => {
            const input = document.querySelector('[data-scene-range]');
            const color = getComputedStyle(document.querySelector('.book .right')).color;
            const fullyVisible = color === 'rgb(66, 42, 21)';
            const expectAnswer = value >= 98;
            return (
              input.valueAsNumber === value &&
              input.getAttribute('aria-valuetext') === description &&
              fullyVisible === expectAnswer
            );
          },
          [value, description]
        );
      };
      await slider.press('End');
      await slider.press('ArrowLeft');
      await slider.press('ArrowLeft');
      await check(98, '98%, Take your time.');
      await slider.press('ArrowLeft');
      await check(97, '97%');
      await page.setViewportSize({ width: 961, height: 780 });
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await check(97, '97%');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await check(100, '100%, Take your time.');
      await slider.press('Home');
      await check(0, '0%');
      assert.doesNotMatch(await page.locator('[data-product]').ariaSnapshot(), /Take your time/);
      console.log(engine.name(), 'navigation and scene checks passed');
    } finally {
      await browser.close();
    }
  }
} finally {
  await Promise.all([server.close(), gallery?.close()]);
}
