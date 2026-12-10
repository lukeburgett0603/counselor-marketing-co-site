-- CMC only (never synced to the template).
--
-- "Connect your existing site" (2026-12-10; plan: connect-existing-site/plan.md).
-- Connect isn't a separate plan: it's a second way to start Self-Guided or
-- Done for You. A practice starts with a new website we build ($1,500
-- one-time) or keeps its own site and connects it ($495 one-time; counts in
-- full toward a later $1,500 build). The monthly plan and price are the same.
-- Values match src/lib/cmcPlans.ts STARTS.
alter table public.leads
  add column if not exists deal_start text;
alter table public.leads drop constraint if exists leads_deal_start_check;
alter table public.leads
  add constraint leads_deal_start_check check (deal_start is null or deal_start in ('build', 'connect'));

alter table public.client_sites
  add column if not exists start_type text;
alter table public.client_sites drop constraint if exists client_sites_start_type_check;
alter table public.client_sites
  add constraint client_sites_start_type_check check (start_type is null or start_type in ('build', 'connect'));
