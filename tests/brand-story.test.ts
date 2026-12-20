import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { test, expect } from 'vitest';
import BrandStory from '../src/components/site/BrandStory.astro';
import { siteConfig } from '../src/config/site';
import { catalogSlugs } from '../src/data/app-slugs';
import { apps, featuredApps } from '../src/data/apps';

test('showcase store links identify their app to screen readers', async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(BrandStory, { props: { locale: 'ko' } });
  const links = html.match(/<a\b[^>]*class="store-button[^"]*"[^>]*>.*?<\/a>/gs) ?? [];
  const released = featuredApps.filter((app) => app.appStoreUrl);
  expect(links).toHaveLength(released.length);
  for (const app of released) {
    const link = links.find((item) => item.includes(`href="${app.appStoreUrl}"`));
    expect(link?.match(/<span class="sr-only"[^>]*>([^<]+)<\/span>/)?.[1].trim()).toBe(`${app.name}:`);
  }
});

test('static mode supports video, upload and image with localized links', async () => {
  const container = await AstroContainer.create();
  const original = structuredClone(siteConfig);
  const before = apps.map((app) => app.showcase);
  try {
    Object.assign(siteConfig, {
      scrollMotion: false,
      homeVideo: { ...original.homeVideo, scrub: false, enabled: true, src: '/videos/test.mp4' },
    });
    apps.forEach((app, i) => {
      app.showcase = {
        ...app.showcase,
        video: i < 2 ? '/videos/' + i + '.mp4' : '',
        externalUrl: i === 0 ? 'https://example.com/test.mp4' : '',
      };
    });
    const html = await container.renderToString(BrandStory, { props: { locale: 'ja' } });
    expect(html).not.toContain('data-scene=');
    expect(html).toContain('src="/videos/test.mp4"');
    expect(html).toContain('src="https://example.com/test.mp4"');
    expect(html).not.toContain('src="/videos/0.mp4"');
    if (apps[1]) expect(html).toContain('src="/videos/1.mp4"');
    if (apps[2]) expect(html).toContain('src="' + apps[2].heroImage + '"');
    expect(html).toContain(`href="/ja/${apps[0].slug}"`);
  } finally {
    Object.assign(siteConfig, original);
    apps.forEach((app, i) => {
      app.showcase = before[i];
    });
  }
});

test('discover new slugs and reject route collisions', () => {
  expect(catalogSlugs(['./apps/fifth-app.json'])).toEqual(['fifth-app']);
  for (const slug of ['blog', 'en', 'Bad', 'bad/slug', '404'])
    expect(() => catalogSlugs(['./apps/' + slug + '.json'])).toThrow();
});
test('all apps remain reachable in an expanded catalog', async () => {
  const container = await AstroContainer.create();
  const count = featuredApps.length;
  const original = siteConfig.homeVideo.enabled;
  try {
    Object.assign(siteConfig.homeVideo, { enabled: false });
    for (let i = 0; i < 12; i++) featuredApps.push({ ...apps[0], slug: 'sample-' + i });
    const html = await container.renderToString(BrandStory, { props: { locale: 'ko' } });
    expect(html).toContain('ribbon catalog');
    expect(html.match(/href="\/sample-11"/g)).toHaveLength(2);
  } finally {
    featuredApps.splice(count);
    Object.assign(siteConfig.homeVideo, { enabled: original });
  }
});
