// Finds a counselor's license or credential in a page's text, written as
// letters ("LMFT", "LMFT-A", "LMFTA") or in words ("Kentucky Marriage and
// Family Therapist Associate", "Licensed Professional Counselor (Associate)",
// "License #300428"). No imports, so the audit tests can run it in Node
// (scripts/test-audit-checks.mjs) as well as in the Edge Function.
//
// Added 2026-12-08 after Drew Davis's audit said his homepage showed no
// license: it said "Kentucky Marriage and Family Therapist Associate ·
// License #300428" three times, and the old check only knew letter codes.
// Rule: an associate or supervisor title is recognized with or without the
// hyphen ("LPC-A" and "LPCA") and with or without parentheses
// ("Therapist (Associate)" and "Therapist Associate").

// Letter codes. Each base takes an optional associate / supervisor / clinical
// suffix, with or without a hyphen: LMFT-A, LMFTA, LPC-S, LPCS, LCSW-C.
const BASES = [
  'LPCC', 'LPC', 'LCPC', 'LCMHC', 'LMHC', 'LMHP', 'LPCMH', 'LGPC', 'LAPC', 'APC', 'NCC',
  'LCSW', 'LICSW', 'LISW', 'LMSW', 'LGSW', 'LSW', 'CSW', 'ACSW', 'MSW',
  'LMFT', 'LAMFT', 'LCMFT', 'AMFT', 'MFT',
  'LCADC', 'LADC', 'CADC', 'LCDC',
  'LPA',
];
const SUFFIX = '(?:-?(?:A|S|C|I))?';
const DOCTORATES = ['Psy\\.?D\\.?', 'Ph\\.?D\\.?', 'Ed\\.?D\\.?'];
/** One credential code, for use inside other patterns (no capture groups). */
export const CREDENTIAL_CODE = `(?:(?:${BASES.join('|')})${SUFFIX}|${DOCTORATES.join('|')})`;
// Case-sensitive on purpose ("lpc" in a web address isn't a credential), and
// bounded by anything that isn't a letter or digit, so "drewdavismft.com"
// doesn't count but "Ph.D." and "LPC-S," do.
const CODE_RE = new RegExp(`(?<![A-Za-z0-9])${CREDENTIAL_CODE}(?![A-Za-z0-9])`, 'g');

// Words. "Associate", "Intern" or "Resident" can follow with or without
// parentheses, a hyphen or a comma, or come before the title.
const AFTER = '(?:\\s*[-\\u2013\\u2014,(]?\\s*(associate|intern|resident)\\b\\)?)?';
const STATE_NAMES =
  'alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|georgia|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|rhode island|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|washington|west virginia|wisconsin|wyoming';
// Something that makes a title a credential rather than prose ("see a
// marriage and family therapist"): "Licensed", a state name, or "Associate"
// before it, or an associate word after it (checked in code).
const BEFORE = `((?:licensed|${STATE_NAMES})\\s+)?(associate\\s+)?`;

type Title = { re: RegExp; label: string; needsQualifier: boolean };
const t = (core: string, label: string, needsQualifier = true): Title => ({
  re: new RegExp(`\\b${BEFORE}${core}${AFTER}`, 'gi'),
  label,
  needsQualifier,
});
const TITLES: Title[] = [
  t('marriage\\s+(?:and|&|&amp;)\\s+family\\s+therapist', 'Marriage and Family Therapist'),
  t('professional\\s+clinical\\s+counselor', 'Professional Clinical Counselor'),
  t('professional\\s+counselor', 'Professional Counselor'),
  t('clinical\\s+mental\\s+health\\s+counselor', 'Clinical Mental Health Counselor'),
  t('mental\\s+health\\s+counselor', 'Mental Health Counselor'),
  t('(?:clinical|independent|master|graduate|certified)\\s+social\\s+worker', 'Social Worker'),
  t('social\\s+worker', 'Social Worker'),
  t('(?:alcohol\\s+(?:and|&)\\s+drug|addiction|substance\\s+(?:abuse|use))\\s+counselor', 'Addiction Counselor'),
  t('(?:clinical\\s+|counseling\\s+)?psychologist', 'Psychologist'),
  t('psychological\\s+associate', 'Psychological Associate'),
];

// "License #300428", "License No. 12345", "Lic. # LPC-1234", "License number: 1234".
const LICENSE_NUMBER = /\b(?:licen[sc]e|lic\.)\s*(?:#|no\.?|number)\s*:?\s*[A-Z]{0,6}-?\d{3,}/i;

const titleCase = (s: string) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());

/** Credentials shown in the text, as the reader would say them, at most 4. */
export function findCredentials(text: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (label: string, key = label.toLowerCase()) => {
    if (!seen.has(key)) {
      seen.add(key);
      out.push(label);
    }
  };

  for (const m of text.matchAll(CODE_RE)) {
    const code = m[0].replace(/\./g, '').replace(/^phd$/i, 'PhD').replace(/^psyd$/i, 'PsyD').replace(/^edd$/i, 'EdD');
    push(code, code.toUpperCase().replace(/-/g, '')); // LMFT-A and LMFTA are one credential
  }

  for (const title of TITLES) {
    for (const m of text.matchAll(title.re)) {
      const [, place, assocBefore, assocAfter] = m;
      const licensed = /^licensed/i.test(place ?? '');
      const qualified = Boolean(place || assocBefore || assocAfter);
      if (title.needsQualifier && !qualified) continue;
      const assoc = assocBefore ? 'Associate' : assocAfter ? titleCase(assocAfter) : '';
      const label = [
        licensed ? 'Licensed' : place ? titleCase(place.trim()) : '',
        title.label,
        assoc && !/associate$/i.test(title.label) ? assoc : '',
      ].filter(Boolean).join(' ');
      push(label, (title.label + (assoc ? ' ' + assoc : '')).toLowerCase());
    }
  }

  if (LICENSE_NUMBER.test(text)) push('license number');
  return out.slice(0, 4);
}

/** Letter codes only (for "[Your name], LPC" style templates); null if none. */
export function firstCode(creds: string[] | null | undefined): string | null {
  return (creds ?? []).find((c) => !/\s/.test(c)) ?? null;
}

/** Text from structured data fields that hold credentials (jobTitle, hasCredential, ...). */
export function jsonLdCredentialText(nodes: Record<string, unknown>[]): string {
  const KEYS = new Set(['hasCredential', 'credentialCategory', 'jobTitle', 'honorificSuffix', 'hasOccupation', 'award']);
  const out: string[] = [];
  const grab = (v: unknown): void => {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) v.forEach(grab);
    else if (v && typeof v === 'object') Object.values(v as Record<string, unknown>).forEach(grab);
  };
  const walk = (v: unknown): void => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== 'object') return;
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (KEYS.has(k)) grab(val);
      else walk(val);
    }
  };
  nodes.forEach(walk);
  return out.join(' \n ');
}
