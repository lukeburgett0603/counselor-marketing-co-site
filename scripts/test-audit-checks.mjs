// Tests for the instant audit's site checks. Run: npm run test:audit
// (also runs before every build, so a change that breaks a check can't deploy).
//
// Each case is real wording from a practice's site, or a variation of it.
// When an audit gets something wrong, add the wording that fooled it here
// first, then fix the check.
import { findCredentials, firstCode, jsonLdCredentialText } from '../supabase/functions/request-audit/credentials.ts';
import { buildReport } from '../src/lib/audit/findings.ts';
import { pickStart, PAGES_FOR_BUILD } from '../src/lib/audit/startPick.ts';

let failed = 0;
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};
const found = (text) => findCredentials(text).length > 0;

// ---- Drew Davis, 2026-12-08: the audit said no license; he lists it 3 times.
check('Drew Davis homepage byline',
  findCredentials('Drew Davis Kentucky Marriage and Family Therapist Associate · License #300428'),
  ['Kentucky Marriage and Family Therapist Associate', 'license number']);

// ---- Associate titles in words: with or without parentheses, hyphen or comma.
for (const text of [
  'Marriage and Family Therapist Associate',
  'Marriage and Family Therapist (Associate)',
  'Marriage & Family Therapist - Associate',
  'Marriage and Family Therapist, Associate',
  'Associate Marriage and Family Therapist',
  'Licensed Professional Counselor Associate',
  'Licensed Professional Counselor (Associate)',
  'Professional Counselor Associate',
  'Licensed Clinical Social Worker',
  'Licensed Marriage and Family Therapist',
  'Licensed Mental Health Counselor',
  'Licensed Clinical Psychologist',
  'License No. 12345',
  'Lic. # LPC-4321',
]) check(`words: "${text}"`, found(text), true);

check('"(Associate)" and "Associate" read the same',
  findCredentials('Marriage and Family Therapist (Associate)'),
  findCredentials('Marriage and Family Therapist Associate'));

// ---- Letter codes: associate / supervisor versions with or without the hyphen.
for (const [text, code] of [
  ['Jane Smith, LMFT-A', 'LMFT-A'], ['Jane Smith, LMFTA', 'LMFTA'],
  ['Jane Smith, LPC-A', 'LPC-A'], ['Jane Smith, LPCA', 'LPCA'],
  ['Jane Smith, LCSW-A', 'LCSW-A'], ['Jane Smith, LCSWA', 'LCSWA'],
  ['Jane Smith, LMHC-A', 'LMHC-A'], ['Jane Smith, LMHCA', 'LMHCA'],
  ['Jane Smith, MFT-A', 'MFT-A'], ['Jane Smith, MFTA', 'MFTA'],
  ['Jane Smith, LPC-S', 'LPC-S'], ['Jane Smith, LPCS', 'LPCS'],
  ['Jane Smith, LCSW-C', 'LCSW-C'],
  ['Jane Smith, AMFT', 'AMFT'], ['Jane Smith, APC', 'APC'],
  ['Jane Smith, Ph.D.', 'PhD'], ['Jane Smith, PsyD', 'PsyD'], ['Jane Smith, Psy.D., LP', 'PsyD'],
]) check(`code: "${text}"`, findCredentials(text)[0], code);

check('LMFT-A and LMFTA count once', findCredentials('LMFT-A ... LMFTA'), ['LMFT-A']);

// ---- Things that are NOT a credential.
for (const text of [
  'Email drew@drewdavismft.com or visit drewdavismft.com', // MFT inside an address
  'Should you see a marriage and family therapist or a counselor?', // prose, no qualifier
  'A psychologist and a counselor are different', // prose
  'We help with anxiety, depression and grief.',
  'Read our blog at /lpc-resources/',
]) check(`not a credential: "${text}"`, findCredentials(text), []);

// ---- Structured data (jobTitle, hasCredential).
check('JSON-LD jobTitle and hasCredential',
  findCredentials(jsonLdCredentialText([
    { '@type': 'Person', name: 'Drew Davis', jobTitle: 'Marriage and Family Therapist Associate', address: { addressLocality: 'Pewee Valley' } },
    { '@type': 'Person', hasCredential: { '@type': 'EducationalOccupationalCredential', name: 'LPCC' } },
  ])),
  ['LPCC', 'Marriage and Family Therapist Associate']);

