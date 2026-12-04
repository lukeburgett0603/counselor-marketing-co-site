// Runs after `astro build` (npm run build). Keeps /llms.txt and /ai-info/
// current with the site, and stops a deploy that would let them drift:
//
// 1. Every line in dist/llms.txt with no note gets the linked page's own
//    meta description, read from the built page.
// 2. FAILS if a page in the sitemap is missing from llms.txt (add it to the
//    menu/footer in src/lib/site.ts, or to EXTRA in src/pages/llms.txt.ts).
// 3. FAILS if llms.txt links a page that wasn't built.
// 4. FAILS if /ai-info/ wasn't built or is missing from the footer.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
const fail = (msg) => {
  console.error(`finish-llms: ${msg}`);
  process.exit(1);
};
if (!existsSync(join(dist, 'llms.txt'))) fail('dist/llms.txt not found (run astro build first).');

const llms = readFileSync(join(dist, 'llms.txt'), 'utf8');
const site = (llms.match(/\]\((https?:\/\/[^/)]+)\//) ?? [])[1];
if (!site) fail('could not find the site address in llms.txt.');

const pathOf = (url) => new URL(url).pathname;
const fileFor = (path) => join(dist, path.replace(/^\//, ''), path.endsWith('/') ? 'index.html' : '');
const decode = (s) =>
  s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const metaDescription = (path) => {
  const f = fileFor(path);
  if (!existsSync(f)) return null;
  const m = readFileSync(f, 'utf8').match(/<meta name="description" content="([^"]*)"/);
  return m ? decode(m[1]) : '';
};

// 1 and 3: fill notes, check every link was built.
const broken = [];
const out = llms
  .split('\n')
  .map((l) => {
    const m = l.match(/^- \[([^\]]+)\]\(([^)]+)\)(.*)$/);
    if (!m) return l;
    const path = pathOf(m[2]);
    if (/\.[a-z]+$/.test(path)) return l;
    const desc = metaDescription(path);
    if (desc === null) {
      broken.push(m[2]);
      return l;
    }
    return m[3] ? l : desc ? `${l}: ${desc}` : l;
  })
  .join('\n');
if (broken.length) fail(`llms.txt links pages that weren't built:\n  ${broken.join('\n  ')}`);

// 2: every sitemap page is listed.
const sitemaps = readdirSync(dist).filter((f) => /^sitemap-\d+\.xml$/.test(f));
const urls = sitemaps.flatMap((f) => [...readFileSync(join(dist, f), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
const listed = new Set([...out.matchAll(/\]\(([^)]+)\)/g)].map((m) => pathOf(m[1]).replace(/\/$/, '')));
const missing = urls.map(pathOf).filter((p) => p !== '/' && !listed.has(p.replace(/\/$/, '')));
if (missing.length)
  fail(
    `these sitemap pages are missing from llms.txt. Add each to the menu/footer (src/lib/site.ts) or to EXTRA in src/pages/llms.txt.ts:\n  ${missing.join('\n  ')}`,
  );

// 4: the AI info page exists and is in the footer.
const home = join(dist, 'index.html');
if (!existsSync(join(dist, 'ai-info', 'index.html'))) fail('/ai-info/ was not built.');
if (!readFileSync(home, 'utf8').includes('href="/ai-info/"')) fail('/ai-info/ is missing from the footer.');

writeFileSync(join(dist, 'llms.txt'), out);
console.log(`finish-llms: llms.txt lists all ${urls.length} sitemap pages; descriptions filled from the built pages.`);
