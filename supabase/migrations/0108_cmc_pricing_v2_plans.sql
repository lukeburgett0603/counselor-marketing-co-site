-- CMC only (never synced to the template).
--
-- Pricing v2 (2026-12-05): two plans, each with a solo and a group price.
-- Adds the new plan values to the sales pipeline (leads.deal_plan) and the
-- client list (client_sites.plan). 'group' stays and means Done for You for
-- 2 to 5 clinicians, so existing records keep reading correctly.
-- Values match src/lib/cmcPlans.ts PLANS.
alter table public.leads drop constraint if exists leads_deal_plan_check;
alter table public.leads
  add constraint leads_deal_plan_check check (
    deal_plan in ('self-guided', 'self-guided-group', 'done-for-you', 'group', 'done-for-you-group-6', 'other')
  );

alter table public.client_sites drop constraint if exists client_sites_plan_check;
alter table public.client_sites
  add constraint client_sites_plan_check check (
    plan in ('self-guided', 'self-guided-group', 'done-for-you', 'group', 'done-for-you-group-6', 'other')
  );
