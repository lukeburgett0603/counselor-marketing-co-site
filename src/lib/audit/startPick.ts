// "Keep your site or start fresh": whether the audit suggests connecting the
// practice's own website ($495) or a new site we build ($1,500). Plan:
// Counselor Marking Co./connect-existing-site/plan.md (Phases step 3).
//
// Built from the audit's own checks only (no guessing). Two things make a
// new site the better buy, because Connect can't fix them:
//   - a slow site on a phone (over 4 seconds): speed lives in the builder and
//     the design, not in a setting we can change from outside;
//   - so many specialties without their own page that building them in their
//     builder ($150 each) would cost more than a new site: 495 + 150 x n >= 1,500,
//     so 7 or more.
// Everything else (no form, no practice details for Google, no visit
// counter) is exactly what Connect adds. No website at all means a build.
//
// CONNECT_IN_AUDIT: on since 2026-12-11 (Luke launched Connect without a
// pilot). Set it to false to show the pick only in Luke's preview
// (?preview=1), marked as internal.
import type { AuditData } from './types.ts';
import { BUILD_FEE, CONNECT_FEE as FEE, CONNECT_PAGE_FEE } from '../site.ts';

export const CONNECT_IN_AUDIT = true;

export const CONNECT_FEE = FEE;
export const PAGE_FEE = CONNECT_PAGE_FEE;
const BUILD = BUILD_FEE;
const SLOW_SECONDS = 4;
// Pages that would cost more to add one by one than a new site.
export const PAGES_FOR_BUILD = Math.ceil((BUILD - CONNECT_FEE) / PAGE_FEE); // 7

// Builders tested or planned for Connect; others may still work with the
// link fallback, which we confirm on a call.
const SUPPORTED = ['Squarespace', 'Wix', 'WordPress'];

export interface StartPick {
  pick: 'connect' | 'build';
  why: string[]; // plain sentences, shown to the prospect when CONNECT_IN_AUDIT
  builder: string | null;
  confirmBuilder: boolean; // a builder we haven't tested yet
}

export function pickStart(d: AuditData): StartPick | null {
  if (!d.practice.url) {
    return { pick: 'build', why: ['You don’t have a website yet, so there’s nothing to connect.'], builder: null, confirmBuilder: false };
  }
  if (!d.site?.reachable) return null; // couldn't read it, so don't suggest either

  const builder = d.site.platform ?? null;
  const secs = d.speed?.loadSeconds ?? null;
  const missing = d.specialties.filter((s) => !s.hasPage).length;

  const build: string[] = [];
  if (secs != null && secs > SLOW_SECONDS) {
    build.push(`Your site takes ${secs.toFixed(1)} seconds to load on a phone. Speed comes from how a site is built, so connecting it wouldn’t fix that.`);
  }
  if (missing >= PAGES_FOR_BUILD) {
    build.push(`${missing} of your specialties need their own page. Adding that many to your current site would cost more than a new site that includes them.`);
  }
  if (build.length) return { pick: 'build', why: build, builder, confirmBuilder: false };

  const why: string[] = [];
  if (secs != null) why.push(`Your site loads in ${secs.toFixed(1)} seconds on a phone, so it doesn’t need rebuilding for speed.`);
  if (builder && SUPPORTED.includes(builder)) why.push(`It’s built on ${builder}, which takes our inquiry form.`);
  if (d.site.contactForm === false) why.push('Connecting adds an inquiry form, so every request lands in your dashboard.');
  if (d.site.hasBusinessSchema === false) why.push('Connecting adds the practice details Google reads (your hours, address and services).');
  if (missing > 0) why.push(`We can add pages for the ${missing === 1 ? 'specialty' : `${missing} specialties`} without one, for $${PAGE_FEE} a page, built in your site’s own editor.`);
  return { pick: 'connect', why, builder, confirmBuilder: !!builder && !SUPPORTED.includes(builder) };
}
