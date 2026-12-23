// Public contact-form submission endpoint — replaces LeadGenerator.astro's
// old direct `POST /rest/v1/leads` REST call so a server-side step can run
// on every real submission: inserting the lead is still the critical path
// (never blocked or failed by anything below), but this also sends a
// real-time "someone just submitted the form" notification email to
// whichever team member(s) business.lead_notification_email names (one
// text field, comma-separated for more than one address — set via the
// admin's Business info screen), with Reply-To set to the lead's own
// submitted email — replying in their normal email client (Outlook,
// Gmail, whatever) goes straight to the lead, no CRM/Resend involvement
// in that reply at all.
//
// Auth: deliberately NOT the "verify_jwt isn't enough, check getUser()"
// pattern every ADMIN-gated function in this project uses (publish-site,
// get-traffic-stats, etc.) — the opposite is true here: this endpoint is
// SUPPOSED to be callable by an anonymous site visitor. The default
// verify_jwt=true is satisfied by the anon key the public site already
// ships (same as every other anon-key REST call this app makes), and
// that's sufficient.
//
// Also the enforcement point for both of this form's spam defenses — the
// client-side honeypot field and Turnstile widget (LeadGenerator.astro)
// are only the UX half; a bot calling this function directly (bypassing
// the form's JS entirely, the way any curl-based test of this function
// already does) would sail through a client-only check. See the two
// checks right after body validation below.
//
// Config (`supabase secrets set ... --project-ref <ref>`):
//   NURTURE_RESEND_API_KEY          - reused from the nurture-sequence
//                                     feature (send-nurture-emails)
//                                     rather than provisioning a second
//                                     Resend key — same verified sending
//                                     domain works fine for a
//                                     transactional notification like
//                                     this one.
//   NURTURE_SENDER_EMAIL            - same reuse.
//   CLOUDFLARE_TURNSTILE_SECRET_KEY - optional; only set for a client who
//                                     has business.cloudflare_turnstile_site_key
//                                     configured (see 0042_turnstile_site_key.sql).
//                                     Unset means this function skips
//                                     Turnstile verification entirely —
//                                     same graceful-degrade pattern as
//                                     every other optional integration in
//                                     this app.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected automatically.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { buildLeadAutoReply } from '../_shared/leadAutoReply.ts';
import { BRAND } from '../_shared/brand.ts'; // CMC-ONLY: keep when syncing
import { practiceDomain, domainFromUrl, domainFromEmail } from '../_shared/practiceDomain.ts'; // CMC-ONLY: keep when syncing
import { renderEmail } from '../_shared/emailLayout.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const SESSION_FORMAT_LABELS: Record<string, string> = {
  in_person: 'In-Person',
  telehealth: 'Telehealth',
};

