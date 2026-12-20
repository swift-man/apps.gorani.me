import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, test } from 'vitest';
import AppScene from '../src/components/apps/AppScene.astro';
import { appSchema } from '../src/data/app-schema';
import { apps } from '../src/data/apps';

test.each(apps)('renders one controllable product scene for $slug', async (app) => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(AppScene, { props: { app, locale: 'ko', motion: true } });
  expect(html).toContain('data-scene="product"');
  expect(html).toContain('aria-hidden="true"');
  expect(html).toContain('type="range"');
  expect(html).toContain('data-scene-range');
  expect(html.match(/class="(exports|sky|rush|book|montage)"/g)).toHaveLength(1);
  const layers = { gallery: 'halo', scale: 'tick', cosmos: 'wave', typing: 'combo', book: 'bookmark' };
  expect(html).toContain(`class="${layers[app.detailScene]}"`);
  if (app.detailScene === 'book') expect(html.match(/class="leaf"/g)).toHaveLength(3);
  const content = {
    gallery: app.screenshots[0].src,
    scale: '@3x',
    cosmos: '21:17',
    typing: '달',
    book: '천천히',
  } as const;
  expect(html).toContain(content[app.detailScene]);
  const japanese = await container.renderToString(AppScene, { props: { app, locale: 'ja', motion: true } });
  if (app.detailScene === 'book') expect(japanese).toContain('ゆっくりでいい。');
  if (app.detailScene === 'typing') expect(japanese).toContain('>月</kbd>');
  const still = await container.renderToString(AppScene, { props: { app, locale: 'en', motion: false } });
  expect(still).not.toContain('data-scene=');
  if (app.detailScene === 'book') expect(still).toContain('Take your time.');
  if (app.detailScene === 'typing') expect(still).toContain('>M</kbd>');
});

test('new apps default to a montage for one or many screenshots', async () => {
  const container = await AstroContainer.create();
  const detailScene = appSchema.shape.detailScene.parse(undefined);
  expect(detailScene).toBe('gallery');
  expect(appSchema.shape.theme.parse(undefined)).toBe('neutral');
  expect(appSchema.shape.detailScene.safeParse('unknown').success).toBe(false);
  for (const count of [1, 8]) {
    const app = {
      ...apps[0],
      slug: 'sample-app',
      detailScene,
      screenshots: Array.from({ length: count }, () => apps[0].screenshots[0]),
    };
    const html = await container.renderToString(AppScene, { props: { app, locale: 'en', motion: true } });
    expect(html.match(/class="still"/g)).toHaveLength(count);
    expect(html).toContain('data-product="gallery"');
    expect(html).toContain('data-icon-label="App icon"');
  }
});
