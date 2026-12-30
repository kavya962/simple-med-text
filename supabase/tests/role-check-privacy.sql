-- Regression: role checks run with the caller's own access, so nobody can look up who the admins are.
-- All columns must be true.
select
  not prosecdef as runs_as_caller,
  not has_function_privilege('anon', oid, 'EXECUTE') as visitors_cannot_check,
  has_function_privilege('authenticated', oid, 'EXECUTE') as policies_can_check,
  has_table_privilege('authenticated', 'public.user_roles', 'SELECT') as users_can_read_own_role
from pg_proc
where oid = 'public.has_role(uuid, public.app_role)'::regprocedure;
