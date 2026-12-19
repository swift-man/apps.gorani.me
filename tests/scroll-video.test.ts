import { expect, test } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { filmProgress } from '../src/scripts/scroll-video';
import { videoSchema } from '../src/data/site-schema';
import { appSchema } from '../src/data/app-schema';
import HomeVideo from '../src/components/site/HomeVideo.astro';
import { siteConfig } from '../src/config/site';

test('pinned timeline spans the hold distance and reverses', () => {
  expect([200, 71, -729, -1529, -2000, -729].map((top) => filmProgress(top, 2329, 800, 71, true))).toEqual([
    0, 0, 0.5, 1, 1, 0.5,
  ]);
  expect(filmProgress(450, 200, 900, 0, false)).toBeCloseTo(270 / 740);
});
test('detail video is optional, rejects invalid media and supports upload or external', () => {
  const schema = appSchema.shape.detailVideo;
  expect(schema.parse(undefined)).toBeUndefined();
  expect(schema.parse({})?.enabled).toBe(false);
  expect(schema.safeParse({ enabled: true }).success).toBe(false);
  expect(schema.safeParse({ enabled: true, uploadedFile: '/videos/../bad.mp4' }).success).toBe(false);
  expect(schema.parse({ enabled: true, uploadedFile: '/videos/a.mp4' })?.scrub).toBe(true);
  expect(schema.parse({ enabled: true, sourceMode: 'external', externalUrl: 'https://example.com/a.mp4' })?.hold).toBe(
    'medium'
  );
  expect(schema.safeParse({ hold: 'unknown' }).success).toBe(false);
});
test('scrubbing avoids autoplay and loop and renders fallback controls', async () => {
  const container = await AstroContainer.create();
  const settings = videoSchema.parse({
    enabled: true,
    sourceMode: 'upload',
    uploadedFile: '/videos/a.mp4',
    scrub: true,
    loop: true,
    autoplay: true,
    muted: false,
    controls: false,
    hold: 'short',
  });
  const html = await container.renderToString(HomeVideo, {
    props: { video: { ...settings, src: settings.uploadedFile }, label: 'Preview', fallbackText: 'Video' },
  });
  expect(html.includes('data-scrub="short"')).toBe(siteConfig.scrollMotion);
  const tag = html.match(/<video\b[^>]*>/)?.[0];
  expect(tag).toMatch(/\scontrols(?:[=\s>]|$)/);
  expect(tag).toContain('src="/videos/a.mp4"');
  expect(tag).not.toMatch(/\s(?:data-home-video|autoplay|loop)\b/);
});
