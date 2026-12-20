import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { preview } from 'vite';

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } });
try {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ baseURL: server.resolvedUrls.local[0], reducedMotion: 'reduce' });
      page.setDefaultTimeout(5000);
      for (const prefix of ['/', '/en/', '/ja/']) {
        for (const [slug, action] of [
          ['andromeda-17k', '.store-button'],
          ['answer-by-chance', '.coming-soon-badge'],
        ]) {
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
                await nav.locator('[href="#features"]').click();
                await page.waitForFunction(() => {
                  const title = document.querySelector('#features h2').getBoundingClientRect();
                  const bottom = document.querySelector('.product-nav').getBoundingClientRect().bottom;
                  const root = getComputedStyle(document.documentElement);
                  const header = parseFloat(root.getPropertyValue('--header-height'));
                  return title.top >= Math.max(bottom, header) - 1 && title.bottom <= innerHeight;
                });
              }
            }
          }
        }
      }

      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto('/en/answer-by-chance/');
      const slider = page.getByRole('slider', { name: 'Turn the page' });
      await slider.waitFor();
      await slider.scrollIntoViewIfNeeded();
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
      await page.setViewportSize({ width: 961, height: 500 });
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
  await server.close();
}
