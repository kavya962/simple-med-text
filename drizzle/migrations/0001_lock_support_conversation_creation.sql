DROP POLICY IF EXISTS "Users create own conversation" ON public.support_conversations;
REVOKE INSERT ON public.support_conversations FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.support_conversations TO service_role;