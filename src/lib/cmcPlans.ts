// CMC-only: CMC's plans and monthly add-ons, for the sales pipeline
// (Inquiries) and the client list (Client directory). Prices match the
// public pricing page (src/lib/site.ts TIERS and ADDONS); keep them in step.
export const PLANS = [
  // Pricing v2 (2026-12-05). Values are fixed by a database check
  // (migration 0102), so Self-Guided group and 6+ clinician groups use
  // "Other" with the monthly price typed in, until a migration adds values.
  { value: 'self-guided', label: 'Self-Guided (solo)', price: 149 },
  { value: 'done-for-you', label: 'Done for You (solo)', price: 800 },
  { value: 'group', label: 'Done for You (group, 2 to 5)', price: 1200 },
  { value: 'other', label: 'Other (Self-Guided group $249, 6+ clinicians, custom)', price: null },
] as const;

// Recurring add-ons only (the $750 Referral Network Launch is one-time).
export const MONTHLY_ADDONS = [
  { value: 'google-ads', label: 'Google Ads management', price: 300 },
  { value: 'referral-followup', label: 'Referral Follow-Up', price: 250 },
] as const;

export const planLabel = (v: string | null) => PLANS.find((p) => p.value === v)?.label ?? '';
export const money = (n: number) => `$${n.toLocaleString('en-US')}`;
export const addonsTotal = (addons: string[]) =>
  addons.reduce((sum, a) => sum + (MONTHLY_ADDONS.find((x) => x.value === a)?.price ?? 0), 0);
