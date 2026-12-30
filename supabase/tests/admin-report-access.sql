-- All columns must be true. Run the companion Python test for authenticated access and pagination.
SELECT
  NOT has_function_privilege('anon','public.admin_report_list(text,timestamptz,uuid)','EXECUTE') AS visitors_denied,
  has_function_privilege('authenticated','public.admin_report_list(text,timestamptz,uuid)','EXECUTE') AS signed_in_can_call_guard,
  EXISTS (SELECT 1 FROM pg_policies WHERE tablename='report_history' AND cmd='SELECT' AND qual='(auth.uid() = user_id)') AS patients_read_only_own_reports,
  NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='report_history' AND cmd IN ('UPDATE','DELETE') AND qual <> '(auth.uid() = user_id)') AS other_patients_reports_read_only;
