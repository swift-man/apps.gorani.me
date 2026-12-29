import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, test } from 'vitest';
import RelatedApps from '../src/components/apps/RelatedApps.astro';
import { apps, relatedApps, type AppInfo, type AppStatus } from '../src/data/apps';

const sample = (slug: string, status: AppStatus): AppInfo => ({ ...apps[0], slug, status });
const catalog = [
  sample('a', 'coming-soon'),
  sample('b', 'released'),
  sample('c', 'coming-soon'),
  sample('d', 'released'),
  sample('e', 'released'),
];
const slugs = (current: string, candidates?: AppInfo[]) => relatedApps(current, candidates).map((app) => app.slug);

test('released apps come before upcoming apps and keep their order', () => {
  expect(slugs('a', catalog)).toEqual(['b', 'd', 'e']);
  expect(slugs('d', catalog)).toEqual(['b', 'e', 'a']);
});

test('small catalogs show every other app and never the current one', () => {
  expect(slugs('a', catalog.slice(0, 2))).toEqual(['b']);
  expect(slugs('a', catalog.slice(0, 1))).toEqual([]);
});

test('detail pages never drop a released app in favor of an upcoming one', async () => {
  const container = await AstroContainer.create();
  for (const { slug } of apps) {
    const picked = relatedApps(slug);
    const skipped = apps.filter((app) => app.slug !== slug && !picked.includes(app));
    if (picked.some((app) => app.status !== 'released'))
      expect(skipped.filter((app) => app.status === 'released')).toEqual([]);

    const html = await container.renderToString(RelatedApps, { props: { locale: 'en', currentSlug: slug } });
    for (const app of picked) expect(html).toContain(`href="/en/${app.slug}"`);
    for (const app of skipped) expect(html).not.toContain(`href="/en/${app.slug}"`);
    expect(html).not.toContain(`href="/en/${slug}"`);
  }
});
