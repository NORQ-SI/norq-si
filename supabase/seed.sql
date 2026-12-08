-- DEVELOPMENT SEED DATA ONLY. Never run against production.
-- `supabase db reset` applies this after migrations on a local stack.
insert into public.profiles (id, email, full_name) values
  ('00000000-0000-4000-8000-000000000001', 'admin@norq.test', 'Dev Admin'),
  ('00000000-0000-4000-8000-000000000002', 'pm@norq.test', 'Dev Project Manager'),
  ('00000000-0000-4000-8000-000000000003', 'member@norq.test', 'Dev Team Member')
on conflict do nothing;
insert into public.team_memberships (profile_id, role) values
  ('00000000-0000-4000-8000-000000000001', 'admin'),
  ('00000000-0000-4000-8000-000000000002', 'project_manager'),
  ('00000000-0000-4000-8000-000000000003', 'team_member')
on conflict do nothing;
