import { parseApp, type AppInfo } from './app-schema';

export type { AppInfo, AppPlatformGroup, AppStatus, AppTheme, LocalizedAppContent } from './app-schema';

const appSources = import.meta.glob('./apps/*.json', { eager: true, import: 'default' });

export const apps: AppInfo[] = Object.entries(appSources)
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([filename, value]) => {
    const app = parseApp(value, filename);
    if (filename !== `./apps/${app.slug}.json`) throw new Error(`App slug must match filename: ${filename}`);
    return app;
  });

export const featuredApps = [...apps].sort((a, b) => a.showcase.order - b.showcase.order);
export const getApp = (slug: string) => apps.find((app) => app.slug === slug);
