import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { test, expect } from 'vitest';
import BrandStory from '../src/components/site/BrandStory.astro';
import { siteConfig } from '../src/config/site';
import { apps } from '../src/data/apps';

test('static mode supports video, upload and image with localized links', async () => {
  const container = await AstroContainer.create();
  const original = structuredClone(siteConfig);
  const before = apps.map((app) => app.showcase);
  try {
    Object.assign(siteConfig, {
      scrollMotion: false,
      homeVideo: { ...original.homeVideo, enabled: true, src: '/videos/test.mp4' },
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
    expect(html).toContain('src="/videos/1.mp4"');
    expect(html).toContain('src="' + apps[2].heroImage + '"');
    expect(html).toContain('href="/ja/assetscaler"');
  } finally {
    Object.assign(siteConfig, original);
    apps.forEach((app, i) => {
      app.showcase = before[i];
    });
  }
});
