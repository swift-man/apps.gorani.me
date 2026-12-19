import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, test } from 'vitest';
import AppScene from '../src/components/apps/AppScene.astro';
import { apps } from '../src/data/apps';

test.each(apps)('renders one decorative product scene for $slug', async (app) => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(AppScene, { props: { app, locale: 'ko', motion: true } });
  expect(html).toContain('data-scene="product"');
  expect(html).toContain('aria-hidden="true"');
  expect(html.match(/class="(exports|sky|rush|book)"/g)).toHaveLength(1);
  const layers = { assetscaler: 'tick', 'andromeda-17k': 'wave', 'word-rush': 'combo', 'answer-by-chance': 'bookmark' };
  expect(html).toContain(`class="${layers[app.slug]}"`);
  if (app.slug === 'answer-by-chance') expect(html.match(/class="leaf"/g)).toHaveLength(3);
  const content = {
    assetscaler: '@3x',
    'andromeda-17k': '21:17',
    'word-rush': '달',
    'answer-by-chance': '천천히',
  } as const;
  expect(html).toContain(content[app.slug]);
  const japanese = await container.renderToString(AppScene, { props: { app, locale: 'ja', motion: true } });
  if (app.slug === 'answer-by-chance') expect(japanese).toContain('ゆっくりでいい。');
  if (app.slug === 'word-rush') expect(japanese).toContain('>月</kbd>');
  const still = await container.renderToString(AppScene, { props: { app, locale: 'en', motion: false } });
  expect(still).not.toContain('data-scene=');
  if (app.slug === 'answer-by-chance') expect(still).toContain('Take your time.');
  if (app.slug === 'word-rush') expect(still).toContain('>M</kbd>');
});
