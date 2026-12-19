import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { createServer } from 'vite';
import yaml from 'js-yaml';

import { LOCALE_METADATA } from '../src/config/locales.mjs';

const config = yaml.load(readFileSync('.pages.yml', 'utf8'));
const appCollection = config.content?.find((entry) => entry.name === 'apps');
const siteSettings = config.content?.find((entry) => entry.name === 'site_settings');
const appMedia = config.media?.find((entry) => entry.name === 'app_images');
const homeVideoMedia = config.media?.find((entry) => entry.name === 'home_videos');
const siteImageMedia = config.media?.find((entry) => entry.name === 'site_images');

assert.equal(appCollection?.type, 'collection');
assert.equal(appCollection?.path, 'src/data/apps');
assert.equal(appCollection?.filename, '{fields.slug}.json');
assert.equal(appCollection?.format, 'json');
assert.deepEqual(appCollection?.operations, { create: true, rename: false, delete: false });
assert.deepEqual(appCollection?.view?.sort, ['name']);
assert.deepEqual(appCollection?.view?.default, { sort: 'name', order: 'asc' });
assert.equal(config.settings?.content?.merge, true);
assert.equal(appMedia?.input, 'public/images/apps');
assert.equal(appMedia?.output, '/images/apps');
assert.equal(homeVideoMedia?.input, 'public/videos');
assert.equal(homeVideoMedia?.output, '/videos');
assert.deepEqual(homeVideoMedia?.categories, ['video']);
assert.deepEqual(homeVideoMedia?.extensions, ['mp4']);
assert.equal(homeVideoMedia?.rename, 'safe');
assert.equal(siteImageMedia?.input, 'public');
assert.equal(siteImageMedia?.output, '/');
assert.equal(siteImageMedia?.rename, 'safe');
assert.deepEqual(siteImageMedia?.categories, ['image']);
assert.deepEqual(siteImageMedia?.extensions, ['avif', 'gif', 'jpeg', 'jpg', 'png', 'svg', 'webp']);
assert.equal(siteSettings?.type, 'file');
assert.equal(siteSettings?.path, 'src/data/site.json');
assert.equal(siteSettings?.format, 'json');

const appFiles = readdirSync('src/data/apps')
  .filter((filename) => filename.endsWith('.json'))
  .sort();

assert.ok(appFiles.length > 0, 'Pages CMS requires at least one app JSON file');

function resolveFields(field) {
  if (field.component) {
    const component = config.components?.[field.component];
    assert.ok(component, `Unknown Pages CMS component: ${field.component}`);
    return component.fields;
  }
  return field.fields;
}

function assertEditorCoversValue(fields, value, fieldPath) {
  assert.ok(Array.isArray(fields), `${fieldPath} must define editor fields`);
  // Pages CMS omits optional fields that have never been set on new entries.
  assert.deepEqual(
    new Set(Object.keys(value)),
    new Set(fields.filter((field) => field.required || field.name in value).map((field) => field.name)),
    `${fieldPath} fields must match the Pages CMS editor schema`
  );

  for (const field of fields) {
    const fieldValue = value[field.name];
    const nestedFields = resolveFields(field);
    if (!nestedFields || (!field.required && fieldValue == null)) continue;

    if (Array.isArray(fieldValue)) {
      for (const [index, item] of fieldValue.entries()) {
        assertEditorCoversValue(nestedFields, item, `${fieldPath}.${field.name}[${index}]`);
      }
    } else {
      assertEditorCoversValue(nestedFields, fieldValue, `${fieldPath}.${field.name}`);
    }
  }
}

const site = JSON.parse(readFileSync('src/data/site.json', 'utf8'));
assertEditorCoversValue(siteSettings.fields, site, 'src/data/site.json');

