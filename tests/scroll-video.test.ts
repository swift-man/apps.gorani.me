import { expect, test, vi } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { filmProgress, setupScrollVideos } from '../src/scripts/scroll-video';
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
  expect(schema.parse({ scrub: null })?.scrub).toBe(true);
  expect(schema.parse({ scrub: false })?.scrub).toBe(false);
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

test.each([0, 0.0005, 0.001])('scroll video waits for full coverage and rewinds to start %s', (start) => {
  const media = new EventTarget();
  const motion = Object.assign(new EventTarget(), { matches: true });
  let end = 0;
  let first = 0;
  let top = 300;
  const video = Object.assign(media, {
    parentElement: {},
    controls: true,
    paused: true,
    played: { length: 0 },
    pause: vi.fn(),
    duration: NaN,
    currentTime: 0,
    seekable: {
      get length() {
        return end > 0 ? 1 : 0;
      },
      start: () => first,
      end: () => end,
    },
  });
  let active = false;
  const scene = {
    querySelector: () => video,
    hasAttribute: () => active,
    toggleAttribute: (_: string, value: boolean) => (active = value),
    getBoundingClientRect: () => ({ top, height: 200 }),
  };
  vi.stubGlobal('document', { querySelectorAll: () => [scene] });
  vi.stubGlobal(
    'window',
    Object.assign(new EventTarget(), { matchMedia: () => motion, innerHeight: 800, clearTimeout })
  );
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '0px', position: 'relative' }));
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  function notify(name: string) {
    media.dispatchEvent(new Event(name));
    frames.shift()?.(0);
  }
  try {
    setupScrollVideos();
    expect(active).toBe(false);
    expect(video.controls).toBe(true);
    video.duration = 10;
    end = 2;
    notify('loadedmetadata');
    expect(active).toBe(false);
    expect(video.controls).toBe(true);
    expect(video.currentTime).toBe(0);
    end = 7;
    notify('progress');
    expect(active).toBe(false);
    first = 0.002;
    end = 10;
    notify('progress');
    expect(active).toBe(false);
    expect(video.controls).toBe(true);
    first = start;
    notify('progress');
    expect(active).toBe(true);
    expect(video.currentTime).toBeCloseTo(5, 2);
    video.currentTime = 2;
    notify('seeked');
    expect(video.currentTime).toBe(2);
    notify('progress');
    expect(video.currentTime).toBeCloseTo(5, 2);
    top = 800;
    window.dispatchEvent(new Event('scroll'));
    frames.shift()?.(0);
    expect(video.currentTime).toBe(start);
    end = 2;
    notify('progress');
    expect(active).toBe(false);
    expect(video.controls).toBe(true);
    end = 10;
    notify('progress');
    expect(active).toBe(true);
    motion.matches = false;
    motion.dispatchEvent(new Event('change'));
    expect(active).toBe(false);
    expect(video.controls).toBe(true);
  } finally {
    vi.unstubAllGlobals();
  }
});

test('a stalled seek restores manual controls and completed seeks cancel the timeout', () => {
  vi.useFakeTimers();
  let active = false;
  const video = Object.assign(new EventTarget(), {
    parentElement: {},
    paused: true,
    played: { length: 0 },
    pause: vi.fn(),
    duration: 10,
    controls: true,
    seeking: true,
    seekable: { length: 1, start: () => 0, end: () => 10 },
  });
  const scene = {
    querySelector: () => video,
    hasAttribute: () => active,
    toggleAttribute: (_: string, value: boolean) => (active = value),
  };
  vi.stubGlobal('document', { querySelectorAll: () => [scene] });
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal(
    'window',
    Object.assign(new EventTarget(), {
      matchMedia: () => Object.assign(new EventTarget(), { matches: true }),
      setTimeout,
      clearTimeout,
    })
  );
  try {
    setupScrollVideos();
    video.dispatchEvent(new Event('seeking'));
    vi.advanceTimersByTime(4000);
    video.seeking = false;
    video.dispatchEvent(new Event('seeked'));
    expect(vi.getTimerCount()).toBe(0);
    video.seeking = true;
    video.dispatchEvent(new Event('seeking'));
    vi.advanceTimersByTime(4999);
    expect(active).toBe(true);
    vi.advanceTimersByTime(1);
    video.dispatchEvent(new Event('progress'));
    expect(active).toBe(false);
    expect(video.controls).toBe(true);
  } finally {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});

test.each([
  { paused: false, played: 0, delayed: false },
  { paused: true, played: 1, delayed: false },
  { paused: false, played: 0, delayed: true },
])('manual playback before activation is preserved: %o', ({ paused, played, delayed }) => {
  const video = Object.assign(new EventTarget(), {
    parentElement: {},
    paused: delayed || paused,
    played: { length: played },
    controls: true,
    pause: vi.fn(),
    duration: delayed ? NaN : 10,
    seekable: { length: 1, start: () => 0, end: () => 10 },
  });
  const scene = { querySelector: () => video, hasAttribute: () => false, toggleAttribute: vi.fn() };
  vi.stubGlobal('document', { querySelectorAll: () => [scene] });
  vi.stubGlobal('window', { matchMedia: () => Object.assign(new EventTarget(), { matches: true }) });
  try {
    setupScrollVideos();
    video.paused = paused;
    video.duration = 10;
    video.dispatchEvent(new Event('loadedmetadata'));
    expect(scene.toggleAttribute).not.toHaveBeenCalled();
    expect(video.pause).not.toHaveBeenCalled();
    expect(video.controls).toBe(true);
  } finally {
    vi.unstubAllGlobals();
  }
});
