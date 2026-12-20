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
      await page.goto('/en/answer-by-chance/');
      const slider = page.getByRole('slider', { name: 'Turn the page' });
      await slider.waitFor();
      await page.evaluate(() => document.fonts.ready.then(() => true));
      for (const time of [0.975, 0.982, 0.975]) {
        await page.locator('[data-scene="product"]').evaluate((scene, time) => {
          const stage = scene.querySelector('[data-product]');
          const header = parseFloat(getComputedStyle(stage).top);
          const rect = scene.getBoundingClientRect();
          window.scrollTo({
            top: scrollY + rect.top - header + (rect.height - stage.getBoundingClientRect().height) * time,
            behavior: 'instant',
          });
        }, time);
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
  await server.close();
}
