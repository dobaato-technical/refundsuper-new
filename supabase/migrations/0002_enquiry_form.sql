-- NOT YET APPLIED to production (no owner access to the Supabase project). Until it is, the app stores
-- enquiry answers in `settings` rows keyed `enquiry:<lead id>` (src/lib/server/enquiryStore.js).
-- When applying this, also backfill leads.source/enquiry from those rows and remove enquiryStore.
--
-- Shareable enquiry form (/enquiry) stores its leads in the same `leads` table
-- as the estimator. Enquiry leads have no refund estimate, so the
-- estimator-only columns become nullable; the extra answers live in `enquiry`.
alter table public.leads
  alter column visa_type drop not null,
  alter column input_mode drop not null,
  alter column estimated_refund drop not null,
  add column source text not null default 'estimator'
    check (source in ('estimator','enquiry_form')),
  add column enquiry jsonb;

create index leads_source_idx on public.leads (source);
