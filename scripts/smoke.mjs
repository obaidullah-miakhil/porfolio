/**
 * Checks a running site: every page and local file it links to responds, each
 * page has one title and one h1, and the security headers are there.
 *
 *   npm run build && npm start          (in one terminal)
 *   npm run smoke                       (in another; TEST_URL overrides the address)
 */
const BASE = process.env.TEST_URL ?? 'http://localhost:3000';
const LOCALES = ['', '/ps', '/fa', '/ur'];
const PAGES = ['', '/research', '/projects', '/cv'];
const FILES = ['/sitemap.xml', '/robots.txt', '/manifest.webmanifest', '/models/avatar.glb'];

const failures = [];
const check = (ok, message) => ok || failures.push(message);
const linked = new Set(FILES);

await Promise.all(
  LOCALES.flatMap((locale) =>
    PAGES.map(async (page) => {
      const path = `${locale}${page}` || '/';
      const res = await fetch(BASE + path, { redirect: 'manual' });
      const html = await res.text();
      check(res.status === 200, `${path} returned ${res.status}`);
      check((html.match(/<h1[\s>]/g) ?? []).length === 1, `${path} should have exactly one h1`);
      check(/<title>[^<]{5,}<\/title>/.test(html), `${path} has no title`);
      check(html.includes(`dir="${locale ? 'rtl' : 'ltr'}"`), `${path} has the wrong text direction`);
      check(!html.includes('MISSING_MESSAGE'), `${path} is missing a translation`);
      for (const header of ['content-security-policy', 'x-content-type-options', 'referrer-policy']) {
        check(res.headers.has(header), `${path} has no ${header} header`);
      }
      for (const [, url] of html.matchAll(/(?:href|src|content)="((?:https:\/\/obaidullah\.online)?\/[^"#?]*\.[a-z0-9]{2,5})"/g)) {
        linked.add(url.replace('https://obaidullah.online', ''));
      }
    })
  )
);

await Promise.all(
  [...linked].map(async (path) => {
    const res = await fetch(BASE + path);
    check(res.ok, `${path} returned ${res.status}`);
  })
);

const missing = await fetch(`${BASE}/no-such-page`);
check(missing.status === 404, `an unknown page returned ${missing.status}, not 404`);

if (failures.length > 0) {
  console.error(`${failures.length} problem(s):\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log(`✓ ${LOCALES.length * PAGES.length} pages and ${linked.size} linked files are fine.`);
