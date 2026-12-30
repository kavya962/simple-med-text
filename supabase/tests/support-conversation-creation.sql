-- Regression: only the support-chat function creates conversations, so users cannot pick their own status.
-- All columns must be true.
select
  not has_any_column_privilege('authenticated', 'public.support_conversations', 'INSERT') as users_cannot_create,
  not has_any_column_privilege('anon', 'public.support_conversations', 'INSERT') as visitors_cannot_create,
  has_table_privilege('service_role', 'public.support_conversations', 'INSERT') as chat_can_create,
  not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'support_conversations' and cmd in ('INSERT', 'ALL')
  ) as no_insert_policy;
