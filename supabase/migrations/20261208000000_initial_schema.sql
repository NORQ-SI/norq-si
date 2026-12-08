-- NORQ.SI initial schema
-- Money: integer minor units + ISO 4217 currency code.
-- Access model: the application server uses the service-role key and enforces
-- authorization in code (src/lib/dal.ts). RLS is enabled on EVERY table with no
-- policies for anon/authenticated, so the public anon key cannot read or write
-- anything. If client-side Supabase access is ever introduced, add narrowly
-- scoped policies at that time.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- Users & team -----------------------------------------------------------------
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and position('@' in email) > 1),
  full_name text check (char_length(full_name) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.team_memberships (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  role text not null check (role in ('admin','project_manager','team_member')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.auth_tokens (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  purpose text not null check (purpose in ('magic_link','proposal')),
  email text not null,
  project_id uuid,
  quote_version_id uuid,
  redirect_to text,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index auth_tokens_expires_idx on public.auth_tokens(expires_at);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index sessions_profile_idx on public.sessions(profile_id);

-- Anonymous previews (short retention, see NORQ_PREVIEW_RETENTION_HOURS) -------
create table public.preview_sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  ip_hash text,
  turns jsonb not null default '[]'::jsonb,
  refinement_count integer not null default 0 check (refinement_count >= 0),
  latest_assessment jsonb,
  is_sample boolean not null default false,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index preview_sessions_expires_idx on public.preview_sessions(expires_at);

-- Projects ---------------------------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid references public.profiles(id) on delete set null,
  customer_email text not null check (customer_email = lower(customer_email)),
  customer_name text not null check (char_length(customer_name) between 1 and 200),
  company text,
  website text,
  phone text,
  desired_deadline text,
  additional_requirements text check (char_length(additional_requirements) <= 5000),
  budget_range text,
  marketing_consent boolean not null default false,
  privacy_consent_at timestamptz not null,
  title text not null check (char_length(title) between 1 and 200),
  category text,
  original_prompt text not null check (char_length(original_prompt) between 1 and 8000),
  assessment jsonb,
  assessment_is_sample boolean not null default false,
  status text not null default 'submitted' check (status in (
    'submitted','under_review','awaiting_clarification','quote_prepared','quote_sent',
    'awaiting_payment','paid','in_progress','awaiting_feedback','completed','cancelled')),
  proposal_status text not null default 'none' check (proposal_status in ('none','draft','sent','accepted','expired','declined')),
  payment_status text not null default 'none' check (payment_status in ('none','pending','paid','failed','refunded')),
  assigned_to uuid references public.profiles(id) on delete set null,
  quoted_amount_minor bigint check (quoted_amount_minor >= 0),
  currency text check (currency ~ '^[a-z]{3}$'),
  delivery_timeline text,
  customer_status_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_customer_email_idx on public.projects(customer_email);
create index projects_status_idx on public.projects(status);
create index projects_created_idx on public.projects(created_at desc);

create table public.project_conversations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  turns jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index project_conversations_project_idx on public.project_conversations(project_id);

create table public.project_assignments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (project_id, profile_id)
);

-- Staff-only. Never selected by any customer-facing query.
create table public.internal_notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  body text not null check (char_length(body) between 1 and 10000),
  created_at timestamptz not null default now()
);
create index internal_notes_project_idx on public.internal_notes(project_id);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  uploaded_by uuid references public.profiles(id) on delete set null,
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  scan_status text not null default 'pending' check (scan_status in ('pending','clean','rejected')),
  created_at timestamptz not null default now()
);
create index attachments_project_idx on public.attachments(project_id);

-- Quotes -----------------------------------------------------------------------
create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.projects(id) on delete cascade,
  current_version_id uuid,
  accepted_version_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.quote_versions (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  version integer not null check (version > 0),
  status text not null default 'draft' check (status in ('draft','sent','superseded','accepted','expired')),
  title text not null,
  scope text not null,
  deliverables jsonb not null default '[]'::jsonb,
  exclusions jsonb not null default '[]'::jsonb,
  pricing_mode text not null check (pricing_mode in ('fixed','itemized')),
  currency text not null check (currency ~ '^[a-z]{3}$'),
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  tax_label text,
  tax_rate_bps integer not null default 0 check (tax_rate_bps between 0 and 10000),
  tax_minor bigint not null default 0 check (tax_minor >= 0),
  total_minor bigint not null check (total_minor > 0 and total_minor = subtotal_minor + tax_minor),
  timeline text not null,
  revision_terms text,
  payment_terms text,
  expires_at timestamptz not null,
  created_by uuid not null references public.profiles(id),
  sent_at timestamptz,
  accepted_at timestamptz,
  accepted_by_email text,
  created_at timestamptz not null default now(),
  unique (quote_id, version)
);
create index quote_versions_project_idx on public.quote_versions(project_id);
alter table public.quotes
  add constraint quotes_current_version_fk foreign key (current_version_id) references public.quote_versions(id) on delete set null,
  add constraint quotes_accepted_version_fk foreign key (accepted_version_id) references public.quote_versions(id) on delete set null;
alter table public.auth_tokens
  add constraint auth_tokens_project_fk foreign key (project_id) references public.projects(id) on delete cascade,
  add constraint auth_tokens_quote_version_fk foreign key (quote_version_id) references public.quote_versions(id) on delete cascade;

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_version_id uuid not null references public.quote_versions(id) on delete cascade,
  position integer not null,
  description text not null,
  quantity integer not null check (quantity > 0),
  unit_amount_minor bigint not null check (unit_amount_minor >= 0),
  amount_minor bigint not null check (amount_minor = quantity * unit_amount_minor)
);
create index quote_items_version_idx on public.quote_items(quote_version_id);

