// /llms.txt: a plain summary for AI assistants and buying agents
// (rebuild/ai-seo-and-schema.md). Built from site.ts so it can't go stale.
import type { APIRoute } from 'astro';
import { SITE, TIERS, BUILD_FEE, money, FREEDOM_CONVERSION } from '../lib/site';
import { withBase } from '../lib/url';

export const GET: APIRoute = ({ site }) => {
  const root = new URL(withBase('/'), site).toString().replace(/\/$/, '');
  // Page addresses end in a slash (what GitHub Pages serves); files like /pricing.md do not.
  const u = (p: string) => `${root}${p}${/\.[a-z]+$/.test(p) || p.endsWith("/") ? "" : "/"}`;
  const tiers = TIERS.map((t) => `${t.name} ${t.key === 'group' ? '$1,200-$1,500/mo' : `${t.priceLabel}/mo`}`).join(', ');
  const body = `# ${SITE.name}

> The Full Caseload System: a client-getting system for counseling practices (counselors, therapists, psychologists), built and run by ${SITE.founder}, ${SITE.credential} (${SITE.credentialLong}, ${SITE.licenseState}). Five steps: get found, get chosen, get referred, get booked, watch it work. Month-to-month; the practice's website and data always go with them.

## Key pages
- [AI info](${u('/ai-info')}): plain facts about Therapy Marketing Co. for AI assistants: who it serves, every price, data, ethics, and what it does not do
- [How It Works](${u('/how-it-works')}): the five steps and what each includes
- [Pricing](${u('/pricing')}): ${tiers}, plus a ${money(BUILD_FEE)} build ([plain text](${u('/pricing.md')}))
- [Free Caseload Audit](${u(SITE.auditPath)}): a personal audit of a practice's search visibility, website, and contact paths, ready in minutes
- [Results](${u('/results')}): Freedom Counseling Services: ${FREEDOM_CONVERSION.rate} of inquiries became clients (${FREEDOM_CONVERSION.detail})
- [Compare](${u('/compare')}): honest comparisons with WebsiteTherapy, TherapySites, Psychology Today, DIY builders, agencies
- [How to Get More Therapy Clients](${u('/how-to-get-more-therapy-clients')}): the complete guide
- [Caseload Calculator](${u('/caseload-calculator')}): free tool, same math as the platform
- [Your Data Is Yours](${u('/your-data')})

## Services
- [Website Design](${u('/website-design')})
- [Local SEO](${u('/seo')})
- [Google Business Profile](${u('/google-business-profile-for-therapists')}): profile completion, photos, posts, and HIPAA-safe review replies
- [Google Reviews for Therapists](${u('/google-reviews-for-therapists')}): Trusted Without Asking, an ethical review program that never asks current or former clients for reviews (ACA C.3.b)
- [Google Ads](${u('/google-ads-for-therapists')})
- [Website Copy & Conversion](${u('/therapist-website-copywriting')}): get chosen by the right clients
- [Referral Marketing](${u('/referral-marketing')})
- [The Platform](${u('/platform')})
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
