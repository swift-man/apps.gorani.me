import { LOCALE_METADATA } from '../config/locales.mjs';

const reserved = new Set([
  'apps',
  'updates',
  'support',
  'privacy',
  'blog',
  '404',
  'index',
  'images',
  'videos',
  ...Object.keys(LOCALE_METADATA),
]);
export function catalogSlugs(paths: string[]) {
  const slugs = paths.map((path) => path.slice('./apps/'.length, -'.json'.length));
  for (const slug of slugs) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || reserved.has(slug))
      throw new Error(`Invalid or reserved app slug: ${slug}`);
  }
  if (!slugs.length) throw new Error('Missing app catalog');
  return slugs;
}

export const APP_SLUGS = catalogSlugs(Object.keys(import.meta.glob('./apps/*.json')));
export type AppSlug = string;
