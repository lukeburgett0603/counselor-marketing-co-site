import { BUILD_FEE } from './site';

// CMC-only: CMC's plans and monthly add-ons, for the sales pipeline
// (Inquiries) and the client list (Client directory). Prices match the
// public pricing page (src/lib/site.ts TIERS and ADDONS); keep them in step.
export const PLANS = [
  // Pricing v2 (2026-12-05). Values must match the database check
  // (migration 0108). 'group' is kept for existing records.
  { value: 'self-guided', label: 'Self-Guided (solo)', price: 149 },
  { value: 'self-guided-group', label: 'Self-Guided (group, 2 to 10)', price: 249 },
  { value: 'done-for-you', label: 'Done for You (solo)', price: 800 },
  { value: 'group', label: 'Done for You (group, 2 to 5)', price: 1200 },
  { value: 'done-for-you-group-6', label: 'Done for You (group, 6 to 10)', price: 1500 },
  { value: 'other', label: 'Other / custom (11+ clinicians)', price: null },
] as const;

// How a client starts (migration 0109): a new website we build, or their own
// site connected to the platform. Same plans and monthly prices either way.
// The Connect fee ($495, provisional until pilot hours are logged) counts in
// full toward a later $1,500 build. Connect isn't on the public site until
// the pilot, so its price lives here, not in site.ts.
export const STARTS = [
  { value: 'build', label: 'New website', short: 'New site', fee: BUILD_FEE },
  { value: 'connect', label: 'Connect their site', short: 'Connect', fee: 495 },
] as const;
export const startLabel = (v: string | null) => STARTS.find((s) => s.value === v)?.label ?? '';
export const startShort = (v: string | null) => STARTS.find((s) => s.value === v)?.short ?? '';

// Recurring add-ons only (the $750 Referral Network Launch is one-time).
export const MONTHLY_ADDONS = [
  { value: 'google-ads', label: 'Google Ads management', price: 300 },
  { value: 'referral-followup', label: 'Referral Follow-Up', price: 250 },
] as const;

export const planLabel = (v: string | null) => PLANS.find((p) => p.value === v)?.label ?? '';
export const money = (n: number) => `$${n.toLocaleString('en-US')}`;
export const addonsTotal = (addons: string[]) =>
  addons.reduce((sum, a) => sum + (MONTHLY_ADDONS.find((x) => x.value === a)?.price ?? 0), 0);
