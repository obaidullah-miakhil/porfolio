import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { profile, countPublications, getFeaturedPublication, getGrade } from '../content/profile';
import { isRtlLocale, locales } from '../i18n/routing';
import { buildHomeJsonLd, buildLanguageAlternates, buildPageMetadata, buildResearchJsonLd } from './seo';

const root = path.resolve(import.meta.dirname, '../..');
const inPublic = (url: string) => fs.existsSync(path.join(root, 'public', url));

test('identity and the published paper', () => {
  assert.equal(profile.name, 'Obaidullah Miakhil');
  assert.equal(profile.emailPrimary, 'obaidullah.miakhil.khan@gmail.com');
  const paper = getFeaturedPublication();
  assert.equal(paper.doi, '10.3389/frhs.2026.1927175');
  assert.ok(paper.bibtex?.includes('@article{jadoon2026claimdenial'));
});

test('publications match the academic CV: one published, three under review, three in preparation', () => {
  assert.equal(countPublications('published'), 1);
  assert.equal(countPublications('review'), 3);
  assert.equal(countPublications('preparation'), 3);
});

test('grades read cleanly out of their labels', () => {
  assert.equal(getGrade('ms-ai'), '4.00');
  assert.equal(getGrade('high-school'), '92.98%');
});

test('every local file the content links to exists', () => {
  const files = [
    profile.academicCvPath,
    profile.resumePath,
    profile.profilePhoto,
    ...profile.certifications.map((c) => c.url),
    ...profile.talksAndConferences.map((t) => t.url),
    ...profile.websitesBuilt.map((w) => w.desktopImage),
    ...locales.map((l) => `/og/${l}.jpg`),
  ].filter((url): url is string => Boolean(url?.startsWith('/')));
  for (const file of files) assert.ok(inPublic(file), `missing public${file}`);
});

test('every translation has exactly the same keys, and balanced accent markers', () => {
  const load = (l: string) => JSON.parse(fs.readFileSync(path.join(root, 'messages', `${l}.json`), 'utf8'));
  const flatten = (node: Record<string, unknown>, prefix = ''): [string, string][] =>
    Object.entries(node).flatMap(([k, v]) =>
      typeof v === 'string' ? [[prefix + k, v] as [string, string]] : flatten(v as Record<string, unknown>, `${prefix}${k}.`)
    );
  const english = flatten(load('en')).map(([k]) => k).sort();
  for (const locale of locales) {
    const entries = flatten(load(locale));
    assert.deepEqual(entries.map(([k]) => k).sort(), english, `${locale} keys`);
    for (const [key, text] of entries) {
      assert.ok(text.trim(), `${locale} ${key} is empty`);
      assert.equal((text.match(/\*/g) ?? []).length % 2, 0, `${locale} ${key} has an unbalanced *`);
    }
  }
});

test('locale routing: English reads left to right, Pashto, Dari and Urdu right to left', () => {
  assert.deepEqual(locales.map(isRtlLocale), [false, true, true, true]);
});

test('language alternates cover every locale and x-default', () => {
  const alternates = buildLanguageAlternates('/research');
  assert.ok(alternates.en.endsWith('/research'));
  assert.ok(alternates.ps.endsWith('/ps/research'));
  assert.ok(alternates.fa.endsWith('/fa/research'));
  assert.ok(alternates.ur.endsWith('/ur/research'));
  assert.equal(alternates['x-default'], alternates.en);
});

test('page metadata: canonical URL and a share image per language', () => {
  const metadata = buildPageMetadata({ locale: 'fa', pathname: '/cv', title: 'CV', description: 'x' });
  assert.ok(String(metadata.alternates?.canonical).endsWith('/fa/cv'));
  assert.ok(JSON.stringify(metadata.openGraph).includes('/og/fa.jpg'));
});

test('structured data describes the person and the paper', () => {
  const home = JSON.stringify(buildHomeJsonLd('en'));
  assert.ok(home.includes('"ProfilePage"') && home.includes('"Person"'));
  assert.ok(home.includes('Sino-Pak Center'));
  const article = buildResearchJsonLd();
  assert.equal(article['@type'], 'ScholarlyArticle');
  assert.equal(article.identifier.value, '10.3389/frhs.2026.1927175');
});