-- Payments ---------------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  quote_version_id uuid not null references public.quote_versions(id) on delete restrict,
  provider text not null check (provider in ('stripe','dev_simulated')),
  checkout_session_id text not null unique,
  payment_intent_id text,
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null check (currency ~ '^[a-z]{3}$'),
  status text not null check (status in ('open','paid','failed','expired','cancelled')),
  receipt_url text,
  customer_email text not null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_project_idx on public.payments(project_id);
-- At most one successful payment per quote version: duplicate-payment guard.
create unique index payments_one_paid_per_version on public.payments(quote_version_id) where status = 'paid';

create table public.processed_events (
  id text primary key,
  provider text not null,
  type text not null,
  created_at timestamptz not null default now()
);

-- Activity ---------------------------------------------------------------------
create table public.project_status_history (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references public.profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
create index status_history_project_idx on public.project_status_history(project_id, created_at);

create table public.customer_messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  author_role text not null check (author_role in ('customer','staff')),
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index customer_messages_project_idx on public.customer_messages(project_id, created_at);

create table public.deliverables (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  description text,
  kind text not null check (kind in ('file','link')),
  storage_path text,
  url text check (url is null or url ~ '^https://'),
  file_name text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  check ((kind = 'file' and storage_path is not null) or (kind = 'link' and url is not null))
);
create index deliverables_project_idx on public.deliverables(project_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete set null,
  recipient text not null,
  template text not null,
  subject text not null,
  status text not null check (status in ('sent','dev_outbox','failed','skipped')),
  provider_id text,
  error text,
  body_html text,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_email text,
  action text not null,
  entity text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs(created_at desc);

create table public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- updated_at triggers
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger preview_sessions_updated before update on public.preview_sessions for each row execute function public.set_updated_at();
create trigger projects_updated before update on public.projects for each row execute function public.set_updated_at();
create trigger quotes_updated before update on public.quotes for each row execute function public.set_updated_at();
create trigger payments_updated before update on public.payments for each row execute function public.set_updated_at();

-- Row-level security: deny-by-default on every table.
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','team_memberships','auth_tokens','sessions','preview_sessions','projects',
    'project_conversations','project_assignments','internal_notes','attachments','quotes',
    'quote_versions','quote_items','payments','processed_events','project_status_history',
    'customer_messages','deliverables','notifications','audit_logs','app_settings'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Private storage bucket for deliverables and (when enabled) customer uploads.
insert into storage.buckets (id, name, public, file_size_limit)
values ('norq-private', 'norq-private', false, 52428800)
on conflict (id) do nothing;
