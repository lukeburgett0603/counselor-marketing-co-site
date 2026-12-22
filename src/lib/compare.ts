// Compare pages, one per competitor (Tally's format, Luke 2026-12-04):
// a short version, "Pick them if / Pick us if", one table grouped by the five
// steps plus price, terms and support, price and support in plain words,
// FAQs, and the date checked with sources.
//
// RULES
// - Every competitor fact comes from rebuild/competitors/competitor-data.yaml
//   (read from their own site on the date shown). Re-verify before changing.
// - Name their real strengths, say who they fit, never disparage. "Not
//   listed" means their site doesn't say, never "they don't do it".
// - Our column is built from site.ts (US below), so a price or plan change
//   there updates every comparison. Keep AI_INFO in step too.
// - Cells starting with "✓" render a check, "✗" a cross; anything else is a note.
import {
  SITE, STEPS, TIERS, BUILD_FEE, CONNECT_FEE, CONNECT, GROUP_PRICES, ADDONS, BUILD_INCLUDES, TIER_MATRIX, planPriceLine,
  DATA_PROMISE, HIPAA_ANSWER, AI_INFO, money,
} from './site';

// ---------------------------------------------------------------- staleness guard
// RULE (Luke, 2026-12-04): whenever TMC's offer, prices, services, promises,
// positioning or name change, these pages are reviewed in the same change so
// they never contradict the rest of the site. Prices in our column come from
// site.ts automatically, but the wording (short version, Pick us if, price
// math, strengths, FAQs) has to be read again by a person.
//
// How it's enforced: REVIEWED_AGAINST is a fingerprint of everything TMC says
// about itself in site.ts. If site.ts changes, the production build fails
// until someone reviews every comparison against the new facts and pastes in
// the new fingerprint printed in the error. Never update the fingerprint
// without that review.
export const REVIEWED_AGAINST = 'vphe93';
// 1m63q0o (2026-12-18): Fill Plan added to our column and AI info; every page reviewed, no contradictions.
const tmcFacts = JSON.stringify({
  SITE: { name: SITE.name, founder: SITE.founder, credential: SITE.credential, licenseState: SITE.licenseState },
  STEPS, TIERS, BUILD_FEE, CONNECT_FEE, CONNECT, GROUP_PRICES, ADDONS, BUILD_INCLUDES, TIER_MATRIX, DATA_PROMISE, HIPAA_ANSWER, AI_INFO,
});
let h = 5381;
for (let i = 0; i < tmcFacts.length; i++) h = ((h * 33) ^ tmcFacts.charCodeAt(i)) >>> 0;
export const TMC_FACTS_FINGERPRINT = h.toString(36);
if (TMC_FACTS_FINGERPRINT !== REVIEWED_AGAINST) {
  const msg =
    `Compare pages are out of date: TMC's offer in site.ts changed (fingerprint ${TMC_FACTS_FINGERPRINT}, ` +
    `pages reviewed against ${REVIEWED_AGAINST}). Review every comparison in src/lib/compare.ts against the new ` +
    `facts, then set REVIEWED_AGAINST = '${TMC_FACTS_FINGERPRINT}'.`;
  if (import.meta.env?.PROD) throw new Error(msg);
  console.warn(msg);
}

export type Cell = string;
export interface CompareRow { label: string; them: Cell; us: Cell }
export interface CompareGroup { group: string; rows: CompareRow[] }

export interface Comparison {
  slug: string;
  name: string; // short name used in sentences
  kind: 'platform' | 'agency' | 'other';
  footerLabel?: string; // footer "Compare" column; omitted = not in the footer list
  title: string; // H1
  eyebrow?: string;
  metaTitle: string;
  description: string;
  published: string; // ISO date
  modified: string; // ISO date
  checked: string;
  sources: string[];
  lead: string; // the short version
  pickThem?: string[];
  pickUs?: string[];
  groups?: CompareGroup[];
  price?: { h: string; p: string }[];
  sections?: { h: string; p: string }[];
  faqs?: { q: string; a: string }[];
  switching?: string;
  // Hub table row.
  hub: { bestFor: string; price: string; who: string; measures: string };
  pickThemTitle?: string; // default "Pick {name} if"
  pickUsTitle?: string; // default "Pick Therapy Marketing Co. if"
  checkedLine?: string;
  tableNote?: string; // replaces the "Not listed" note under the table // replaces "Checked {date} on {name}'s own website."
  note?: string;
  // Legacy layout, unused since 2026-12-04.
  theirFit?: string;
  ourFit?: string;
}

// ---------------------------------------------------------------- our column

const tier = (k: string) => TIERS.find((t) => t.key === k)!;
const adsAddon = ADDONS.find((a) => a.name === 'Google Ads Management')!;
const launchAddon = ADDONS.find((a) => a.name === 'Referral Network Launch')!;
export const OUR_MONTHLY = `Self-Guided ${planPriceLine(tier('self-guided'))}; Done for You ${planPriceLine(tier('done-for-you'))}`;
// First-year cost for a solo practice (the price every competitor page compares).
const firstYear = (k: string) => money(BUILD_FEE + tier(k).price * 12);

const US = {
  setup: `${money(BUILD_FEE)} one-time website build, or ${money(CONNECT_FEE)} to connect a site you already have`,
  monthly: OUR_MONTHLY,
  contract: '✓ Month-to-month',
  leaving: '✓ You keep your website (the files, or your own site if you connected it), your domain (registered in your name), and a full data export anytime',
  design: '✓ Designed for your practice, never a recolored template',
  seo: '✓ Done for you on Done for You; a step-by-step plan and tracking on Self-Guided',
  gbp: '✓ Managed on Done for You; checklist and ready-to-edit monthly posts on Self-Guided',
  articles: '✓ 2 a month on Done for You (4 for groups); a content plan on Self-Guided, with five questions per article that become your first draft',
  ai: '✓ Written so AI assistants can quote it, plus an AI info page',
  pt: '✓ Profile guide on Self-Guided; rewritten for you on Done for You',
  ads: `✓ ${adsAddon.priceLabel} add-on; your budget goes straight to Google from your own account`,
  social: '✗ Not offered',
  ranking: '✓ 10, 30 or 60 searches, by plan',
  copy: '✓ Written for you in the build',
  reviews: '✓ Trusted Without Asking: never asks current or former clients (ACA C.3.b)',
  referral: `✓ Partner tracker, who to look for near you, outreach kit and coaching; done-for-you launch ${launchAddon.priceLabel}`,
  alerts: '✓ Instant alerts and an automatic reply',
  crm: '✓ Every inquiry, with follow-up reminders',
  booking: 'Appointment request form on your site; scheduling stays in your EHR',
  reports: '✓ New clients and where they came from',
  caseload: '✓ Caseload meter (one per clinician for groups), plus a Fill Plan: how many inquiries to aim for to fill your open spots, and the steps to take to get there',
  support: 'Email; plus a monthly call with Luke on Done for You',
  counselor: `✓ ${SITE.founder}, ${SITE.credential} (${SITE.licenseState})`,
  records: 'Clinical records stay in your EHR; the platform handles inquiries only',
} as const;

type Them = Record<keyof typeof US, Cell>;

// One row set for every comparison, so every page compares the same things.
const ROWS: { group: string; rows: [keyof typeof US, string][] }[] = [
  {
    group: 'Price and terms',
    rows: [
      ['setup', 'Setup or build'],
      ['monthly', 'Monthly price'],
      ['contract', 'Contract'],
      ['leaving', 'If you leave'],
    ],
  },
  {
    group: 'Get Found',
    rows: [
      ['design', 'Website design'],
      ['seo', 'Showing up on Google nearby (local SEO)'],
      ['gbp', 'Your Google profile (Business Profile)'],
      ['articles', 'Articles written for you'],
      ['ai', 'Showing up in ChatGPT and Google\'s AI answers'],
      ['pt', 'Psychology Today profile help'],
      ['ads', 'Google Ads'],
      ['social', 'Social media'],
      ['ranking', 'Checking where you show up on Google'],
    ],
  },
  {
    group: 'Get Chosen',
    rows: [
      ['copy', 'The words on your website (copy)'],
      ['reviews', 'Google reviews'],
    ],
  },
  { group: 'Get Referred', rows: [['referral', 'Referral partners (doctors, pastors, attorneys)']] },
  {
    group: 'Get Booked',
    rows: [
      ['alerts', 'Instant inquiry alerts and auto-reply'],
      ['crm', 'Inquiry tracking and follow-up'],
      ['booking', 'Online booking'],
    ],
  },
  {
    group: 'Watch It Work',
    rows: [
      ['reports', 'Reports new clients and their source'],
      ['caseload', 'Caseload tracking'],
    ],
  },
  {
    group: 'Support and expertise',
    rows: [
      ['support', 'Support'],
      ['counselor', 'Run by a licensed counselor'],
      ['records', 'Client health information'],
    ],
  },
];

function groups(them: Them): CompareGroup[] {
  return ROWS.map((g) => ({ group: g.group, rows: g.rows.map(([k, label]) => ({ label, them: them[k], us: US[k] })) }));
}

const SWITCH = 'We move your content, keep your domain, and point your old page addresses to the new ones, so you keep your place on Google.';
const DATA_FAQ = {
  q: 'What happens to my website and data if I leave Therapy Marketing Co.?',
  a: "You keep your website files (or your own site, if you connected it), your domain (registered in your name from day one), and a full export of your data: inquiries, notes, referral partners and review logs. Our platform (the dashboard and its tools) stays with us. There's no contract; plans are month-to-month.",
};

