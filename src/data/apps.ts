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
