// /pricing.md: every price in plain text for AI assistants
// (rebuild/ai-seo-and-schema.md). Built from site.ts, same as /pricing.
import type { APIRoute } from 'astro';
import { SITE, TIERS, ADDONS, BUILD_FEE, CONNECT_FEE, CONNECT, BUILD_INCLUDES, TIER_MATRIX, DATA_PROMISE, HIPAA_ANSWER, GROUP_MIN, money } from '../lib/site';
import { withBase } from '../lib/url';

export const GET: APIRoute = ({ site }) => {
  const root = new URL(withBase('/'), site).toString().replace(/\/$/, '');
  const tiers = TIERS.map((t) => {
    return `### ${t.name}${t.recommended ? ' (recommended)' : ''}
- Solo practice: ${t.priceLabel}/mo
- Group practice (${GROUP_MIN} or more clinicians): ${t.groupPriceLabel}/mo. ${t.groupNote ?? ''}
- Plus a ${money(BUILD_FEE)} one-time website build, or ${money(CONNECT_FEE)} to connect a site you already have
- For: ${t.forWho}
${t.lead ? `- ${t.lead}\n` : ''}${t.features.map((f) => `  - ${f}`).join('\n')}
- Groups also get:
${t.groupFeatures.map((f) => `  - ${f}`).join('\n')}`;
  }).join('\n\n');
  const matrix = TIER_MATRIX.map((r) => `| ${r.step} | ${r.cells.join(' | ')} |`).join('\n');
  const body = `# ${SITE.name} pricing

Source: ${root}/pricing/. Month-to-month on every plan; no contracts. Every plan includes the whole Full Caseload System. There are two plans, which differ in who runs it, and each has a solo price and a group price (a group practice is ${GROUP_MIN} or more clinicians).

## Plans

${tiers}

## Every plan starts with a ${money(BUILD_FEE)} website build
${BUILD_INCLUDES.map((b) => `- ${b}`).join('\n')}

## ${CONNECT.title}

${CONNECT.summary}

What connecting adds:
${CONNECT.includes.map((b) => `- ${b}`).join('\n')}

What to know first:
${CONNECT.tradeoffs.map((b) => `- ${b}`).join('\n')}

${CONNECT.otherBuilders} ${CONNECT.credit} ${CONNECT.keeps}

## What each plan includes, by step

| Step | Self-Guided solo (${TIERS[0].priceLabel}) | Self-Guided group (${TIERS[0].groupPriceLabel}) | Done for You solo (${TIERS[1].priceLabel}) | Done for You group (${TIERS[1].groupPriceLabel}+) |
|---|---|---|---|---|
${matrix}

## Add-ons (any plan)
${ADDONS.map((a) => `- ${a.name}: ${a.priceLabel}. ${a.text}`).join('\n')}

## Data and privacy
- ${DATA_PROMISE}
- HIPAA: ${HIPAA_ANSWER}

## Next step
Free Caseload Audit, ready in minutes: ${root}${SITE.auditPath}/
`;
  return new Response(body, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