// ---------------------------------------------------------------- the pages

export const COMPARISONS: Comparison[] = [
  // ------------------------------------------------ Brighter Vision
  {
    slug: 'brighter-vision',
    name: 'Brighter Vision',
    kind: 'platform',
    footerLabel: 'Brighter Vision alternative',
    eyebrow: 'A Brighter Vision alternative',
    title: 'Therapy Marketing Co. vs Brighter Vision',
    metaTitle: 'Brighter Vision Alternative for Therapists | Therapy Marketing Co. vs Brighter Vision',
    description:
      'Brighter Vision gives therapists a ready-made website from $99/mo. Therapy Marketing Co. builds the whole path to new clients. An objective comparison of price, contract, features and who each fits.',
    published: '2026-12-04',
    modified: '2026-12-04',
    checked: 'December 4, 2026',
    sources: ['brightervision.com/pricing', 'brightervision.com/faq', "Brighter Vision's terms of service"],
    lead:
      "Brighter Vision is a therapist-only website company with ready-made designs, a library of pre-written content, and a reporting dashboard, from $99 a month. Therapy Marketing Co. builds a website designed for your practice and adds the rest of the path to a new client: referral partners, instant follow-up on every inquiry, an ethical review program, and a dashboard that counts new clients, not only visits. Brighter Vision costs less each month; we include more of the work, month-to-month.",
    pickThem: [
      'You want a professional therapist website quickly, at a low monthly price.',
      "You're happy adapting pre-written content rather than having your website written for you.",
      'You want HIPAA-compliant forms and email from your website company (Flourish plan).',
      'A one-year agreement is fine with you.',
    ],
    pickUs: [
      'You have open spots and want more than a website: referrals, follow-up, reviews and search, working together.',
      'You want to see new clients and where they came from, not just website visits.',
      'You want month-to-month terms and a full export of your data anytime.',
      'You want it built by a licensed counselor who follows your ethics code.',
    ],
    groups: groups({
      setup: '$100 on Start and Grow (shown waived when we checked)',
      monthly: 'Start $99, Grow $179, Flourish $349 (less billed yearly); Thrive & Prosper custom',
      contract: '✗ One-year first term unless your order says otherwise; renews automatically',
      leaving: 'Your domain is transferred to you free; a data export process is not listed',
      design: '✓ Ready-made therapist designs you customize',
      seo: 'High-Performance SEO on Thrive & Prosper (custom price)',
      gbp: 'Google profile data in reports; management not listed',
      articles: '1 content page a month on Flourish',
      ai: 'Not listed',
      pt: 'Not listed',
      ads: 'Paid media management: $125/mo plus 10% of your ad budget',
      social: '✓ Social tools through Rallio on Grow and up',
      ranking: '✓ In Brighter Insights reports',
      copy: 'A pre-written content library you adapt',
      reviews: 'Automated review generation through Rallio on Grow and up',
      referral: '✗ Not listed',
      alerts: 'Not listed',
      crm: 'Not listed',
      booking: 'Not listed',
      reports: 'Traffic, rankings and Google profile data (Brighter Insights)',
      caseload: '✗ Not listed',
      support: 'Email tickets, answered in 1 to 3 business days',
      counselor: 'Not stated',
      records: 'HIPAA forms and email through Hushmail on Flourish',
    }),
    price: [
      {
        h: 'Price',
        p: `Brighter Vision's monthly price is lower: $99 to $349 a month on its published plans, against ${OUR_MONTHLY} a month here, plus our ${money(BUILD_FEE)} build. The difference is what's included. Brighter Vision's plans center on the website and its tools; ours include your website's words written for you, your Google profile, a referral program and inquiry follow-up. Their pricing page and FAQ show different starting prices ($99 and $59); we've used the pricing page.`,
      },
      {
        h: 'Contract and support',
        p: "Brighter Vision's terms set a one-year first term that renews automatically, and support runs through email tickets answered in 1 to 3 business days. Our plans are month-to-month, support is by email, and Done for You include a monthly call with Luke.",
      },
    ],
    sections: [
      { h: 'Where Brighter Vision is strong', p: 'A therapist-only focus, fast setup, a large content library, published prices, a reporting dashboard, and a HIPAA email option. For a practice that mainly needs a good-looking site, that is real value.' },
      { h: 'Where we go further', p: "We treat the website as one of five steps. The others (referral partners, instant follow-up, ethical reviews, and counting new clients) are where a practice with open spots usually finds them." },
    ],
    faqs: [
      { q: 'Is Therapy Marketing Co. a good Brighter Vision alternative?', a: "It is if you want more than a website: your website's words written for you, your Google profile managed, referral partners, and follow-up on every inquiry, measured in new clients. If you only need an affordable site you can adapt yourself, Brighter Vision may fit better." },
      { q: 'Does Brighter Vision have a contract?', a: "Its terms of service set a one-year initial term unless your order says otherwise, renewing automatically, with no refunds on monthly plans (checked December 4, 2026). Our plans are month-to-month." },
      { q: 'Can I move my Brighter Vision site to Therapy Marketing Co.?', a: "Yes. Brighter Vision says your domain is yours and they'll transfer it free on request. We build your new site, move your content, and set up redirects so the rankings you have carry over." },
      { q: 'Does Brighter Vision write my website for me?', a: "It offers a library of pre-written content you can adapt. We write your website's words for you during the build, for the clients you most want to see." },
      DATA_FAQ,
    ],
    switching: SWITCH,
    hub: { bestFor: 'A ready-made therapist site at a low monthly price', price: '$99 to $349/mo', who: 'You, with their tools', measures: 'Website visits and rankings' },
  },

  // ------------------------------------------------ TherapySites
  {
    slug: 'therapysites',
    name: 'TherapySites',
    kind: 'platform',
    footerLabel: 'TherapySites alternative',
    eyebrow: 'A TherapySites alternative',
    title: 'Therapy Marketing Co. vs TherapySites',
    metaTitle: 'TherapySites Alternative | Therapy Marketing Co. vs TherapySites',
    description:
      'TherapySites offers therapist websites from $69/mo with SEO, reviews and ads as add-ons. An objective comparison with the Full Caseload System: price, terms, features and who each fits.',
    published: '2026-09-30',
    modified: '2026-12-04',
    checked: 'December 4, 2026',
    sources: ['therapysites.com/pricing', 'therapysites.com/faqs'],
    lead:
      'TherapySites is a long-established therapist website company with unlimited live support and online scheduling, from $69 a month, with search rankings (SEO), AI search, reviews, social media and ads added through higher plans and add-ons. Therapy Marketing Co. includes the whole client-getting system on every plan and measures it in new clients. TherapySites fits a practice that wants a supported site and prefers to add marketing piece by piece.',
    pickThem: [
      'You want a low entry price and unlimited live support.',
      'You want online scheduling built into your website.',
      'You want social media or Facebook Ads handled, which we do not offer.',
      "You'd rather add marketing one service at a time.",
    ],
    pickUs: [
      'You want the whole system from day one: search, Google profile, referrals, and follow-up.',
      'You want to see new clients and their source, not only visits.',
      'You want a review program built around your ethics code that never asks clients.',
      'You want your website written for the clients you most want to see.',
    ],
    groups: groups({
      setup: '$199 design and setup (a $0 setup promotion was running when we checked)',
      monthly: 'Core $69 up to Elite Plus $336, plus add-ons',
      contract: '✓ Month-to-month (some promotions require a few months)',
      leaving: "You keep content you added; a domain they bought transfers for a small fee; their provided content stays with them",
      design: '✓ A theme from their gallery, tailored by a setup specialist',
      seo: 'SEO 1.0 on Advantage ($99/mo); SEO 2.0 on Premium ($158/mo)',
      gbp: 'Directory profiles through reputation management, from $40/mo',
      articles: 'Custom articles from $99',
      ai: 'Help showing up in AI answers on Premium Plus ($207/mo), with SEO',
      pt: 'Directory profiles through reputation management',
      ads: 'Google Ads from $600/mo; Facebook Ads from $158/mo',
      social: '✓ Social media from $59/mo, or on Elite plans',
      ranking: 'Not listed',
      copy: 'Help with writing through their design and SEO services',
      reviews: 'Reputation management that generates client reviews, from $40/mo',
      referral: '✗ Not listed',
      alerts: 'Not listed',
      crm: 'Not listed',
      booking: '✓ Online appointment scheduling',
      reports: 'Not listed',
      caseload: '✗ Not listed',
      support: '✓ Unlimited live support, by phone',
      counselor: 'Not stated',
      records: 'HIPAA-compliant website (their claim); secure email and forms from $15/mo',
    }),
    price: [
      {
        h: 'Price',
        p: `TherapySites starts lower: $69 a month plus a $199 design fee. Marketing is added by plan or add-on, so the total climbs as you add it. Using their listed starting prices, SEO 2.0 ($158), reputation management ($40) and Google Ads ($600) come to about $800 a month before ad spend. That is in the same range as our Done for You plan (${tier('done-for-you').priceLabel}), so the real question is what's included and whether you can see new clients from it.`,
      },
      {
        h: 'Support',
        p: 'TherapySites offers unlimited live support by phone, a real strength. Our support is by email, with a monthly call with Luke on Done for You.',
      },
    ],
    sections: [
      { h: 'Where TherapySites is strong', p: 'Longevity, unlimited live support, online scheduling, a low entry price, a broad menu that includes social media and Facebook Ads, and Google Premier Partner status for ads.' },
      { h: 'Where we go further', p: 'Referral partners, instant follow-up on every inquiry, an ethical review program, and a dashboard that counts new clients and where they came from. None of these are listed on their pricing page.' },
    ],
    faqs: [
      { q: 'Is Therapy Marketing Co. a good TherapySites alternative?', a: "It is if you want the whole client-getting system included rather than added piece by piece, and measured in new clients. If you mainly want a low-cost site with live phone support and scheduling, TherapySites may fit better." },
      { q: 'Does TherapySites require a contract?', a: "Their FAQ says plans are month to month, except some promotions that require several months of service (checked December 4, 2026). Ours are month-to-month too." },
      { q: 'Who owns my domain with TherapySites?', a: "Their FAQ says you keep a domain you bring; a domain they buy for you is theirs but can be transferred to you for a small fee. With us, your domain is registered in your name from day one." },
      { q: 'How does TherapySites handle Google reviews?', a: "Their reputation management service creates directory profiles and generates client reviews, from $40 a month. Our program, Trusted Without Asking, never asks current or former clients for reviews, following the ACA Code of Ethics (C.3.b)." },
      DATA_FAQ,
    ],
    switching: SWITCH,
    hub: { bestFor: 'An affordable site with live support, adding marketing piece by piece', price: '$69 to $336/mo + $199 design', who: 'Them, by add-on', measures: 'Not listed' },
  },

  // ------------------------------------------------ SimplePractice
  {
    slug: 'simplepractice-website',
    name: "SimplePractice's website builder",
    kind: 'platform',
    footerLabel: 'SimplePractice website alternative',
    eyebrow: 'A SimplePractice website alternative',
    title: "Therapy Marketing Co. vs SimplePractice's website builder",
    metaTitle: 'SimplePractice Website Builder Alternative | Therapy Marketing Co.',
    description:
      "SimplePractice includes a simple website builder at no extra cost. Here's an objective comparison with a marketing system built to bring new clients, and why many practices keep SimplePractice as their EHR either way.",
    published: '2026-12-04',
    modified: '2026-12-04',
    checked: 'December 4, 2026',
    sources: ['simplepractice.com/pricing', 'simplepractice.com/features/professional-website'],
    lead:
      "SimplePractice is an EHR, and its website builder comes free with every plan: a simple, HIPAA-compliant site you set up yourself, pre-filled from your account, with appointment requests built in. It is a website, not a marketing service. Therapy Marketing Co. builds a site designed to show up on Google and get people to reach out, then runs the work around it. You don't have to choose: keep SimplePractice for your clinical records and scheduling, and use us for getting found and getting new clients.",
    pickThem: [
      'You already use SimplePractice and want a simple site at no extra cost.',
      'You want appointment requests and your client portal in one system.',
      'Your caseload is mostly full and you mainly need an online presence.',
      "You're comfortable writing your own pages.",
    ],
    pickUs: [
      'You have open spots and want to show up in local Google search and Maps.',
      'You want your website written for the clients you most want to see, and articles written for you.',
      'You want referral partners, reviews, and follow-up handled as one system.',
      "You want to keep SimplePractice for records and scheduling. We don't replace it.",
    ],
    groups: groups({
      setup: '✓ None',
      monthly: 'Included with SimplePractice plans: Starter $49, Essential $79, Plus $99',
      contract: 'Billed monthly',
      leaving: 'Not listed',
      design: 'A builder you set up yourself: sections, colors and photos',
      seo: 'Built to be search-friendly; the ongoing work to rank on Google is yours',
      gbp: '✗ Not listed',
      articles: '✗ Not listed',
      ai: 'Not listed',
      pt: 'Their own directory, Therapy Finder, links to your site',
      ads: '✗ Not listed',
      social: '✗ Not listed',
      ranking: '✗ Not listed',
      copy: 'You write it; practice details fill in from your account',
      reviews: 'Not listed',
      referral: '✗ Not listed',
      alerts: 'Requests arrive in your SimplePractice account',
      crm: 'Not listed',
      booking: '✓ Online appointment requests, tied to your calendar',
      reports: 'Not listed',
      caseload: 'Not listed',
      support: 'Included; premium phone line on Plus',
      counselor: 'Not stated',
      records: '✓ HIPAA-compliant and HITRUST-certified (their claim); it is also your EHR',
    }),
    price: [
      {
        h: 'Price',
        p: `SimplePractice's website builder costs nothing beyond your EHR plan ($49 to $99 a month), which you likely pay already. We cost more (${money(BUILD_FEE)} to build, then ${OUR_MONTHLY} a month) because we do the marketing, not only host a site. If your caseload is full, the free builder may be all you need.`,
      },
      {
        h: 'Support',
        p: "SimplePractice support is included, with a premium phone line on its Plus plan. We support by email, with a monthly call on Done for You. For anything clinical or billing-related, you'd still use SimplePractice's support.",
      },
    ],
    sections: [
      { h: 'Where SimplePractice is strong', p: 'No extra cost, nothing to integrate, HIPAA by design, and appointment requests that land in the same system as your calendar and records. For a full practice, that is hard to beat.' },
      { h: 'Where we go further', p: 'Getting found by people who have never heard of you: local search, your Google Business Profile, articles, referral partners, and a dashboard that counts the new clients it brings.' },
    ],
    faqs: [
      { q: 'Can I keep using SimplePractice if I work with Therapy Marketing Co.?', a: "Yes. Most practices keep their EHR. Your clinical records and scheduling stay in SimplePractice; our platform handles inquiries only (the contact details and short note someone sends when they reach out)." },
      { q: 'Is the SimplePractice website builder free?', a: 'Their website builder page says it is included at no added cost on all plans, with no setup fees (checked December 4, 2026). Plans are $49, $79 and $99 a month.' },
      { q: 'Is a SimplePractice website good for SEO?', a: "It's built to be search-friendly, but it's a builder: the content, local search work, Google profile and links that decide rankings are up to you. That work is what our Done for You plan includes." },
      { q: 'Why pay for a website when SimplePractice includes one?', a: "If your caseload is full, you may not need to. If you have open spots, the website is only one of five steps. The others (getting found, referral partners, follow-up and reviews) are where new clients come from." },
      DATA_FAQ,
    ],
    switching: 'We build your new site, keep your domain, and point your appointment button to SimplePractice if you want requests to keep landing there.',
    hub: { bestFor: 'SimplePractice users who want a simple site at no extra cost', price: 'Included with $49 to $99/mo EHR plans', who: 'You', measures: 'Not listed' },
  },

  // ------------------------------------------------ WebsiteTherapy
  {
    slug: 'websitetherapy',
    name: 'WebsiteTherapy',
    kind: 'platform',
    footerLabel: 'WebsiteTherapy alternative',
    eyebrow: 'A WebsiteTherapy alternative',
    title: 'Therapy Marketing Co. vs WebsiteTherapy',
    metaTitle: 'WebsiteTherapy Alternative | Therapy Marketing Co. vs WebsiteTherapy',
    description:
      'WebsiteTherapy is an affordable, AI-managed website for therapists. Therapy Marketing Co. is a client-getting system with inquiry tracking, a caseload meter and referrals. An objective comparison.',
    published: '2026-09-28',
    modified: '2026-12-04',
    checked: 'December 4, 2026',
    sources: ['websitetherapy.com/pricing', 'websitetherapy.com/about', 'websitetherapy.com (homepage and FAQ)'],
    lead:
      "WebsiteTherapy gives you an affordable, AI-maintained website built to be read by AI search, with articles, Google profile upkeep and weekly rank tracking, from $99 a month with no setup fee. Therapy Marketing Co. builds your website and runs the rest of the path to a new client (referral partners, instant follow-up, ethical reviews) and shows new clients and caseload in one dashboard. If your caseload is mostly full and you want a strong site cheaply, WebsiteTherapy is a good fit.",
    pickThem: [
      'You want a low monthly price with no setup fee.',
      'You like AI features: an AI assistant for edits and a 24/7 chat agent for visitors.',
      'You want many articles published for you each month.',
      'You want social media handled ($99/mo add-on), which we do not offer.',
    ],
    pickUs: [
      'You have open spots and want referral partners and follow-up, not only a website.',
      'You want to see new clients and caseload, not only inquiries and website visits.',
      'You want your website written by people, and a system built by a licensed counselor.',
      'You want a person, not a chat agent, to be the first voice an inquiry hears.',
    ],
    groups: groups({
      setup: '✓ None',
      monthly: 'Growth $99 ($999/yr), Concierge $199 ($1,999/yr)',
      contract: '✓ No contract',
      leaving: '✓ Site read-only for 90 days; export to GitHub and CSV, or move it to your own hosting',
      design: 'An AI-built, AI-managed site',
      seo: '✓ Included',
      gbp: '✓ Kept up: posts, and review replies drafted',
      articles: '✓ 4 a month while the site is new, then 6 to 8',
      ai: '✓ A core focus',
      pt: 'Listings synced',
      ads: 'From $599/mo ($299 management plus a $300 minimum budget)',
      social: '✓ $99/mo add-on',
      ranking: '✓ Weekly',
      copy: 'Written by AI',
      reviews: '✓ Never solicits reviews (their policy)',
      referral: '✗ Not listed',
      alerts: '24/7 chat agent on your site',
      crm: 'Not listed',
      booking: '✓ Booking integrations',
      reports: 'Weekly summary of inquiries and website visits; new clients not listed',
      caseload: '✗ Not listed',
      support: 'AI assistant; a human team on Concierge',
      counselor: 'Founder is a developer; no clinical license stated',
      records: 'Not HIPAA compliant yet (in progress, per their site)',
    }),
    price: [
      {
        h: 'Price',
        p: `WebsiteTherapy costs much less: $99 or $199 a month with no setup fee, or $999 a year. Our Self-Guided plan is ${tier('self-guided').priceLabel} a month plus a ${money(BUILD_FEE)} build, and Done for You is ${tier('done-for-you').priceLabel}. What the difference buys is people doing the work (writing your website, your Google profile, referral coaching, a monthly call) and a platform that tracks every inquiry to a booked client.`,
      },
      {
        h: 'Support',
        p: 'WebsiteTherapy uses an AI assistant for changes, with a human team on Concierge. We support by email, with a monthly call with Luke on Done for You.',
      },
    ],
    sections: [
      { h: 'Where WebsiteTherapy is strong', p: "The price, no setup fee, a lot of content, weekly rank tracking, a clean exit (export plus 90 days read-only), and a never-ask review policy. They report 10 practices averaging +39% Google clicks, and say plainly it isn't a controlled study." },
      { h: 'Where we go further', p: "It's built around filling open spots, not only around the website: referral relationships, fast follow-up by a person, an ethical review program, and a dashboard that shows which clients came from where." },
    ],
    faqs: [
      { q: 'Is Therapy Marketing Co. a good WebsiteTherapy alternative?', a: 'It is if you want referral partners, inquiry follow-up and client-level reporting along with your website, and you want people writing your website. If you mainly want an affordable, AI-maintained site, WebsiteTherapy is a strong choice.' },
      { q: 'Is WebsiteTherapy HIPAA compliant?', a: 'Their site says compliance is in progress, not complete (checked December 4, 2026). Ours keeps clinical records in your EHR; the platform handles inquiries only.' },
      { q: 'Does WebsiteTherapy have a contract?', a: 'No. Neither do we. Both are month-to-month, and both let you take your site and data with you.' },
      { q: 'Does Therapy Marketing Co. use AI?', a: "We use it as a tool, and every page and article is reviewed by a person before it goes live. We don't put a chatbot between your practice and someone reaching out for help." },
      DATA_FAQ,
    ],
    switching: SWITCH,
    hub: { bestFor: 'An affordable, AI-maintained website', price: '$99 to $199/mo', who: 'Their AI and team', measures: 'Inquiries and website visits' },
  },

  // ------------------------------------------------ Squarespace
  {
    slug: 'squarespace',
    name: 'Squarespace',
    kind: 'platform',
    footerLabel: 'Squarespace alternative',
    eyebrow: 'A Squarespace alternative for therapists',
    title: 'Therapy Marketing Co. vs Squarespace',
    metaTitle: 'Squarespace for Therapists vs a Done-for-You System | Therapy Marketing Co.',
    description:
      "Squarespace gives you a beautiful website from $19/mo, and the marketing is yours to do. An objective comparison for counseling practices: price, HIPAA, features and who each fits.",
    published: '2026-12-04',
    modified: '2026-12-11',
    checked: 'December 4, 2026',
    sources: ['squarespace.com/pricing', "Squarespace's help center (HIPAA)"],
    lead:
      "Squarespace gives you a beautiful website and full control for very little money: $19 to $99 a month billed yearly. Everything after the design (writing, search, your Google profile, reviews, referrals, follow-up) is yours to do. That is a great fit if you enjoy it and have the time. Therapy Marketing Co. does that work for you, or gives you the tools and a roadmap, and counts the new clients it brings.",
    pickThem: [
      'You enjoy building and writing your own site.',
      'You want the lowest cost and full design control.',
      'Your caseload is mostly full, so marketing is not urgent.',
      'You have time each month to learn how to rank on Google and do it yourself.',
    ],
    pickUs: [
      "You'd rather spend those hours with clients.",
      'You want local search, your Google profile and referral partners worked every month.',
      'You want inquiries tracked and followed up, and new clients counted.',
      'You want guidance from a licensed counselor who knows your ethics code.',
      `You like your Squarespace site and want the marketing around it (connecting it is ${money(CONNECT_FEE)}).`,
    ],
    groups: groups({
      setup: '✓ None; 14-day free trial',
      monthly: '$19 to $99 billed yearly ($25 to $139 month to month)',
      contract: '✓ Monthly or yearly',
      leaving: 'Form submissions export to CSV; a full site export is not listed',
      design: '✓ Templates you customize, with strong design',
      seo: 'Built-in tools for Google (SEO); the work is yours',
      gbp: '✗ Yours to do',
      articles: '✗ Yours to write',
      ai: 'AI writing credits; showing up in AI answers is yours',
      pt: '✗ Not offered',
      ads: '✗ Yours to run',
      social: 'Yours to do',
      ranking: '✗ Not included',
      copy: 'You write it (AI tools help)',
      reviews: '✗ Not offered',
      referral: '✗ Not offered',
      alerts: 'Form submission emails',
      crm: 'Lead capture tools on Core and up',
      booking: 'Acuity Scheduling, sold separately',
      reports: 'Website visit counts',
      caseload: '✗ Not offered',
      support: 'Squarespace customer support',
      counselor: '✗ No',
      records: '✗ No BAA for the website; form blocks are not for HIPAA use (their help center)',
    }),
    price: [
      {
        h: 'Price',
        p: `Squarespace is far cheaper in dollars: about $228 to $1,188 a year billed yearly. Our first year for a solo practice is ${firstYear('self-guided')} on Self-Guided (${money(BUILD_FEE)} build plus ${tier('self-guided').priceLabel} a month), or ${money(CONNECT_FEE + tier('self-guided').price * 12)} if you keep your Squarespace site and connect it. The real cost of a do-it-yourself site is your time: writing, working on Google rankings, your Google profile and referral outreach take hours every month.`,
      },
      {
        h: 'HIPAA and forms',
        p: "Squarespace's help center says it does not sign a BAA for the website builder and its form blocks can't be part of a HIPAA-compliant setup. Its Acuity Scheduling offers a BAA on its top tier. Ask clients to send only contact details through any website form, ours included; clinical records belong in your EHR.",
      },
    ],
    faqs: [
      { q: 'Is Squarespace good for therapists?', a: "For design, yes. It's affordable, easy, and looks professional. What it doesn't do is the marketing: getting found in local search, your Google profile, referral partners and follow-up are up to you." },
      { q: 'Is Squarespace HIPAA compliant?', a: "Squarespace's help center says it does not sign a BAA for its website builder, and its form blocks can't be used as part of a HIPAA-compliant solution (checked December 4, 2026). Acuity Scheduling offers a BAA on its top tier." },
      { q: 'Can I keep my Squarespace site and still work with you?', a: `Yes. ${CONNECT.summary} You'd keep paying Squarespace for the site. ${CONNECT.credit}` },
      { q: 'How much does Squarespace cost for a therapy practice?', a: 'Plans run $19 to $99 a month billed yearly, or $25 to $139 month to month (checked December 4, 2026). Scheduling through Acuity is separate.' },
      DATA_FAQ,
    ],
    switching: SWITCH,
    hub: { bestFor: 'Practices with time to build and market their own site', price: '$19 to $99/mo (yearly)', who: 'You', measures: 'Visits' },
  },

  // ------------------------------------------------ Wix
  {
    slug: 'wix',
    name: 'Wix',
    kind: 'platform',
    footerLabel: 'Wix alternative',
    eyebrow: 'A Wix alternative for therapists',
    title: 'Therapy Marketing Co. vs Wix',
    metaTitle: 'Wix for Therapists vs a Done-for-You System | Therapy Marketing Co.',
    description:
      'Wix lets you build a website free or from $17/mo, with booking built in. An objective comparison for counseling practices: price, features, and who each fits.',
    published: '2026-12-04',
    modified: '2026-12-11',
    checked: 'December 4, 2026',
    sources: ['wix.com/plans (US prices)', "Wix's security page"],
    lead:
      "Wix is the cheapest way to build a website yourself: a free plan, paid plans from $17 a month billed yearly, an AI site builder, and online booking. Like any do-it-yourself builder, the marketing is yours to do. Therapy Marketing Co. builds the site and runs the work that brings clients (local search, your Google profile, referral partners, follow-up) and counts the new clients it brings.",
    pickThem: [
      'You want to start free, or for a few dollars a month.',
      'You want online booking built in (Wix Bookings).',
      'You like building with drag-and-drop or an AI builder.',
      'You have time to work on your own Google rankings and outreach.',
    ],
    pickUs: [
      "You'd rather have the site and the marketing done for you.",
      'You want to show up in local Google search and Maps.',
      'You want inquiries tracked and followed up, and new clients counted.',
      'You want guidance from a licensed counselor who knows your ethics code.',
      `You like your Wix site and want the marketing around it (connecting it is ${money(CONNECT_FEE)}).`,
    ],
    groups: groups({
      setup: '✓ None; a free plan is available',
      monthly: 'Free, or $17 to $159 billed yearly',
      contract: 'Monthly or yearly; 14-day money-back guarantee',
      leaving: 'A site export is not listed',
      design: '✓ Templates, drag-and-drop, or an AI builder',
      seo: 'Built-in tools for Google (SEO); the work is yours',
      gbp: '✗ Yours to do',
      articles: '✗ Yours to write',
      ai: 'AI creation tools; showing up in AI answers is yours',
      pt: '✗ Not offered',
      ads: '✗ Yours to run',
      social: 'Yours to do',
      ranking: '✗ Not included',
      copy: 'You write it (AI tools help)',
      reviews: '✗ Not offered',
      referral: '✗ Not offered',
      alerts: 'Form submission emails',
      crm: 'Contact list and email marketing tools',
      booking: '✓ Wix Bookings on Core and up',
      reports: 'Website visit counts',
      caseload: '✗ Not offered',
      support: '✓ 24/7 customer care',
      counselor: '✗ No',
      records: 'Mentions a BAA for healthcare; the scope is not stated',
    }),
    price: [
      {
        h: 'Price',
        p: `Wix costs much less in dollars: free, or $17 to $159 a month billed yearly and paid up front. Our first year for a solo practice is ${firstYear('self-guided')} on Self-Guided, or ${money(CONNECT_FEE + tier('self-guided').price * 12)} if you keep your Wix site and connect it. The cost of a do-it-yourself site is the hours it takes each month to write, rank, and follow up.`,
      },
      { h: 'Support', p: 'Wix offers 24/7 customer care for the platform. We support by email, with a monthly call with Luke on Done for You, about your marketing rather than the software.' },
    ],
    faqs: [
      { q: 'Is Wix good for therapists?', a: "It's an easy, low-cost way to get a site online, with booking built in. The marketing (local search, Google profile, referrals, follow-up) is up to you." },
      { q: 'Is Wix HIPAA compliant?', a: "Wix's security page mentions a BAA for healthcare businesses, but doesn't say which products it covers (checked December 4, 2026). Ask Wix directly before collecting any health information, and keep clinical records in your EHR." },
      { q: 'How much does Wix cost?', a: 'There is a free plan, and paid plans from $17 to $159 a month, priced yearly and paid up front (US prices, checked December 4, 2026).' },
      { q: 'Can I move from Wix to Therapy Marketing Co.?', a: "Yes. We build your new site, move your content, keep your domain, and set up redirects so the rankings you have carry over." },
      { q: 'Can I keep my Wix site and still work with you?', a: `Yes. ${CONNECT.summary} You'd keep paying Wix for the site. ${CONNECT.credit}` },
      DATA_FAQ,
    ],
    switching: SWITCH,
    hub: { bestFor: 'The cheapest way to build a site yourself', price: 'Free, or $17 to $159/mo (yearly)', who: 'You', measures: 'Visits' },
  },

  // ------------------------------------------------ Private Practice Elevation
  {
    slug: 'private-practice-elevation',
    name: 'Private Practice Elevation',
    kind: 'agency',
    footerLabel: 'Private Practice Elevation alternative',
    eyebrow: 'A Private Practice Elevation alternative',
    title: 'Therapy Marketing Co. vs Private Practice Elevation',
    metaTitle: 'Private Practice Elevation Alternative | Therapy Marketing Co. Compared',
    description:
      'Private Practice Elevation builds custom WordPress sites and runs in-depth SEO for therapists. An objective comparison with the Full Caseload System: price, terms, features and fit.',
    published: '2026-12-04',
    modified: '2026-12-04',
    checked: 'December 4, 2026',
    sources: [
      'privatepracticeelevation.com (website design, copywriting, SEO, care plan and strategy session pages)',
      'privatepracticeelevation.com/about',
    ],
    lead:
      "Private Practice Elevation is a long-running agency for therapists, building fully custom WordPress sites (from $6,499) and running monthly search ranking (SEO) and AI search programs ($797 to $1,497 a month, 6-month minimum). It publishes its prices, which is rare. Therapy Marketing Co. costs less to start, is month-to-month, and adds what sits outside search rankings: referral partners, instant follow-up on every inquiry, an ethical review program, and a dashboard that counts new clients.",
    pickThem: [
      'You want a premium, fully custom WordPress site.',
      'You want a deep search ranking (SEO) and AI search program, with link building on larger plans.',
      'You want a professional writer for your website, priced by page count.',
      'A 6-month SEO commitment is fine with you.',
    ],
    pickUs: [
      'You want month-to-month terms from day one.',
      'You want referral partners, inquiry follow-up and reviews included, not only search rankings.',
      'You want to see every inquiry and new client in one dashboard.',
      'You want it run by a licensed counselor who follows your ethics code.',
    ],
    groups: groups({
      setup: 'Custom site from $6,499 (30% up front, then 6 monthly payments)',
      monthly: 'SEO $797, $1,097 or $1,497; WordPress care plans $127 to $497',
      contract: '✗ Monthly SEO has a 6-month minimum; care plans cancel anytime',
      leaving: '✓ You own your text, images and domain',
      design: '✓ 100% custom WordPress design',
      seo: '✓ In-depth: technical fixes, page wording, local search, links, and structured data',
      gbp: '✓ Optimization, and weekly posts on the Solo plan',
      articles: '✓ 1 a month on Solo; more on group plans',
      ai: '✓ Work on showing up in Google\'s AI Overviews and AI assistants',
      pt: 'Not listed',
      ads: 'Quoted on request',
      social: '✗ Not offered',
      ranking: '✓ In their reports',
      copy: '✓ A professional writer: $1,999 (5 pages) to $4,999 (15 pages)',
      reviews: 'Not listed',
      referral: '✗ Not listed',
      alerts: 'Not listed',
      crm: 'Not listed',
      booking: 'Connects your scheduler',
      reports: 'Monthly recaps and 90-day reports; revenue tracking on the top plan',
      caseload: '✗ Not listed',
      support: 'Support desk (about 48 hours); strategy sessions on group plans',
      counselor: 'Not stated',
      records: 'Not stated',
    }),
    price: [
      {
        h: 'Price',
        p: `Private Practice Elevation's first year for a solo practice with SEO is about ${money(6499 + 797 * 12)}: a $6,499 site plus 12 months of Solo SEO at $797, before website writing ($1,999 and up) or a care plan. Our Done for You first year for a solo practice is ${firstYear('done-for-you')}, with the website writing, Google profile, referral program and platform included.`,
      },
      {
        h: 'Contract and support',
        p: 'Their monthly SEO has a 6-month minimum; care plans cancel anytime. Support runs through a help desk, typically within 48 hours, with strategy sessions on group plans. Ours is month-to-month, by email, with a monthly call with Luke on Done for You.',
      },
    ],
    sections: [
      { h: 'Where Private Practice Elevation is strong', p: 'Published prices, a long track record (since 2012), fully custom design, depth in search rankings and AI search, professional writers, and an honest no-guarantee stance on rankings.' },
      { h: 'Where we go further', p: 'Referral partners, instant follow-up on every inquiry, an ethical review program, and a dashboard that counts new clients by source. And no minimum term.' },
    ],
    faqs: [
      { q: 'Is Therapy Marketing Co. a good Private Practice Elevation alternative?', a: "It is if you want a lower starting cost, month-to-month terms, and the steps beyond search rankings (referrals, follow-up, reviews) included. If you want a premium custom WordPress site and a deep SEO program, Private Practice Elevation is a strong choice." },
      { q: 'How much does Private Practice Elevation cost?', a: 'Their site lists custom websites from $6,499, website writing from $1,999, monthly SEO at $797, $1,097 or $1,497, and WordPress care plans from $127 a month (checked December 4, 2026).' },
      { q: 'Does Private Practice Elevation require a contract?', a: 'Their monthly SEO plans require a 6-month minimum commitment; their care plans have no long-term commitment. Our plans are month-to-month.' },
      { q: 'Do both of you work on AI search?', a: 'Yes. Both write content meant to be quoted by AI assistants like ChatGPT. Every site we build also gets an AI info page so assistants describe your practice accurately.' },
      DATA_FAQ,
    ],
    switching: SWITCH,
    hub: { bestFor: 'A premium custom WordPress site and deep SEO', price: '$6,499+ site; $797 to $1,497/mo for SEO', who: 'Them', measures: 'Website visits and rankings' },
  },

  // ------------------------------------------------ Thrive
  {
    slug: 'thrive-agency',
    name: 'Thrive',
    kind: 'agency',
    footerLabel: 'Thrive Agency alternative',
    eyebrow: 'A Thrive Agency alternative for therapists',
    title: 'Therapy Marketing Co. vs Thrive Internet Marketing Agency',
    metaTitle: 'Thrive Agency Alternative for Therapists | Therapy Marketing Co. Compared',
    description:
      'Thrive is a large full-service agency with therapist SEO from $500/mo. An objective comparison with a system built only for counseling practices: price, terms, features and fit.',
    published: '2026-12-04',
    modified: '2026-12-04',
    checked: 'December 4, 2026',
    sources: [
      'thriveagency.com/counselor-and-therapist-digital-marketing-agency',
      'thriveagency.com/counselor-and-therapist-seo-company',
      'thriveagency.com/seo-pricing',
      'thriveagency.com/about',
    ],
    lead:
      "Thrive is a large digital agency (founded 2005, 160+ people) that serves many industries, therapists among them, with search ranking work (SEO) from $500 a month, month to month, plus web design, ads, social media and content. Therapy Marketing Co. serves only counseling practices, is run by a licensed counselor, and includes what a general agency rarely does: referral partners, an ethics-based review program, inquiry follow-up, and reports in new clients.",
    pickThem: [
      'You want one large agency for SEO, paid ads and social media.',
      'You want a dedicated SEO specialist and a big team behind them.',
      'You run a larger or multi-location organization.',
      'You want social media management, which we do not offer.',
    ],
    pickUs: [
      'You want a team that only serves counseling practices.',
      'You want reviews handled without ever asking clients (ACA C.3.b).',
      'You want referral partners and inquiry follow-up as part of the plan.',
      'You want published, flat prices and reports in new clients.',
    ],
    groups: groups({
      setup: 'Web design price not published',
      monthly: 'SEO from $500; other services quoted',
      contract: '✓ Month-to-month (their claim)',
      leaving: 'Not stated',
      design: '✓ Offered (price not published)',
      seo: '✓ Keyword research, on-page, technical, local, link building',
      gbp: '✓ Improved as part of their local search work',
      articles: '✓ Blog posts',
      ai: 'Not listed',
      pt: 'Not listed',
      ads: '✓ Google Ads management (ad budget extra)',
      social: '✓ Social media management',
      ranking: '✓ Monthly reports and video summaries',
      copy: 'Not stated for therapists',
      reviews: 'Encourages your clients to leave reviews, within confidentiality rules (their words)',
      referral: '✗ Not listed',
      alerts: 'Not listed',
      crm: 'Not listed',
      booking: 'Not listed',
      reports: 'Monthly reports; a dashboard built from Google Analytics',
      caseload: '✗ Not listed',
      support: '✓ A dedicated SEO specialist',
      counselor: 'Not stated; serves many industries',
      records: 'Not stated',
    }),
    price: [
      {
        h: 'Price',
        p: `Thrive publishes a starting point for SEO ($500 a month) and quotes the rest, so a full program's cost depends on the services you choose. Our prices are flat and published: ${money(BUILD_FEE)} to build, then ${OUR_MONTHLY} a month, with Google Ads management at ${adsAddon.priceLabel} if you want it.`,
      },
      {
        h: 'Support',
        p: 'Thrive assigns a dedicated SEO specialist backed by a large team. With us, you work with Luke directly: email support, plus a monthly call on Done for You.',
      },
    ],
    sections: [
      { h: 'Where Thrive is strong', p: 'A large, experienced team (since 2005), month-to-month SEO, a published starting price, a wide service menu, and a therapy case study with real numbers (Tandem Psychology: +500% visits from Google search and +116% form submissions, per Thrive).' },
      { h: 'Where we go further', p: "Counseling-specific ethics (reviews, testimonials, referral gifts), referral partner outreach, inquiry follow-up, and a dashboard that counts new clients rather than visits." },
    ],
    faqs: [
      { q: 'Is Therapy Marketing Co. a good Thrive Agency alternative?', a: 'It is if you want a team that works only with counseling practices, flat published prices, and referrals and follow-up included. If you need a large agency for SEO, ads and social media across many locations, Thrive may fit better.' },
      { q: 'How much does Thrive charge therapists for SEO?', a: 'Their therapist page lists SEO packages from $500 a month, month to month; ads and other services cost extra (checked December 4, 2026).' },
      { q: 'How do Thrive and Therapy Marketing Co. handle reviews differently?', a: "Thrive's therapist SEO page says it will encourage your clients to leave reviews, within confidentiality rules. Our program never asks current or former clients, following ACA C.3.b, and grows reviews through workshops, talks and other non-client channels." },
      { q: 'Does Thrive only work with therapists?', a: 'No. Therapists are one of many industries Thrive serves. We work only with counselors, therapists and psychologists.' },
      DATA_FAQ,
    ],
    switching: SWITCH,
    hub: { bestFor: 'A large full-service agency, including social and ads', price: 'SEO from $500/mo; rest quoted', who: 'Them', measures: 'Website visits and form submissions' },
  },

  // ------------------------------------------------ Walker Strategy Co.
  {
    slug: 'walker-strategy-co',
    name: 'Walker Strategy Co.',
    kind: 'agency',
    footerLabel: 'Walker Strategy Co. alternative',
    eyebrow: 'A Walker Strategy Co. alternative',
    title: 'Therapy Marketing Co. vs Walker Strategy Co.',
    metaTitle: 'Walker Strategy Co. Alternative | Therapy Marketing Co. Compared',
    description:
      'Walker Strategy Co. offers therapist website writing, Squarespace templates and courses. An objective comparison with an ongoing system built to bring new clients: price, features and fit.',
    published: '2026-12-04',
    modified: '2026-12-04',
    checked: 'December 4, 2026',
    sources: ['walkerstrategyco.com/services', 'walkerstrategyco.com/template-shop', 'walkerstrategyco.com/add-ons', 'walkerstrategyco.com/about', 'walkerstrategyco.com/terms'],
    lead:
      'Walker Strategy Co. is a writing and design studio for therapists, with done-for-you website writing ($4,500), custom Squarespace design (from $4,500), templates (from $397) and low-cost courses. It is project-based: you own the site and run the marketing after launch. Therapy Marketing Co. builds your site and then works the marketing every month (search, Google profile, referrals, follow-up) and counts the new clients it brings.',
    pickThem: [
      'You want a strong Squarespace template you can launch yourself, for a few hundred dollars.',
      'You want your website written as a one-time project, with no monthly fee.',
      'You want low-cost courses on niching, Psychology Today and branding.',
      'You plan to run your own marketing after launch.',
    ],
    pickUs: [
      'You want the marketing worked every month, not only a launch.',
      'You want showing up on Google nearby, your Google profile and referral partners included.',
      'You want every inquiry tracked and followed up, and new clients counted.',
      'You want it run by a licensed counselor who follows your ethics code.',
    ],
    groups: groups({
      setup: 'Writing $4,500; design from $4,500; both from $8,500; templates from $397',
      monthly: '✓ None from Walker; you pay Squarespace directly',
      contract: '✓ One-time projects',
      leaving: '✓ Templates live in your own Squarespace account',
      design: '✓ Custom or semi-custom Squarespace design, or a template',
      seo: 'Writing and setup with Google in mind; a course on setting up for search',
      gbp: 'Not listed',
      articles: 'Not listed (a blog page add-on is $79)',
      ai: 'Not listed',
      pt: '✓ PsychToday Success Pack ($27); profile writing with Copy Suite',
      ads: '✗ Not listed',
      social: '✗ Not listed',
      ranking: '✗ Not listed',
      copy: '✓ Written for you (Copy Suite), or a course to write your own',
      reviews: 'Not listed',
      referral: '✗ Not listed',
      alerts: '✗ Not listed',
      crm: '✗ Not listed',
      booking: 'Not listed',
      reports: 'A tracking template in the Psychology Today pack',
      caseload: '✗ Not listed',
      support: '30 days after a project; template tickets within 1 business day',
      counselor: 'Not stated',
      records: 'Not stated',
    }),
    price: [
      {
        h: 'Price',
        p: `Walker Strategy Co. is one-time: about $4,500 for website writing, $8,500 and up for writing plus custom design, or $397 for a template, plus your own Squarespace plan. There is no monthly fee from them. Our ${money(BUILD_FEE)} build includes the site and its writing, and the monthly plan (${OUR_MONTHLY}) pays for the ongoing marketing and the platform.`,
      },
      {
        h: 'Support',
        p: 'Walker includes 30 days of support after a service project, and answers template tickets within a business day. With us, support continues as long as your plan does, with a monthly call on Done for You.',
      },
    ],
    sections: [
      { h: 'Where Walker Strategy Co. is strong', p: 'Copy expertise, published prices, a clear ladder from free resources and courses to done-for-you, a large community (17k+ in its free group, per Walker), and sites that stay in your own Squarespace account.' },
      { h: 'Where we go further', p: 'Everything after launch: showing up on Google nearby, your Google profile, articles, referral partners, follow-up on every inquiry, and a dashboard that counts new clients. If you do it yourself on Self-Guided, the bigger steps come with a first draft built from your practice\'s details, so you never start from a blank page.' },
    ],
    faqs: [
      { q: 'Is Therapy Marketing Co. a good Walker Strategy Co. alternative?', a: 'It is if you want the marketing done every month after your site launches, not only a one-time writing or design project. If you want strong website writing or a template and plan to market the practice yourself, Walker is a good fit.' },
      { q: 'Does Walker Strategy Co. charge a monthly fee?', a: "Not that we found. Their services, templates and courses are one-time purchases; you pay Squarespace for hosting (checked December 4, 2026)." },
      { q: 'Can I use a Walker template with Therapy Marketing Co.?', a: "Our plans include a site we design and host, so we'd build a new one, with your current wording as a starting point if you like it. Your domain moves with you." },
      { q: 'Do you both help with Psychology Today?', a: 'Yes. Walker sells a $27 Psychology Today pack. Our Self-Guided plan includes a profile guide and template, and Done for You rewrites your profile for you, then refreshes it twice a year.' },
      DATA_FAQ,
    ],
    switching: SWITCH,
    hub: { bestFor: 'One-time website writing, Squarespace design or templates', price: '$397 template to $8,500+ project', who: 'Them at launch, then you', measures: 'Not listed' },
  },

  // ------------------------------------------------ Wise Owl Marketing
  {
    slug: 'wise-owl-marketing',
    name: 'Wise Owl Marketing',
    kind: 'agency',
    footerLabel: 'Wise Owl Marketing alternative',
    eyebrow: 'A Wise Owl Marketing alternative',
    title: 'Therapy Marketing Co. vs Wise Owl Marketing',
    metaTitle: 'Wise Owl Marketing Alternative for Therapists | Therapy Marketing Co.',
    description:
      'Wise Owl Marketing builds fast, owned websites for coaches and service providers. An objective comparison with a system built only for counseling practices: price, terms, features and fit.',
    published: '2026-12-04',
    modified: '2026-12-04',
    checked: 'December 4, 2026',
    sources: ['wiseowlmarketing.com/peaceful-website', 'peacefulwebsite.com', 'wiseowlmarketing.com/about', 'wiseowlmarketing.com/clients', "Wise Owl's terms of service"],
    lead:
      "Wise Owl Marketing builds fast, plain-file websites with the writing included ($1,997 to $3,997, plus a $99 monthly care plan), and you own the code, domain and hosting account. It serves coaches, consultants and service providers broadly; therapy is not named as a specialty. Therapy Marketing Co. serves only counseling practices and works the marketing every month: local search, your Google profile, referral partners and follow-up.",
    pickThem: [
      'You want a fast, simple site you fully own, down to the hosting account.',
      'You want your website written and a small monthly care plan.',
      'You also coach or consult and want one site for both.',
      'You plan to run your own marketing.',
    ],
    pickUs: [
      'You want a team that only serves counseling practices.',
      'You want showing up on Google nearby, your Google profile and referral partners worked every month.',
      'You want every inquiry tracked and followed up, and new clients counted.',
      'You want it run by a licensed counselor who follows your ethics code.',
    ],
    groups: groups({
      setup: '$1,997 to $3,997 (payment plans available); custom from $7,500',
      monthly: '$99 care plan',
      contract: "✓ No minimum; 30 days' notice to cancel the care plan",
      leaving: '✓ You own the code, domain and hosting account',
      design: 'Built with AI on plain files; custom builds from $7,500',
      seo: 'Titles, descriptions and structured data in the build',
      gbp: 'Not listed',
      articles: 'Up to 2 posts a month published on the Complete plan',
      ai: 'Not listed',
      pt: 'Not listed',
      ads: '✗ Not listed',
      social: '✗ Not listed',
      ranking: '✗ Not listed',
      copy: '✓ Included in the build',
      reviews: 'Not listed',
      referral: '✗ Not listed',
      alerts: 'Email signup tied to your email platform',
      crm: 'Not listed',
      booking: '✓ A booking page (TidyCal, paid by you)',
      reports: 'Not listed',
      caseload: '✗ Not listed',
      support: 'Email; their pages say one to a few business days',
      counselor: 'Not stated; serves coaches and service providers',
      records: 'Not stated',
    }),
    price: [
      {
        h: 'Price',
        p: `Wise Owl's first year runs about ${money(1997 + 99 * 12)} to ${money(2997 + 99 * 12)} for its Starter and Complete builds with the care plan. Our Self-Guided first year for a solo practice is ${firstYear('self-guided')}, and Done for You is ${firstYear('done-for-you')}. Their care plan covers upkeep and small edits; ours include the marketing work and the platform.`,
      },
      { h: 'Support', p: 'Wise Owl answers care plan requests by email, with up to 30 minutes of edits a month. We support by email, with a monthly call on Done for You.' },
    ],
    sections: [
      { h: 'Where Wise Owl is strong', p: 'Published prices and payment plans, writing included, full ownership of the code and hosting, no minimum term, and a candid "not a good fit if" section.' },
      { h: 'Where we go further', p: 'Counseling-specific marketing after launch: local search, your Google profile, referral partners, an ethical review program, inquiry follow-up, and new clients counted.' },
    ],
    faqs: [
      { q: 'Is Therapy Marketing Co. a good Wise Owl Marketing alternative?', a: 'It is if you want ongoing, counseling-specific marketing after launch. If you mainly want a fast, owned website with writing included and will market it yourself, Wise Owl is a good fit.' },
      { q: 'Does Wise Owl Marketing specialize in therapists?', a: 'Its site describes serving coaches, consultants and service providers; we did not find therapy named as a specialty (checked December 4, 2026). We work only with counseling practices.' },
      { q: 'Do I own my website with either one?', a: 'Yes. Wise Owl says you own the code, domain and hosting account. With us, you keep your website files, your domain (registered in your name) and a full export of your data.' },
      { q: 'Does Wise Owl have a contract?', a: "No minimum term; their care plan needs 30 days' notice to cancel. Our plans are month-to-month." },
      DATA_FAQ,
    ],
    switching: SWITCH,
    hub: { bestFor: 'A fast, fully owned site for coaches and service providers', price: '$1,997 to $3,997 + $99/mo', who: 'Them at launch, then you', measures: 'Not listed' },
  },

  // ------------------------------------------------ Empathysites
  {
    slug: 'empathysites',
    name: 'Empathysites',
    kind: 'agency',
    footerLabel: 'Empathysites alternative',
    eyebrow: 'An Empathysites alternative',
    title: 'Therapy Marketing Co. vs Empathysites',
    metaTitle: 'Empathysites Alternative | Therapy Marketing Co. vs Empathysites',
    description:
      'Empathysites builds and hosts therapist websites for $1,499 to $2,499 plus $97/mo. An objective comparison with a system that adds the marketing: price, ownership, features and fit.',
    published: '2026-12-04',
    modified: '2026-12-04',
    checked: 'December 4, 2026',
    sources: ['empathysites.com/pricing', 'empathysites.com/therapist-website-design-faq', 'empathysites.com/about', 'empathysites.com/terms (updated November 20, 2026)'],
    lead:
      "Empathysites builds therapist websites on templates customized to your brand, with the words written for you on its Write & Design package ($2,499, or $1,499 if you write it), then hosts and supports the site for $97 a month. Ongoing search ranking work (SEO), local search and reviews are referred out. Therapy Marketing Co. builds the site and includes that marketing, and you keep your website files and data if you leave.",
    pickThem: [
      'You want a well-written therapist website at a clear, modest price.',
      "You'd like the founder involved, with a writing interview.",
      'You plan to handle search rankings and marketing elsewhere, or not at all.',
      'You want unlimited small updates for a flat monthly fee.',
    ],
    pickUs: [
      'You want showing up on Google nearby, your Google profile and referral partners included.',
      'You want every inquiry tracked and followed up, and new clients counted.',
      'You want to keep your website files and data if you ever leave.',
      'You want it run by a licensed counselor who follows your ethics code.',
    ],
    groups: groups({
      setup: 'Design $1,499 (you write the words); Write & Design $2,499',
      monthly: '$97 hosting and support',
      contract: '✓ Cancel anytime, at the end of the billing cycle',
      leaving: '✗ The site is taken down; you can download content and images you supplied; domain transferred on request',
      design: 'A template customized to your fonts, colors, logo and photos',
      seo: 'Technical and page basics; ongoing search work referred out',
      gbp: '✗ Not offered (local search work referred out)',
      articles: 'They post articles you write',
      ai: 'Not listed',
      pt: 'Not listed',
      ads: '✗ Not offered',
      social: '✗ Not listed',
      ranking: '✗ Not listed',
      copy: '✓ 7 pages written from a 1-hour interview (Write & Design)',
      reviews: 'Not listed',
      referral: '✗ Not listed',
      alerts: 'Not listed',
      crm: 'Not listed',
      booking: 'Links to your EHR or scheduler',
      reports: 'Analytics not included by default',
      caseload: '✗ Not listed',
      support: 'Email, 24 to 72 hours; unlimited updates, one at a time',
      counselor: 'Not stated',
      records: 'A marketing site, not meant for health information (their terms)',
    }),
    price: [
      {
        h: 'Price',
        p: `Empathysites' first year is about ${money(2499 + 97 * 12)} on Write & Design (${money(1499 + 97 * 12)} if you write your own website). Ours, for a solo practice, is ${firstYear('self-guided')} on Self-Guided and ${firstYear('done-for-you')} on Done for You. Empathysites' monthly fee covers hosting and updates; ours adds the marketing and the platform.`,
      },
      { h: 'Support', p: 'Empathysites answers email in 24 to 72 hours and handles unlimited updates one at a time. We support by email, with a monthly call with Luke on Done for You.' },
    ],
    sections: [
      { h: 'Where Empathysites is strong', p: 'A therapist-only focus since 2015, clear package prices, website writing from a personal interview, a free call before you buy, and unusually transparent terms (including how it uses AI).' },
      { h: 'Where we go further', p: 'The marketing after launch (local search, your Google profile, referral partners, follow-up) and what you keep if you leave: your website files, domain and data.' },
    ],
    faqs: [
      { q: 'Is Therapy Marketing Co. a good Empathysites alternative?', a: 'It is if you want the marketing included along with your site, and you want to keep your website if you leave. If you want a well-written site at a modest price and will handle marketing elsewhere, Empathysites is a good fit.' },
      { q: 'What happens to my Empathysites website if I cancel?', a: "Their terms say the site is taken down and its data deleted; you can download the content and images you supplied, the writing they did is licensed to you once paid, and they'll transfer your domain on request (checked December 4, 2026)." },
      { q: 'Does Empathysites do SEO?', a: 'Their sites include the technical basics for search (SEO). Their FAQ says ongoing search work (blogging, local search, links from other sites) is not offered and they refer it out. Showing up on Google nearby and your Google profile are part of our Done for You plan.' },
      { q: 'How much does Empathysites cost?', a: '$1,499 (you supply the words) or $2,499 (they write 7 pages), plus $97 a month for hosting and support (checked December 4, 2026).' },
      DATA_FAQ,
    ],
    switching: SWITCH,
    hub: { bestFor: 'A well-written therapist site at a clear price', price: '$1,499 to $2,499 + $97/mo', who: 'Them at launch, then you', measures: 'Not listed' },
  },

  // ------------------------------------------------ Psychology Today
  {
    slug: 'psychology-today',
    name: 'Psychology Today',
    kind: 'other',
    footerLabel: 'Psychology Today',
    eyebrow: 'Psychology Today and your own channels',
    title: 'Therapy Marketing Co. vs Psychology Today',
    metaTitle: 'Is Psychology Today Worth It? Psychology Today vs Your Own Website',
    description:
      "Psychology Today costs $29.95/mo and puts you in the biggest therapist directory, next to every other counselor. An objective comparison with channels you own: price, features, and when to keep it.",
    published: '2026-09-30',
    modified: '2026-12-04',
    checked: 'December 4, 2026',
    sources: ['join.psychologytoday.com/us/signup'],
    lead:
      "Psychology Today is the largest therapist directory: $29.95 a month, no contract, with call and email tracking and a free telehealth platform. For many practices it's worth keeping as one channel. What it can't do is make you the only choice: your profile sits beside dozens of others, and the page belongs to them. Therapy Marketing Co. builds the channels you own (your website, your Google profile, referral partners) to work alongside it.",
    pickThemTitle: 'Psychology Today alone may be enough if',
    pickUsTitle: `Add ${SITE.name} if`,
    pickThem: [
      'Your caseload is already full or nearly full.',
      'Your profile brings the clients you want, and you can see it in your intake answers.',
      "You don't want to run a website or any other marketing.",
      'You want the lowest monthly cost, with no contract.',
    ],
    pickUs: [
      "You want clients who find you, not you plus the counselors listed next to you.",
      'You want a website, Google profile and referral partners that belong to you.',
      'You want to see which channel, Psychology Today included, brings new clients.',
      'You want it run by a licensed counselor who follows your ethics code.',
    ],
    groups: groups({
      setup: '✓ None',
      monthly: '$29.95',
      contract: '✓ No contract; cancel anytime',
      leaving: 'Your profile comes down; the page and its listing belong to Psychology Today',
      design: 'A standard profile: photo, statement, intro video, gallery',
      seo: 'The directory ranks well on Google; your profile is one of many on it',
      gbp: '✗ Not offered',
      articles: '✗ Not offered',
      ai: 'Not listed',
      pt: '✓ It is the profile',
      ads: '✗ Not offered',
      social: '✗ Not offered',
      ranking: '✗ Not offered',
      copy: 'You write your profile',
      reviews: 'Not listed',
      referral: 'Support group listings and colleague invites; no referral-partner outreach',
      alerts: 'A protected phone number; contacts come through the profile',
      crm: 'Not listed',
      booking: '✓ Contact through the profile; free telehealth platform (Sessions)',
      reports: 'Profile views, calls and emails',
      caseload: '✗ Not listed',
      support: 'Not listed on the signup page',
      counselor: 'Not stated',
      records: 'Telehealth platform described as HIPAA-compliant',
    }),
    price: [
      {
        h: 'Price',
        p: `Psychology Today is $29.95 a month, about $359 a year, with no setup fee. Our Self-Guided first year for a solo practice is ${firstYear('self-guided')}. They do different jobs, so most of our clients keep their listing: it's one channel, and we track how many clients it brings next to the others.`,
      },
      { h: 'How to decide', p: 'Ask every new client "How did you hear about us?" (it\'s built into every site we build). If Psychology Today brings clients, keep it. If it hasn\'t in months, that money may do more elsewhere.' },
    ],
    sections: [
      { h: 'Where Psychology Today is strong', p: 'A huge audience, strong Google presence, fast setup, no contract, call and email tracking, a protected phone number, and a free telehealth platform.' },
      { h: 'Where we go further', p: "A website and Google profile that belong to you and set you apart, referral partners, follow-up on every inquiry, and a count of new clients by where they came from. We also help you improve your Psychology Today profile; we don't replace it." },
    ],
    faqs: [
      { q: 'Is Psychology Today worth it?', a: 'For many practices, yes, as one channel. At $29.95 a month with no contract, it often pays for itself with one client. Track it: if it stops bringing clients, the money may do more elsewhere.' },
      { q: 'Do I still need a website if I have a Psychology Today profile?', a: "If you want clients to choose you rather than compare you, yes. On Psychology Today you sit beside dozens of other counselors. Your own website and Google profile are where you're the only choice, and they belong to you." },
      { q: 'Does Therapy Marketing Co. replace Psychology Today?', a: "No. We build the channels you own around it. Self-Guided includes a profile guide; on Done for You we rewrite your profile so it matches your website." },
      { q: 'How much does Psychology Today cost?', a: '$29.95 a month, with no contract (checked December 4, 2026 on their signup page).' },
      DATA_FAQ,
    ],
    hub: { bestFor: 'Almost every practice, as one channel', price: '$29.95/mo', who: 'You', measures: 'Profile views, calls and emails' },
  },

  // ------------------------------------------------ General agencies
  {
    slug: 'marketing-agencies',
    name: 'General marketing agencies',
    kind: 'other',
    footerLabel: 'General marketing agencies',
    eyebrow: 'A therapist marketing agency vs a general one',
    title: 'Therapy Marketing Co. vs general marketing agencies',
    metaTitle: "Therapist Marketing Agency vs a General Agency | What's Different",
    description:
      "General agencies bring broad skills and a team, but rarely know counseling ethics or count new clients. An objective comparison with a counselor-built system: price, terms, features and fit.",
    published: '2026-09-30',
    modified: '2026-12-04',
    checked: 'December 4, 2026',
    checkedLine: "Based on typical agency pricing in this niche, not any one agency's price list. Every agency is different, so ask them.",
    sources: ['Our market research on agency monthly fees for counseling and small practices'],
    tableNote: 'Every agency is different. These are typical answers, so ask any agency you are considering.',
    note: "Agency prices and services vary widely. The figures here are typical monthly fee ranges for this niche, not any one agency's price list.",
    lead:
      "A general digital marketing agency (typically about $500 to $5,000 or more a month) brings broad skills and a team that can run websites, search rankings (SEO), ads and social media for any kind of business. What it often lacks for a counseling practice is knowledge of your ethics code (testimonials, outcome claims, gifts for referrals, ad tracking) and reporting in new clients rather than clicks. Therapy Marketing Co. is built only for counseling practices, month-to-month.",
    pickThemTitle: 'Pick a general agency if',
    pickThem: [
      'You run a large organization with many locations and a big budget.',
      'You need social media, video or print alongside search.',
      'You want a large team on call, with account managers.',
      'You already have someone in-house who checks marketing against your ethics code.',
    ],
    pickUs: [
      "You want marketing that follows your ethics code by design, not by review.",
      'You want results counted in new clients, not clicks.',
      'You want referral partners, inquiry follow-up and reviews handled the counseling way.',
      'You want month-to-month terms and a licensed counselor running it.',
    ],
    groups: groups({
      setup: 'Varies; websites often several thousand dollars',
      monthly: 'Typically about $500 to $5,000+',
      contract: 'Varies; 6 to 12 month terms are common',
      leaving: 'Varies; ask who owns the site, domain and ad accounts',
      design: 'Varies by agency',
      seo: '✓ Usually offered',
      gbp: 'Often offered',
      articles: 'Often offered, by general writers',
      ai: 'Varies',
      pt: 'Rarely offered',
      ads: '✓ Usually offered',
      social: '✓ Usually offered',
      ranking: 'Often offered',
      copy: 'Often offered',
      reviews: 'Varies; a standard ask-every-client review program conflicts with ACA C.3.b',
      referral: 'Rarely offered',
      alerts: 'Varies',
      crm: 'Varies',
      booking: 'Varies',
      reports: 'Usually website visits, clicks and calls',
      caseload: '✗ Rarely offered',
      support: 'Usually an account manager',
      counselor: '✗ Rarely',
      records: 'Varies; ask how ad tracking handles health information',
    }),
    price: [
      {
        h: 'Price',
        p: `General agency monthly fees for small practices typically run about $500 to $2,000 a month, and $2,000 to $5,000 or more for larger groups, often with a minimum term. Ours: ${OUR_MONTHLY}, after a ${money(BUILD_FEE)} build, month-to-month.`,
      },
      { h: 'Support', p: 'Agencies usually assign an account manager. With us, you work with Luke directly: email on every plan, and a monthly call on Done for You.' },
    ],
    sections: [
      { h: 'Where general agencies are strong', p: 'Broad skills, bigger teams, and services we deliberately leave out, such as social media, video and print. For a large, multi-location organization, that range can matter.' },
      { h: 'Where we go further', p: 'Everything is built around counseling: ethical reviews, referral partners, a privacy-safe inquiry process, and a dashboard that counts new clients and where they came from.' },
    ],
    faqs: [
      { q: 'Should a counseling practice hire a general marketing agency?', a: 'It can work, especially for large organizations. Ask how they handle testimonials, outcome claims, referral gifts and ad tracking under your ethics code, and whether they report new clients or only clicks.' },
      { q: 'How much do marketing agencies charge therapists?', a: 'Typical monthly fees run about $500 to $2,000 a month for solo and small practices and $2,000 to $5,000 or more for larger groups, often with a minimum term. Prices vary widely by agency.' },
      { q: 'Why does counseling marketing need special handling?', a: 'Your ethics code limits testimonials and soliciting reviews from clients (ACA C.3.b), outcome claims, and gifts for referrals, and ad tracking can expose health information. A general agency may not know these rules.' },
      { q: 'Does Therapy Marketing Co. do social media?', a: "No. We focus on search, your Google profile, referral partners and follow-up. If social media matters to you, a general agency may be the better fit for that part." },
      DATA_FAQ,
    ],
    hub: { bestFor: 'Large, multi-location organizations', price: 'About $500 to $5,000+/mo', who: 'Them', measures: 'Usually website visits and clicks' },
  },
];
