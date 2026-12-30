CREATE FUNCTION public.admin_report_list(_search text DEFAULT '', _before_time timestamptz DEFAULT NULL, _before_id uuid DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role) THEN
  RAISE EXCEPTION 'Admin access required' USING ERRCODE = '42501';
 END IF;
 IF length(coalesce(_search,'')) > 200 OR ((_before_time IS NULL) <> (_before_id IS NULL)) THEN
  RAISE EXCEPTION 'Invalid report search' USING ERRCODE = '22023';
 END IF;
 WITH matching AS (
 SELECT r.*, u.email AS patient_email FROM public.report_history r LEFT JOIN auth.users u ON u.id=r.user_id
 WHERE (coalesce(_search,'') = '' OR strpos(lower(r.file_name),lower(_search)) > 0 OR strpos(lower(coalesce(u.email,'')),lower(_search)) > 0)
 AND (_before_time IS NULL OR (r.created_at,r.id) < (_before_time,_before_id))
 ORDER BY r.created_at DESC,r.id DESC LIMIT 21
 ), page AS (SELECT * FROM matching ORDER BY created_at DESC,id DESC LIMIT 20)
 SELECT jsonb_build_object('reports',coalesce((SELECT jsonb_agg(to_jsonb(p) ORDER BY p.created_at DESC,p.id DESC) FROM page p),'[]'::jsonb),'has_more',(SELECT count(*) > 20 FROM matching)) INTO result;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.admin_report_list(text,timestamptz,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_report_list(text,timestamptz,uuid) TO authenticated;
COMMENT ON FUNCTION public.admin_report_list(text,timestamptz,uuid) IS 'Read-only admin access to saved explanations and account email; checks caller role before reading private data.';