// Copy of src/lib/leadSource.ts's LEAD_SOURCES (Deno can't import from
// src/). Add a new option in both places.
const LEAD_SOURCE_LABELS: Record<string, string> = {
  google_search: 'Google search',
  google_maps: 'Google Maps',
  ai_assistant: 'ChatGPT or another AI assistant',
  directory: 'Psychology Today or another directory',
  insurance: 'My insurance company',
  doctor: 'My doctor or another healthcare provider',
  professional: 'An attorney or other professional',
  church: 'My church or pastor',
  friend_family: 'A friend or family member',
  social_media: 'Social media',
  other: 'Other',
  // CMC-ONLY (keep when syncing): TMC audit form sources, matching
  // TMC_AUDIT_SOURCES in src/lib/leadSource.ts.
  luke_reached_out: 'Luke emailed me',
  colleague: 'A colleague or friend',
  supervisor_consultant: 'My supervisor or a practice consultant',
  workshop: 'A workshop or talk',
  linkedin: 'LinkedIn',
  online_group: 'An online group or forum',
  freedom: 'Freedom Counseling Services',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  // CMC-ONLY (keep when syncing from the template): step 2 of CMC's audit
  // form attaches details to the lead it just created.
  // Optional follow-up details for a lead this visitor just created (the
  // audit form's step 2, 2026-09-30 rebuild). Appends to that lead's
  // message instead of inserting a duplicate. Requires the id returned by
  // the first call AND the same email, and only within 2 hours, so a
  // guessed id alone can't write to someone else's lead.
  if (typeof body.details_for === 'string') {
    const detailEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const details = typeof body.details === 'string' ? body.details.trim().slice(0, 4000) : '';
    const detailPhone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) : '';
    if (!detailEmail || (!details && !detailPhone)) {
      return jsonResponse({ error: 'Nothing to add' }, 400);
    }
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: existing } = await admin
      .from('leads')
      .select('id, email, message, phone, created_at, returned_at')
      .eq('id', body.details_for)
      .maybeSingle();
    const within2h = (t: string | null) => !!t && Date.now() - new Date(t).getTime() < 2 * 60 * 60 * 1000;
    // CMC-ONLY (phase 4): a returning person's details go on their latest
    // "reached out again" entry, not into their original message.
    const returnedNow = existing && !within2h(existing.created_at) && within2h(existing.returned_at);
    const fresh = existing && (within2h(existing.created_at) || returnedNow);
    if (!existing || !fresh || String(existing.email).trim().toLowerCase() !== detailEmail) {
      return jsonResponse({ error: 'Could not add details' }, 400);
    }
    const update: Record<string, unknown> = {};
    if (details && returnedNow) {
      const { data: ev } = await admin
        .from('lead_events')
        .select('id, detail')
        .eq('lead_id', existing.id)
        .eq('kind', 'returned')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (ev) {
        const prev = (ev.detail ?? {}) as Record<string, unknown>;
        const message = prev.message ? `${prev.message}\n\n${details}` : details;
        await admin.from('lead_events').update({ detail: { ...prev, message } }).eq('id', ev.id);
      }
    } else if (details) update.message = existing.message ? `${existing.message}\n\n${details}` : details;
    if (detailPhone && !existing.phone) update.phone = detailPhone;
    if (Object.keys(update).length) {
      const { error: updateError } = await admin.from('leads').update(update).eq('id', existing.id);
      if (updateError) return jsonResponse({ error: 'Could not add details' }, 500);
    }
    return jsonResponse({ ok: true });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!name || !email) {
    return jsonResponse({ error: 'Name and email are required' }, 400);
  }

  // Honeypot (hidden field `hp_website` in the request; the form's input is
  // named hp_leave_blank so browser autofill never fills it). Changed
  // 2026-11-18: Chrome autofilled the old input (named "hp_website") on a
  // real audit request, and the inquiry was silently thrown away. Now the
  // honeypot only decides when Turnstile isn't set up; when it is, a real
  // Turnstile pass below wins and the inquiry is saved.
  const honeypotValue = typeof body.hp_website === 'string' ? body.hp_website.trim() : '';
  const turnstileConfigured = !!Deno.env.get('CLOUDFLARE_TURNSTILE_SECRET_KEY');
  if (honeypotValue && !turnstileConfigured) {
    console.warn('submit-lead: honeypot filled, inquiry dropped (no Turnstile on this project)');
    return jsonResponse({ ok: true });
  }
  if (honeypotValue) console.warn('submit-lead: honeypot filled; Turnstile decides');

  // Turnstile: only enforced when this project has a secret key configured
  // (i.e. the client opted in via Cloudflare's dashboard). Unlike the
  // honeypot, a failure here is reported as a real error — a legitimate
  // visitor who hit a network/JS hiccup benefits from knowing to retry,
  // and a targeted bot presenting a bad/missing token isn't the kind of
  // unsophisticated automation the honeypot's "don't tip it off" reasoning
  // is aimed at.
  const turnstileSecretKey = Deno.env.get('CLOUDFLARE_TURNSTILE_SECRET_KEY');
  if (turnstileSecretKey) {
    const turnstileToken = typeof body.turnstile_token === 'string' ? body.turnstile_token : '';
    if (!turnstileToken) {
      return jsonResponse({ error: 'Spam verification failed — please try again.' }, 400);
    }
    const remoteIp = req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    const verifyResponse = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: turnstileSecretKey,
        response: turnstileToken,
        ...(remoteIp ? { remoteip: remoteIp } : {}),
      }),
    });
    const verifyResult = await verifyResponse.json().catch(() => ({ success: false }));
    if (!verifyResult.success) {
      return jsonResponse({ error: 'Spam verification failed — please try again.' }, 400);
    }
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  // Insert is the one part of this function that must succeed for the
  // response to report success — capturing the lead is the whole point,
  // and nothing below (the notification email) is allowed to jeopardize
  // that, matching this project's standing "never let a secondary effect
  // block the primary write" discipline (see triggerRebuild() failures
  // elsewhere in this app degrading to a warning, never a rollback).
  const insertPayload: Record<string, unknown> = {
    name,
    email,
    phone: typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : null,
    message: typeof body.message === 'string' && body.message.trim() ? body.message.trim() : null,
    source_page: typeof body.source_page === 'string' ? body.source_page : null,
  };
  if ('existing_website_url' in body) {
    insertPayload.existing_website_url =
      typeof body.existing_website_url === 'string' && body.existing_website_url.trim()
        ? body.existing_website_url.trim()
        : null;
  }
  if ('preferred_counselor_page_id' in body) {
    insertPayload.preferred_counselor_page_id = body.preferred_counselor_page_id || null;
  }
  if ('preferred_session_format' in body) {
    insertPayload.preferred_session_format = body.preferred_session_format || null;
  }
  // "How did you hear about us?" — sanitized to a known value here rather
  // than by a DB CHECK constraint, so an unexpected value is dropped
  // instead of failing the whole lead insert. Keep in sync with
  // src/lib/leadSource.ts.
  if ('lead_source' in body) {
    insertPayload.lead_source =
      typeof body.lead_source === 'string' && LEAD_SOURCE_LABELS[body.lead_source] ? body.lead_source : null;
    insertPayload.lead_source_detail =
      typeof body.lead_source_detail === 'string' && body.lead_source_detail.trim()
        ? body.lead_source_detail.trim().slice(0, 120)
        : null;
  }
  // Google Ads attribution (0072_ad_attribution.sql): click IDs and UTM
  // tags the visitor's own browser remembered from their landing URL.
  // Treated as untrusted input: only known keys, strings, length-capped.
  if (body.attribution && typeof body.attribution === 'object') {
    const a = body.attribution as Record<string, unknown>;
    for (const key of ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'landing_page']) {
      const value = a[key];
      if (typeof value === 'string' && value.trim()) insertPayload[key] = value.trim().slice(0, 300);
    }
  }
  // A guide-download submission (LeadMagnet.astro) — a distinct, lower-
  // intent signal from a real appointment request, see CLAUDE.md's
  // "Contacts vs. leads" section. Only present when this call came from
  // that form, never from LeadGenerator.astro's contact form.
  if ('lead_magnet_id' in body) {
    insertPayload.lead_magnet_id = body.lead_magnet_id || null;
  }

  // CMC-ONLY (keep when syncing; CRM phase 4, migration 0106): one record
  // per person. Someone who already has an inquiry and reaches out again
  // with the same email joins that record instead of starting a new one:
  // the new message goes on their timeline, blanks get filled, and a Lost /
  // Not a fit record goes back to Waiting. Guide downloads stay separate.
  let returning = false;
  let lead: { id: string } | null = null;
  if (!insertPayload.lead_magnet_id && email) {
    const pattern = email.replace(/[\\%_]/g, (c) => `\\${c}`);
    const { data: prior } = await supabase
      .from('leads')
      .select('id, status, phone, existing_website_url, practice_domain, return_count')
      .ilike('email', pattern)
      .is('lead_magnet_id', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (prior) {
      const now = new Date().toISOString();
      const update: Record<string, unknown> = {
        returned_at: now,
        unread_return_at: now,
        return_count: (prior.return_count ?? 0) + 1,
        last_activity_at: now,
      };
      if (!prior.phone && insertPayload.phone) update.phone = insertPayload.phone;
      if (!prior.existing_website_url && insertPayload.existing_website_url) update.existing_website_url = insertPayload.existing_website_url;
      // A website beats a work-email domain; never replace one website with another.
      const siteDomain = domainFromUrl(insertPayload.existing_website_url as string | null);
      if (siteDomain && (!prior.practice_domain || prior.practice_domain === domainFromEmail(email))) update.practice_domain = siteDomain;
      else if (!prior.practice_domain) {
        const d = domainFromEmail(email);
        if (d) update.practice_domain = d;
      }
      // A fresh start: back to Waiting, and a new audit's follow-ups may run.
      if (prior.status === 'referred' || prior.status === 'withdrawn') {
        update.status = 'new';
        update.followups_paused_at = null;
      }
      const { error: updateError } = await supabase.from('leads').update(update).eq('id', prior.id);
      if (updateError) return jsonResponse({ error: 'Could not save lead: ' + updateError.message }, 500);
      await supabase.from('lead_events').insert({
        lead_id: prior.id,
        kind: 'returned',
        detail: {
          source_page: insertPayload.source_page ?? null,
          message: insertPayload.message ?? null,
          website: insertPayload.existing_website_url ?? null,
          name,
        },
      });
      lead = { id: prior.id };
      returning = true;
    }
  }
  if (!lead) {
    if (!insertPayload.lead_magnet_id) {
      const d = practiceDomain(insertPayload.existing_website_url as string | null, email);
      if (d) insertPayload.practice_domain = d;
    }
    const { data: created, error: insertError } = await supabase
      .from('leads')
      .insert(insertPayload)
      .select('id')
      .single();

    if (insertError) {
      return jsonResponse({ error: 'Could not save lead: ' + insertError.message }, 500);
    }
    lead = created;
  }

  // Everything from here down is best-effort. A failure here still
  // returns { ok: true } to the visitor — the lead is already safely in
  // the database and visible in the admin dashboard either way. Also
  // skipped entirely for a guide download — the notification email
  // below is written as "New appointment request from X" and would be
  // actively misleading for a lower-intent lead-magnet signal instead.
  try {
    if (insertPayload.lead_magnet_id) {
      return jsonResponse({ ok: true, id: lead.id });
    }
    const resendApiKey = Deno.env.get('NURTURE_RESEND_API_KEY');
    const senderEmail = Deno.env.get('NURTURE_SENDER_EMAIL');

    const { data: business } = await supabase
      .from('business')
      .select('display_name, lead_notification_email')
      .maybeSingle();

    // business.lead_notification_email is a single text field that can hold
    // more than one address, comma-separated (set via the admin's Business
    // info screen) — split it into the array Resend's `to` field expects.
    const notificationRecipients = (business?.lead_notification_email ?? '')
      .split(',')
      .map((s: string) => s.trim())
      .filter(Boolean);

    if (resendApiKey && senderEmail && notificationRecipients.length > 0) {
      let counselorName: string | null = null;
      if (insertPayload.preferred_counselor_page_id) {
        const { data: counselorPage } = await supabase
          .from('pages')
          .select('title')
          .eq('id', insertPayload.preferred_counselor_page_id)
          .maybeSingle();
        counselorName = counselorPage?.title ?? null;
      }

      const rows: [string, string | null][] = [
        ['Name', name],
        ['Email', email],
        ['Phone', insertPayload.phone as string | null],
        [
          'Preferred counselor',
          counselorName,
        ],
        [
          'Preferred session format',
          insertPayload.preferred_session_format
            ? (SESSION_FORMAT_LABELS[insertPayload.preferred_session_format as string] ??
              (insertPayload.preferred_session_format as string))
            : null,
        ],
        [
          'Heard about us',
          insertPayload.lead_source
            ? LEAD_SOURCE_LABELS[insertPayload.lead_source as string] +
              (insertPayload.lead_source_detail ? ` (${insertPayload.lead_source_detail as string})` : '')
            : null,
        ],
        [
          'Came from',
          insertPayload.gclid || insertPayload.gbraid || insertPayload.wbraid
            ? `Google Ads${insertPayload.utm_campaign ? ` (${insertPayload.utm_campaign as string})` : ''}`
            : null,
        ],
        ['Current website', insertPayload.existing_website_url as string | null],
        ['From page', (insertPayload.source_page as string | null) ?? '(homepage)'],
      ];
      const isCalculator = insertPayload.source_page === 'caseload-calculator';
      const notificationHtml = renderEmail({
        brand: BRAND,
        label: returning ? 'Reached out again' : isCalculator ? 'Caseload Calculator' : 'New inquiry',
        preheader: name,
        facts: [...rows, ['Message', (insertPayload.message as string | null) ?? null]],
        button: { text: 'Open the inquiry', url: `${BRAND.siteUrl}admin/crm/?lead=${lead.id}` },
        after: [`<span style="font-size:14px;color:#52525b;">Reply to this email to write to ${escapeHtml(name)} directly.</span>`],
      });

      const fromHeader = business.display_name ? `${business.display_name} <${senderEmail}>` : senderEmail;

      const resendResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendApiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: fromHeader,
          to: notificationRecipients,
          reply_to: email,
          // CMC-ONLY subject (keep when syncing from the template).
          subject: `${returning ? 'Reached out again: ' : ''}${isCalculator ? 'Caseload Calculator results' : 'New audit request'} from ${name}`,
          html: notificationHtml,
        }),
      });
      // fetch() only rejects on a network-level failure — a non-2xx from
      // Resend (bad key, unverified sender domain, etc.) resolves normally
      // and was previously never inspected at all, so a rejected send was
      // indistinguishable from a real one: the lead still saved, the
      // visitor still saw success, and nothing anywhere recorded that the
      // notification silently never went out. Logging (not throwing) keeps
      // this non-blocking while making a real failure visible in the
      // function's logs instead of invisible.
      if (!resendResponse.ok) {
        console.error('submit-lead: Resend rejected the notification email', {
          status: resendResponse.status,
          body: await resendResponse.text(),
        });
      }
    }
  } catch (err) {
    // Swallow — notification email is a nice-to-have, never surfaced to
    // the visitor and never allowed to make a captured lead look failed.
    // Still logged, for the same reason as the non-2xx case above.
    console.error('submit-lead: notification email threw', err);
  }

  // Automatic reply to the lead (0070_lead_auto_reply.sql). Its own
  // try/catch, independent of the practice notification above, so either
  // one failing never stops the other. Appointment requests only: a guide
  // download already returned above and gets its nurture sequence instead.
  try {
    const resendApiKey = Deno.env.get('NURTURE_RESEND_API_KEY');
    const senderEmail = Deno.env.get('NURTURE_SENDER_EMAIL');
    const { data: biz } = await supabase
      .from('business')
      .select(
        'display_name, telephone, lead_notification_email, lead_response_time_note, lead_auto_reply_enabled, lead_auto_reply_message, show_crisis_resources'
      )
      .maybeSingle();

    if (resendApiKey && senderEmail && biz?.lead_auto_reply_enabled && email) {
      const { subject, html } = buildLeadAutoReply({
        leadName: name,
        practiceName: biz.display_name,
        customMessage: biz.lead_auto_reply_message,
        responseTimeNote: biz.lead_response_time_note,
        telephone: biz.telephone,
        showCrisisResources: biz.show_crisis_resources !== false,
        brand: BRAND,
      });
      // Replies go to the practice's own inbox (the first lead-notification
      // address), never to the no-reply sending address.
      const replyTo = (biz.lead_notification_email ?? '').split(',').map((s: string) => s.trim()).filter(Boolean)[0];
      const fromHeader = `${biz.display_name} <${senderEmail}>`;

      const replyResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendApiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: fromHeader, to: [email], ...(replyTo ? { reply_to: replyTo } : {}), subject, html }),
      });
      if (replyResponse.ok) {
        await supabase.from('leads').update({ auto_reply_sent_at: new Date().toISOString() }).eq('id', lead.id);
      } else {
        console.error('submit-lead: Resend rejected the lead auto-reply', {
          status: replyResponse.status,
          body: await replyResponse.text(),
        });
      }
    }
  } catch (err) {
    console.error('submit-lead: lead auto-reply threw', err);
  }

  return jsonResponse({ ok: true, id: lead.id });
});
