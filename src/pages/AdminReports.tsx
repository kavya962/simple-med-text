import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, FileText, Shield } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ReportAnalysis } from '@/components/ReportAnalysis';

type SavedReport = {
  id: string; file_name: string; patient_email: string | null; user_id: string;
  created_at: string; language: string; summary: string;
  key_findings: string[]; precautions: string[]; next_steps: string[];
};
type ReportPage = { reports: SavedReport[]; has_more: boolean };

export default function AdminReports() {
  const { isAdmin, checking, user } = useIsAdmin();
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const beforeTime = params.get('before') || null;
  const beforeId = params.get('cursor') || null;
  const selectedId = params.get('report');
  const query = useQuery({
    queryKey: ['admin-reports', user?.id, search, beforeTime, beforeId],
    enabled: !checking && isAdmin && !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_report_list', {
        _search: search, _before_time: beforeTime, _before_id: beforeId,
      });
      if (error) throw error;
      return data as unknown as ReportPage;
    },
    staleTime: 0,
  });
  if (checking) return <p className="p-8 text-muted-foreground" role="status">Checking admin access…</p>;
  if (!isAdmin || !user) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 px-4">
      <p>This page is for admins only.</p>
      <Link to="/" className="text-primary underline">Back home</Link>
    </div>
  );
  const reports = query.data?.reports ?? [];
  const selected = reports.find((r) => r.id === selectedId);
  const last = reports[reports.length - 1];
  const resetPage = () => setParams((prev) => {
    const next = new URLSearchParams(prev);
    next.delete('before'); next.delete('cursor'); next.delete('report'); return next;
  });
  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-wrap justify-between gap-3">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="w-4 h-4" />Back home</Link>
          <Link to="/admin/support" className="text-sm text-primary underline">Support inbox</Link>
        </div>
        <div>
          <h1 className="text-3xl font-display font-semibold">Patient reports</h1>
          <p className="text-muted-foreground mt-2">All saved report explanations, newest first. Original uploaded files are not stored here.</p>
        </div>
        <p className="flex items-start gap-2 rounded-xl border border-border bg-primary/5 p-4 text-sm text-muted-foreground">
          <Shield className="w-4 h-4 shrink-0 mt-0.5" />Private health information. Admin access is read-only; use these reports only to help patients.
        </p>
        <label className="block space-y-2">
          <span className="text-sm font-medium">Search by patient email or file name</span>
          <Input value={search} maxLength={200} placeholder="Search reports…" onChange={(e) => {
            const value = e.target.value;
            setParams((prev) => {
              const next = new URLSearchParams(prev);
              if (value) next.set('search', value); else next.delete('search');
              next.delete('before'); next.delete('cursor'); next.delete('report'); return next;
            }, { replace: true });
          }} />
        </label>
        {query.isPending && <p role="status">Loading reports…</p>}
        {query.isError && <div role="alert" className="space-y-2"><p>Could not load reports. Please try again.</p><Button variant="outline" onClick={() => query.refetch()}>Try again</Button></div>}
        {query.isSuccess && <>
          {reports.length === 0 ? <p className="text-muted-foreground py-8">{search ? 'No reports match your search.' : 'No saved reports yet.'}</p> : (
            <div className="grid lg:grid-cols-[320px_1fr] gap-6 items-start">
              <div className="rounded-xl border border-border overflow-hidden" aria-label="Saved reports">
                {reports.map((r) => <button key={r.id} className={`w-full text-left p-4 border-b border-border last:border-b-0 hover:bg-muted transition-colors ${selectedId === r.id ? 'bg-primary/10' : 'bg-card'}`}
                  aria-pressed={selectedId === r.id} onClick={() => setParams((prev) => { const next = new URLSearchParams(prev); next.set('report', r.id); return next; })}>
                  <span className="flex items-start gap-2 font-medium break-all"><FileText className="w-4 h-4 shrink-0 mt-1" />{r.file_name}</span>
                  <span className="block text-sm text-muted-foreground break-all mt-2">{r.patient_email ?? 'Email unavailable'}</span>
                  <span className="block text-xs text-muted-foreground mt-1">{new Date(r.created_at).toLocaleString()} · {r.language}</span>
                </button>)}
              </div>
              {selected ? <section className="min-w-0 break-words space-y-4" aria-label="Report details">
                <div className="rounded-xl border border-border p-4 bg-card">
                  <h2 className="font-semibold break-all">{selected.file_name}</h2>
                  <p className="text-sm text-muted-foreground break-all">{selected.patient_email ?? 'Email unavailable'} · {new Date(selected.created_at).toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground mt-1">Saved language: {selected.language}</p>
                </div>
                <ReportAnalysis analysis={{ summary: selected.summary, keyFindings: selected.key_findings, precautions: selected.precautions, nextSteps: selected.next_steps }} />
              </section> : <p className="rounded-xl border border-dashed border-border p-8 text-muted-foreground">Select a report to view its full explanation.</p>}
            </div>
          )}
          <div className="flex gap-3">
            {beforeTime && <Button variant="outline" onClick={resetPage}>First page</Button>}
            {query.data.has_more && last && <Button variant="outline" onClick={() => setParams((prev) => {
              const next = new URLSearchParams(prev); next.set('before', last.created_at); next.set('cursor', last.id); next.delete('report'); return next;
            })}>Next page</Button>}
          </div>
        </>}
      </div>
    </main>
  );
}