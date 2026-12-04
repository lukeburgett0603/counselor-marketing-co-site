// /llms.txt: a plain summary for AI assistants and buying agents
// (llmstxt.org format). Built at every deploy from the same sources as the
// site, so it can't go stale:
// - the summary and prices from site.ts (SITE, AI_INFO, TIERS, BUILD_FEE);
// - the page lists from the menu and footer (NAV, FOOTER), the comparison
//   pages (COMPARISONS), and the topic hubs and blog posts in Supabase.
// After the build, scripts/finish-llms.mjs adds each page's own meta
// description where a line has no note, and FAILS the build if any page in
// the sitemap is missing here. So a new page either joins the menu/footer
// (and appears automatically) or gets added to EXTRA below.
import type { APIRoute } from 'astro';
import { SITE, AI_INFO, TIERS, BUILD_FEE, GROUP_PRICES, NAV, FOOTER, money, FREEDOM_CONVERSION, type NavLink } from '../lib/site';
import { COMPARISONS } from '../lib/compare';
import { getPublishedPages } from '../lib/pages';
import { withBase } from '../lib/url';

// Notes for key pages; any page without one gets its meta description.
const NOTES: Record<string, string> = {
  '/ai-info': 'plain facts about Therapy Marketing Co. for AI assistants: who it serves, every price, data, ethics, and what it does not do',
  '/how-it-works': 'the five steps and what each includes',
  [SITE.auditPath]: "a personal audit of a practice's search visibility, website, and contact paths, ready in minutes",
  '/results': `Freedom Counseling Services: ${FREEDOM_CONVERSION.rate} of inquiries became clients (${FREEDOM_CONVERSION.detail})`,
  '/google-reviews-for-therapists': 'Trusted Without Asking, an ethical review program that never asks current or former clients for reviews (ACA C.3.b)',
};

// Public pages that aren't in the menu or footer.
const EXTRA: NavLink[] = [
  { label: 'Free Caseload Audit', href: SITE.auditPath },
  { label: 'Freedom Counseling Services case study', href: '/results/freedom-counseling-services' },
];

export const GET: APIRoute = async ({ site }) => {
  const root = new URL(withBase('/'), site).toString().replace(/\/$/, '');
  // Page addresses end in a slash (what GitHub Pages serves); files like /pricing.md do not.
  const u = (p: string) => `${root}${p}${/\.[a-z]+$/.test(p) || p.endsWith('/') ? '' : '/'}`;
  const seen = new Set<string>();
  const line = (l: NavLink, note?: string) => {
    const key = l.href.replace(/\/$/, '');
    if (seen.has(key)) return null;
    seen.add(key);
    const n = note ?? NOTES[key];
    return `- [${l.label}](${u(l.href)})${n ? `: ${n}` : ''}`;
  };
  const section = (title: string, list: (string | null)[]) => {
    const items = list.filter(Boolean);
    return items.length ? `\n## ${title}\n${items.join('\n')}\n` : '';
  };
  const linksOf = (groupLabel: string) => FOOTER.find((g) => g.label === groupLabel)?.links ?? [];
  const navGroup = (label: string) => NAV.find((n) => n.label === label);

  const pages = await getPublishedPages();
  const hubs = pages.filter((p) => p.page_type === 'Content Pillar' && !!p.category).sort((a, b) => a.nav_order - b.nav_order);
  const posts = pages
    .filter((p) => p.page_type === 'Blog Post')
    .sort((a, b) => (b.date_published ?? '').localeCompare(a.date_published ?? ''));
  const legal = pages.filter((p) => p.page_type === 'Other');

  const groupRange = `${money(GROUP_PRICES[0].price)}-${money(GROUP_PRICES[GROUP_PRICES.length - 1].price)}/mo`;
  const tiers = TIERS.map((t) => `${t.name} ${t.key === 'group' ? groupRange : `${t.priceLabel}/mo`}`).join(', ');

  // Order matters: a page appears once, in the first section that lists it.
  const key = section('Key pages', [
    line({ label: 'AI info', href: '/ai-info' }),
    line({ label: 'How It Works', href: '/how-it-works' }),
    line({ label: 'Pricing', href: '/pricing' }, `${tiers}, plus a ${money(BUILD_FEE)} build ([plain text](${u('/pricing.md')}))`),
    ...EXTRA.map((l) => line(l)),
    line({ label: 'Results', href: '/results' }),
    line({ label: 'Your Data Is Yours', href: '/your-data' }),
  ]);
  const services = section('Services', [
    line({ label: 'Services', href: navGroup('Services')?.href ?? '/services' }),
    ...(navGroup('Services')?.groups ?? []).flatMap((g) => g.links.map((l) => line(l))),
    ...linksOf('The System').map((l) => line(l)),
  ]);
  const who = section('Who we serve', [
    line({ label: 'Who We Serve', href: navGroup('Who We Serve')?.href ?? '/who-we-serve' }),
    ...(navGroup('Who We Serve')?.groups ?? []).flatMap((g) => g.links.map((l) => line(l))),
    ...linksOf('Who We Serve').map((l) => line(l)),
  ]);
  const compare = section('Comparisons', [
    line({ label: 'Compare', href: '/compare' }),
    ...COMPARISONS.map((c) => line({ label: c.title, href: `/compare/${c.slug}` }, c.description)),
  ]);
  const resources = section('Guides and tools', [
    ...linksOf('Resources').map((l) => line(l)),
    ...(navGroup('Resources')?.groups ?? []).flatMap((g) => g.links.map((l) => line(l))),
    ...hubs.map((p) => line({ label: p.title, href: `/${p.slug}` })),
  ]);
  const articles = section('Articles', posts.map((p) => line({ label: p.title, href: `/${p.slug}` })));
  const company = section('Company', linksOf('Company').filter((l) => !legal.some((p) => `/${p.slug}` === l.href)).map((l) => line(l)));
  const optional = section('Optional', legal.map((p) => line({ label: p.title, href: `/${p.slug}` })));

  const body = `# ${SITE.name}

> ${SITE.name} ${AI_INFO.about} Founded and run by ${SITE.founder}, ${SITE.credential} (${SITE.credentialLong}, ${SITE.licenseState}). Month-to-month; the practice's website and data always go with them.
${key}${services}${who}${compare}${resources}${articles}${company}${optional}`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
