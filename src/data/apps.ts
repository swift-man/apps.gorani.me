import { parseApp, type AppInfo } from './app-schema';

export type { AppInfo, AppPlatformGroup, AppStatus, AppTheme, LocalizedAppContent } from './app-schema';

const appSources = import.meta.glob('./apps/*.json', { eager: true, import: 'default' });

// Pages CMS only uses the editable slug to name new files. Existing URLs are immutable.
export function parseAppFile(value: unknown, path: string) {
  const slug = path
    .split('/')
    .at(-1)
    ?.replace(/\.json$/, '');
  return parseApp(value && typeof value === 'object' && !Array.isArray(value) ? { ...value, slug } : value, path);
}

export const apps: AppInfo[] = Object.entries(appSources)
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([filename, value]) => {
    const path = filename.replace('./', 'src/data/');
    return parseAppFile(value, path);
  });

export const featuredApps = [...apps].sort((a, b) => a.showcase.order - b.showcase.order);
export const getApp = (slug: string) => apps.find((app) => app.slug === slug);

const RELATED_APPS_LIMIT = 3;

/** 상세 페이지 아래에 소개할 다른 앱. 받을 수 있는 앱을 먼저 두고, 같은 상태끼리는 받은 순서를 지킨다. */
export function relatedApps(currentSlug: string, candidates: readonly AppInfo[] = apps): AppInfo[] {
  const others = candidates.filter((app) => app.slug !== currentSlug);
  return [
    ...others.filter((app) => app.status === 'released'),
    ...others.filter((app) => app.status !== 'released'),
  ].slice(0, RELATED_APPS_LIMIT);
}