// ---- Templates use a letter code only.
check('firstCode skips titles in words', firstCode(['Kentucky Marriage and Family Therapist Associate', 'LMFTA']), 'LMFTA');
check('firstCode with no code', firstCode(['license number']), null);

// ---- What the audit says about the license.
const credLine = (site) => {
  const r = buildReport({
    id: 'test', createdAt: '2026-12-08T12:00:00Z', contactName: 'Test Person',
    practice: { name: 'Test Counseling', url: 'https://test.example', city: 'Louisville', state: 'KY' },
    rankings: [], authority: null, specialties: [], speed: null, accessibility: null, backlinks: null, compare: null, mapPack: null,
    site: {
      reachable: true, title: 'Test', description: 'Test', hasBusinessSchema: true, weCount: 2, youCount: 20, phoneLink: true,
      contactForm: true, emailLink: true, bookingPlatform: null, mentionsFees: true, mentionsNewClients: true, mentionsTelehealth: true,
      crisisLine: '988', credentials: [], newestContent: null, platform: null, counselorCount: 1, directoryProfiles: [],
      ...site,
    },
  });
  const f = r.steps.flatMap((st) => st.findings).find((x) => x.id === 'client-first');
  return f?.checklist?.find((c) => /license|credential/i.test(c.text));
};
check('license on homepage: shown as found',
  credLine({ credentials: ['Kentucky Marriage and Family Therapist Associate', 'license number'] })?.ok, true);
const aboutOnly = credLine({ credentials: [], credentialsElsewhere: { page: 'About', path: '/about/', found: ['LMFT'] } });
check('license only on About: says where it is', /on your About page \(LMFT\)/.test(aboutOnly?.text ?? ''), true);
check('never says a license is missing from the site', /doesn\u2019t show|no license/i.test(aboutOnly?.text ?? ''), false);
check('none found: worded as "we didn\u2019t find"', /^We didn\u2019t find a license/.test(credLine({ credentials: [] })?.text ?? ''), true);

// ---- Connect or build (startPick.ts).
const startData = (over = {}, site = {}) => ({
  id: 'test', createdAt: '2026-12-10T12:00:00Z', contactName: null,
  practice: { name: 'Test Counseling', url: 'https://test.example', city: 'Louisville', state: 'KY' },
  rankings: [], authority: null, specialties: [], speed: { score: 80, loadSeconds: 2.1, screenshot: null },
  accessibility: null, site: { reachable: true, platform: 'Squarespace', contactForm: false, hasBusinessSchema: false, ...site },
  ...over,
});
const sp = (n, has) => Array.from({ length: n }, (_, i) => ({ name: 's' + i, hasPage: has }));
check('Connect pages-for-build threshold is 7', PAGES_FOR_BUILD, 7);
check('no website: build', pickStart(startData({ practice: { name: 'X', url: null, city: null, state: null } }))?.pick, 'build');
check('unreadable site: no suggestion', pickStart(startData({}, { reachable: false })), null);
check('fast Squarespace site: connect', pickStart(startData())?.pick, 'connect');
check('slow site (5.2s): build', pickStart(startData({ speed: { score: 30, loadSeconds: 5.2, screenshot: null } }))?.pick, 'build');
check('4.0s is not slow enough for build', pickStart(startData({ speed: { score: 50, loadSeconds: 4.0, screenshot: null } }))?.pick, 'connect');
check('6 missing specialty pages: connect', pickStart(startData({ specialties: sp(6, false) }))?.pick, 'connect');
check('7 missing specialty pages: build', pickStart(startData({ specialties: sp(7, false) }))?.pick, 'build');
check('untested builder: connect, confirm on a call', pickStart(startData({}, { platform: 'Showit' }))?.confirmBuilder, true);
check('no speed data: still connect', pickStart(startData({ speed: null }))?.pick, 'connect');

if (failed) {
  console.error(`\n${failed} audit check test(s) failed.`);
  process.exit(1);
}
console.log('\nAll audit check tests passed.');