const homeVideoField = siteSettings.fields.find((field) => field.name === 'homeVideo');
const detailVideoField = appCollection.fields.find((field) => field.name === 'detailVideo');
for (const field of [homeVideoField, detailVideoField]) {
  const byName = (name) => field.fields.find((entry) => entry.name === name);
  assert.equal(byName('scrub').type, 'boolean');
  assert.equal(byName('hold').default, 'medium');
  assert.deepEqual(
    byName('hold').options.values.map((item) => item.name),
    ['off', 'short', 'medium', 'long']
  );
  assert.equal(byName('uploadedFile').options.media, 'home_videos');
  assert.equal(
    byName('externalUrl').pattern.regex,
    homeVideoField.fields.find((entry) => entry.name === 'externalUrl').pattern.regex
  );
}
const sourceModeField = homeVideoField.fields.find((field) => field.name === 'sourceMode');
const uploadedFileField = homeVideoField.fields.find((field) => field.name === 'uploadedFile');
const externalUrlField = homeVideoField.fields.find((field) => field.name === 'externalUrl');
const posterField = homeVideoField.fields.find((field) => field.name === 'poster');
assert.deepEqual(
  sourceModeField?.options?.values.map((option) => option.name),
  ['upload', 'external']
);
assert.equal(uploadedFileField?.type, 'file');
assert.equal(uploadedFileField?.options?.media, 'home_videos');
assert.deepEqual(uploadedFileField?.options?.categories, ['video']);
assert.deepEqual(uploadedFileField?.options?.extensions, ['mp4']);
assert.equal(uploadedFileField?.options?.rename, 'safe');
assert.equal(externalUrlField?.type, 'string');
const server = await createServer({
  appType: 'custom',
  logLevel: 'silent',
  server: { middlewareMode: true, watch: null },
});
try {
  const { optionalHttpsUrl } = await server.ssrLoadModule('/src/data/site-schema.ts');
  const videoPattern = new RegExp(externalUrlField.pattern.regex);
  for (const url of [
    '',
    'https://cdn.example.org/video.mp4',
    'https://player.vimeo.com/progressive_redirect/playback/123',
  ]) {
    assert.ok(videoPattern.test(url), url);
    assert.ok(optionalHttpsUrl.safeParse(url).success, url);
  }
  for (const url of [
    'https://youtu.be/abc',
    'https://www.youtube.com/watch?v=abc',
    'https://vimeo.com/123',
    'https://player.vimeo.com/video/123',
    'https://cdn.example.org/my video.mp4',
    'https://cdn.example.org/a\\b.mp4',
    'https:foo',
  ]) {
    assert.ok(!videoPattern.test(url), url);
    assert.ok(!optionalHttpsUrl.safeParse(url).success, url);
  }
} finally {
  await server.close();
}
assert.equal(posterField?.type, 'image');
assert.equal(posterField?.options?.media, 'site_images');
assert.deepEqual(posterField?.options?.extensions, ['avif', 'gif', 'jpeg', 'jpg', 'png', 'svg', 'webp']);
assert.equal(posterField?.options?.rename, 'safe');

const slugPattern = new RegExp(appCollection.fields.find((field) => field.name === 'slug').pattern.regex);
for (const slug of [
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
])
  assert.ok(!slugPattern.test(slug));
assert.ok(slugPattern.test('blog-reader'));
const showcase = appCollection.fields.find((field) => field.name === 'showcase');
assert.deepEqual(
  showcase.fields.map((field) => field.name),
  ['order', 'effect', 'backdrop', 'video', 'externalUrl']
);
assert.deepEqual(
  showcase.fields.find((field) => field.name === 'externalUrl').pattern.regex,
  externalUrlField.pattern.regex
);
const contentField = appCollection.fields.find((field) => field.name === 'content');
assert.deepEqual(
  new Set(contentField.fields.map((field) => field.name)),
  new Set(Object.keys(LOCALE_METADATA)),
  'Pages CMS content locales must match the site locale configuration'
);

for (const filename of appFiles) {
  const app = JSON.parse(readFileSync(path.join('src/data/apps', filename), 'utf8'));
  assertEditorCoversValue(appCollection.fields, app, filename);
  assert.deepEqual(
    new Set(Object.keys(app.content)),
    new Set(Object.keys(LOCALE_METADATA)),
    `${filename} must contain every configured locale`
  );
}

console.log(`Pages CMS configuration validated for site settings and ${appFiles.length} app files.`);
