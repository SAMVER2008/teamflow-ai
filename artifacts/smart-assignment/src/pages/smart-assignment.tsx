import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Gauge,
  Layers3,
  LoaderCircle,
  LockKeyhole,
  Menu,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Target,
  UsersRound,
  X,
  Zap,
} from 'lucide-react';
import {
  getGetAssignmentCandidatesQueryKey,
  getGetAssignmentDashboardQueryKey,
  getGetSmartAssignmentTaskQueryKey,
  useAssignSmartAssignment,
  useGetAssignmentCandidates,
  useGetAssignmentDashboard,
  useGetSmartAssignmentTask,
} from '@workspace/api-client-react';
import type {
  AssignmentCandidate,
  AssignmentResult,
  DashboardSummary,
} from '@workspace/api-client-react';

function Initials({ value, className = '' }: { value: string; className?: string }) {
  return (
    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#dce8e3] font-mono text-xs font-medium text-[#155c52] ${className}`}>
      {value}
    </div>
  );
}

function MetricIcon({ kind }: { kind: 'layers' | 'check' | 'risk' | 'gauge' }) {
  const Icon = kind === 'layers' ? Layers3 : kind === 'check' ? CheckCircle2 : kind === 'risk' ? AlertCircle : Gauge;
  return <Icon size={16} strokeWidth={1.8} />;
}

function StatCard({
  label,
  value,
  detail,
  kind,
  accent,
  testId,
}: {
  label: string;
  value: string | number;
  detail: string;
  kind: 'layers' | 'check' | 'risk' | 'gauge';
  accent: string;
  testId: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-[#e4dfd5] bg-[#fcfbf7] p-4 shadow-[0_3px_14px_rgba(36,44,50,.035)] transition-transform duration-300 hover:-translate-y-0.5" data-testid={`card-${testId}`}>
      <div className={`absolute inset-x-0 top-0 h-0.5 ${accent}`} />
      <div className="mb-4 flex items-center justify-between">
        <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.12em] text-[#7f817b]">
          <MetricIcon kind={kind} />
          {label}
        </span>
        <span className="h-1.5 w-1.5 rounded-full bg-[#a7b5ad]" />
      </div>
      <div className="flex items-end justify-between gap-2">
        <span className="font-mono text-[27px] font-medium leading-none tracking-[-.06em] text-[#1d2930]" data-testid={`text-${testId}-value`}>{value}</span>
        <span className="text-right text-[11px] leading-tight text-[#87877f]">{detail}</span>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4" data-testid="loading-dashboard">
      {[1, 2, 3, 4].map((item) => (
        <div key={item} className="h-[116px] rounded-2xl border border-[#e7e1d7] bg-[#faf9f4] p-4">
          <div className="skeleton-pulse h-3 w-24 rounded bg-[#e7e3da]" />
          <div className="skeleton-pulse mt-6 h-7 w-16 rounded bg-[#e7e3da]" />
        </div>
      ))}
    </div>
  );
}

function QueryError({ label, onRetry, testId }: { label: string; onRetry: () => void; testId: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#ebc8bd] bg-[#fff7f3] px-4 py-3 text-sm text-[#8b4639]" data-testid={testId}>
      <span className="flex items-center gap-2"><AlertCircle size={16} /> {label} could not load.</span>
      <button onClick={onRetry} className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold hover:bg-[#f8e7df]" data-testid={`button-retry-${testId}`}>
        <RefreshCcw size={13} /> Retry
      </button>
    </div>
  );
}

function ScoreBar({ label, value, tone = 'teal' }: { label: string; value: number; tone?: 'teal' | 'orange' | 'slate' }) {
  const color = tone === 'orange' ? 'bg-[#d7784a]' : tone === 'slate' ? 'bg-[#68757d]' : 'bg-[#278b7b]';
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-[11px] text-[#6f746f]">
        <span>{label}</span><span className="font-mono text-[#36444a]">{value}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[#e9e8e1]">
        <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
    </div>
  );
}

function CandidateCard({
  candidate,
  selected,
  onSelect,
  top,
}: {
  candidate: AssignmentCandidate;
  selected: boolean;
  onSelect: () => void;
  top: boolean;
}) {
  return (
    <button
      onClick={onSelect}
      className={`group w-full rounded-2xl border p-4 text-left transition-all duration-300 ${selected ? 'border-[#2a897a] bg-[#f4faf6] shadow-[0_8px_28px_rgba(33,110,95,.11)]' : 'border-[#e4dfd5] bg-[#fcfbf7] hover:-translate-y-0.5 hover:border-[#bccdc5] hover:bg-[#fdfcf9]'}`}
      data-testid={`button-select-candidate-${candidate.id}`}
    >
      <div className="flex items-start gap-3">
        <div className={`relative rounded-full p-0.5 ${selected ? 'bg-[#2a897a]' : 'bg-transparent'}`}>
          <Initials value={candidate.initials} />
          {selected && <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#f4faf6] bg-[#2a897a] text-white"><Check size={9} strokeWidth={3} /></span>}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-[#1e2c32]" data-testid={`text-candidate-name-${candidate.id}`}>{candidate.name}</p>
              <p className="mt-0.5 text-[11px] text-[#7c817e]">{candidate.role}</p>
            </div>
            {top && <span className="flex items-center gap-1 rounded-full bg-[#e2f0e9] px-2 py-1 text-[10px] font-bold uppercase tracking-[.08em] text-[#196b5c]"><Sparkles size={11} /> Best fit</span>}
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <p className="font-mono text-[29px] font-medium leading-none tracking-[-.07em] text-[#1c6158]" data-testid={`text-score-${candidate.id}`}>{candidate.recommendationScore}</p>
              <p className="mt-1 text-[10px] uppercase tracking-[.1em] text-[#84908a]">recommendation</p>
            </div>
            <div className={`rounded-full px-2 py-1 text-[10px] font-semibold ${candidate.status.toLowerCase().includes('avail') || candidate.status.toLowerCase().includes('ready') ? 'bg-[#e4f2e9] text-[#31745b]' : 'bg-[#fff0e6] text-[#a4542e]'}`}>
              {candidate.status}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[#e3e9e3] pt-3">
        <ScoreBar label="Skill match" value={candidate.skillMatch} />
        <ScoreBar label="Deadline safety" value={candidate.deadlineSafety} tone="orange" />
        <ScoreBar label="Availability" value={candidate.availability} tone="slate" />
        <ScoreBar label="Load balance" value={candidate.workloadBalance} />
      </div>
    </button>
  );
}

function WhyRahul({ candidate }: { candidate: AssignmentCandidate }) {
  const [open, setOpen] = useState(true);
  return (
    <section className="overflow-hidden rounded-2xl border border-[#d8e1da] bg-[#f3f8f3]" data-testid="section-why-candidate">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left" data-testid="button-toggle-why">
        <span className="flex items-center gap-2.5 text-sm font-semibold text-[#244c46]"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#d8ebe0] text-[#1f7668]"><CircleHelp size={16} /></span> Why {candidate.name}?</span>
        <ChevronDown size={17} className={`text-[#6a8f87] transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="border-t border-[#d8e1da] px-5 pb-5 pt-4">
          <p className="max-w-2xl text-[13px] leading-6 text-[#49625d]" data-testid="text-candidate-explanation">{candidate.explanation}</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[.12em] text-[#3c7b6a]"><Check size={13} /> Signals in favor</p>
              <ul className="space-y-2 text-xs text-[#4d655f]">
                {candidate.strengths.length ? candidate.strengths.map((strength) => <li key={strength} className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#4e9c83]" />{strength}</li>) : <li className="text-[#84928b]">No additional strengths returned.</li>}
              </ul>
            </div>
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[.12em] text-[#a76342]"><ShieldCheck size={13} /> Watchpoints</p>
              <ul className="space-y-2 text-xs text-[#6f665e]">
                {candidate.warnings.length ? candidate.warnings.map((warning) => <li key={warning} className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#d58b61]" />{warning}</li>) : <li className="text-[#84928b]">No watchpoints returned.</li>}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Dashboard({
  dashboard,
  loading,
  error,
  retry,
}: {
  dashboard?: DashboardSummary;
  loading: boolean;
  error: boolean;
  retry: () => void;
}) {
  if (loading) return <DashboardSkeleton />;
  if (error || !dashboard) return <QueryError label="Dashboard context" onRetry={retry} testId="error-dashboard" />;
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <StatCard label="Active tasks" value={dashboard.activeTasks} detail="in flight now" kind="layers" accent="bg-[#547a95]" testId="active-tasks" />
      <StatCard label="Assigned" value={dashboard.assignedTasks} detail={dashboard.lastAction ? 'updated just now' : 'this cycle'} kind="check" accent="bg-[#2b8a78]" testId="assigned-tasks" />
      <StatCard label="At risk" value={dashboard.atRiskTasks} detail={dashboard.atRiskTasks === 1 ? 'needs a closer look' : 'need a closer look'} kind="risk" accent="bg-[#d7784a]" testId="at-risk-tasks" />
      <StatCard label="Team capacity" value={`${dashboard.teamCapacityPercent}%`} detail={`${dashboard.workloadChangeHours >= 0 ? '+' : ''}${dashboard.workloadChangeHours}h after assign`} kind="gauge" accent="bg-[#a68b4c]" testId="team-capacity" />
    </div>
  );
}

export default function SmartAssignment() {
  const queryClient = useQueryClient();
  const taskQuery = useGetSmartAssignmentTask();
  const candidatesQuery = useGetAssignmentCandidates();
  const dashboardQuery = useGetAssignmentDashboard();
  const assignMutation = useAssignSmartAssignment();
  const [selectedId, setSelectedId] = useState<string>();
  const [result, setResult] = useState<AssignmentResult>();
  const [mobileMenu, setMobileMenu] = useState(false);

  const candidates = useMemo(
    () => [...(candidatesQuery.data ?? [])].sort((a, b) => b.recommendationScore - a.recommendationScore),
    [candidatesQuery.data],
  );
  const selected = candidates.find((candidate) => candidate.id === selectedId) ?? candidates[0];
  const isLoading = taskQuery.isLoading || candidatesQuery.isLoading || dashboardQuery.isLoading;
  const hasError = taskQuery.isError || candidatesQuery.isError;

  useEffect(() => {
    if (!selectedId && candidates[0]) setSelectedId(candidates[0].id);
  }, [candidates, selectedId]);

  const retryAll = () => {
    void Promise.all([taskQuery.refetch(), candidatesQuery.refetch(), dashboardQuery.refetch()]);
  };

  const assign = () => {
    if (!selected || assignMutation.isPending) return;
    assignMutation.mutate(
      { data: { candidateId: selected.id } },
      {
        onSuccess: (assignment) => {
          setResult(assignment);
          setSelectedId(assignment.candidate.id);
          void Promise.all([
            queryClient.invalidateQueries({ queryKey: getGetSmartAssignmentTaskQueryKey() }),
            queryClient.invalidateQueries({ queryKey: getGetAssignmentCandidatesQueryKey() }),
            queryClient.invalidateQueries({ queryKey: getGetAssignmentDashboardQueryKey() }),
          ]);
        },
      },
    );
  };

  const liveDashboard = result?.dashboard ?? dashboardQuery.data;
  const liveTask = result?.task ?? taskQuery.data;

  return (
    <div className="grain min-h-[100dvh] bg-[#f4f1e9] text-[#1d2930]">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[244px] flex-col bg-[#202d35] px-4 py-5 text-[#e7eee8] transition-transform duration-300 lg:translate-x-0 ${mobileMenu ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center gap-3 px-2">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#3c9d8b] text-[#193b37] shadow-[0_4px_14px_rgba(60,157,139,.25)]"><Target size={19} strokeWidth={2.2} /></div>
          <div><p className="font-display text-[17px] font-bold tracking-[-.04em] text-[#f0f4ee]">TeamFlow</p><p className="font-mono text-[9px] uppercase tracking-[.18em] text-[#8da49d]">operations cockpit</p></div>
        </div>
        <div className="mt-10 px-2 text-[10px] font-bold uppercase tracking-[.17em] text-[#768f89]">Workspace</div>
        <nav className="mt-3 space-y-1">
          <button className="flex w-full items-center gap-3 rounded-xl bg-[#30434a] px-3 py-2.5 text-left text-sm font-medium text-[#f0f4ee]" data-testid="button-nav-assignment"><Zap size={16} className="text-[#6dd0b8]" /> Smart assignment <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#6dd0b8]" /></button>
          <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#9eb0aa] transition-colors hover:bg-[#293b42] hover:text-[#eaf1ea]" data-testid="button-nav-workload"><BarChart3 size={16} /> Workload view</button>
          <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#9eb0aa] transition-colors hover:bg-[#293b42] hover:text-[#eaf1ea]" data-testid="button-nav-team"><UsersRound size={16} /> Team directory</button>
        </nav>
        <div className="mt-auto rounded-2xl border border-[#3d5355] bg-[#293b42] p-3">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.12em] text-[#9bb7ad]"><LockKeyhole size={13} /> Decision guardrails</div>
          <p className="mt-2 text-xs leading-5 text-[#b2c2bb]">Recommendations are explainable, workload-aware, and reversible.</p>
        </div>
        <div className="mt-4 flex items-center gap-3 border-t border-[#35474d] px-2 pt-4"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#d5a36a] font-mono text-[11px] font-bold text-[#3b2b1d]">AM</div><div><p className="text-xs font-semibold">Anika Mehta</p><p className="text-[10px] text-[#8da49d]">Team lead · Payments</p></div><ChevronRight size={14} className="ml-auto text-[#78908a]" /></div>
      </aside>
      {mobileMenu && <button className="fixed inset-0 z-30 bg-[#16242a]/40 lg:hidden" onClick={() => setMobileMenu(false)} aria-label="Close navigation" data-testid="button-close-navigation" />}

      <main className="min-h-[100dvh] lg:pl-[244px]">
        <header className="flex h-[72px] items-center justify-between border-b border-[#e4dfd5] bg-[#f7f4ed]/90 px-5 backdrop-blur-md sm:px-8 lg:px-11">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileMenu(true)} className="rounded-lg p-2 text-[#5d696c] hover:bg-[#e8e4da] lg:hidden" data-testid="button-open-navigation"><Menu size={20} /></button>
            <div><p className="text-[11px] font-bold uppercase tracking-[.15em] text-[#8a8b83]">Monday · 14 October 2024</p><h1 className="mt-0.5 font-display text-lg font-bold tracking-[-.04em] text-[#25343a]">Assignment desk</h1></div>
          </div>
          <div className="flex items-center gap-3"><div className="hidden items-center gap-2 rounded-full border border-[#dedbd0] bg-[#fbfaf6] px-3 py-1.5 text-[11px] text-[#69726e] sm:flex"><span className="h-1.5 w-1.5 rounded-full bg-[#42a58d]" /> Engine online</div><button className="flex h-9 w-9 items-center justify-center rounded-full border border-[#dedbd0] bg-[#fbfaf6] text-xs font-bold text-[#56666a]" data-testid="button-account-menu">AM</button></div>
        </header>

        <div className="mx-auto max-w-[1380px] px-5 py-7 sm:px-8 sm:py-9 lg:px-11">
          <div className="cockpit-rise flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div><div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.16em] text-[#2f8b7b]"><span className="h-1.5 w-1.5 rounded-full bg-[#2f8b7b]" /> Decision queue <span className="text-[#aaa99e]">/</span> 01</div><h2 className="mt-2 font-display text-[clamp(30px,4vw,46px)] font-bold leading-[1.02] tracking-[-.065em] text-[#1f3036]">Make the call.<br /><span className="text-[#77837f]">Know why.</span></h2></div>
            <div className="max-w-[280px] text-sm leading-6 text-[#69726e] sm:pb-1">A focused recommendation for a task that deserves a confident handoff.</div>
          </div>

          <div className="cockpit-rise cockpit-delay-1 mt-8">
            <Dashboard dashboard={liveDashboard} loading={dashboardQuery.isLoading} error={dashboardQuery.isError} retry={() => void dashboardQuery.refetch()} />
          </div>

          {hasError && (
            <div className="mt-5"><QueryError label="Assignment data" onRetry={retryAll} testId="error-assignment-data" /></div>
          )}
          {isLoading && !hasError ? (
            <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(330px,.7fr)]" data-testid="loading-workspace">
              <div className="h-[560px] animate-pulse rounded-3xl bg-[#eae6dc]" />
              <div className="h-[560px] animate-pulse rounded-3xl bg-[#eae6dc]" />
            </div>
          ) : !liveTask ? (
            <div className="mt-8 rounded-3xl border border-dashed border-[#cfc9bd] bg-[#faf8f2] px-6 py-16 text-center" data-testid="empty-task-state"><Target className="mx-auto text-[#90a49c]" size={28} /><p className="mt-3 font-display text-lg font-bold text-[#38484a]">No task is waiting for assignment</p><p className="mt-1 text-sm text-[#7d827d]">Your queue is clear. Check back when the next high-stakes task arrives.</p></div>
          ) : candidates.length === 0 ? (
            <div className="mt-8 rounded-3xl border border-dashed border-[#cfc9bd] bg-[#faf8f2] px-6 py-16 text-center" data-testid="empty-candidates-state"><UsersRound className="mx-auto text-[#90a49c]" size={28} /><p className="mt-3 font-display text-lg font-bold text-[#38484a]">No candidates returned</p><p className="mt-1 text-sm text-[#7d827d]">The task is here, but the ranking engine has no available candidates.</p></div>
          ) : (
            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.24fr)_minmax(350px,.76fr)]">
              <div className="space-y-6">
                <section className="cockpit-rise cockpit-delay-2 relative overflow-hidden rounded-3xl border border-[#e1dcd1] bg-[#fbfaf6] p-5 shadow-[0_12px_40px_rgba(53,57,48,.045)] sm:p-7" data-testid="section-task-details">
                  <div className="absolute right-0 top-0 h-36 w-36 translate-x-12 -translate-y-14 rounded-full border-[22px] border-[#e8f0ea] opacity-70" />
                  <div className="relative">
                    <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-[#fff0e7] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[.1em] text-[#b35732]" data-testid="status-task-priority">{liveTask.priority} priority</span><span className="flex items-center gap-1.5 rounded-full bg-[#f0eee6] px-2.5 py-1 font-mono text-[10px] text-[#6d756e]"><Clock3 size={12} /> due in {liveTask.deadlineHours}h</span><span className="font-mono text-[10px] text-[#9a9b92]">#{liveTask.id}</span></div>
                    <h3 className="mt-5 font-display text-[clamp(25px,3vw,37px)] font-bold tracking-[-.06em] text-[#23343a]" data-testid="text-task-title">{liveTask.title}</h3>
                    <div className="mt-6 flex flex-wrap gap-x-8 gap-y-4 border-t border-[#ebe6dc] pt-5">
                      <div><p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92938a]">Estimated effort</p><p className="mt-1.5 font-mono text-sm text-[#35474c]">{liveTask.estimatedEffortHours} hours</p></div>
                      <div><p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92938a]">Risk posture</p><p className={`mt-1.5 flex items-center gap-1.5 text-sm font-semibold ${liveTask.risk.toLowerCase().includes('high') ? 'text-[#b5583b]' : 'text-[#946d35]'}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{liveTask.risk}</p></div>
                      {liveTask.ownerName && <div><p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92938a]">Current owner</p><p className="mt-1.5 text-sm text-[#35474c]">{liveTask.ownerName}</p></div>}
                    </div>
                  </div>
                </section>

                <section className="cockpit-rise cockpit-delay-3" data-testid="section-candidates">
                  <div className="mb-3 flex items-end justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#8d9088]">Ranked by TeamFlow AI</p><h3 className="mt-1 font-display text-xl font-bold tracking-[-.045em] text-[#293b40]">Who can carry this?</h3></div><span className="font-mono text-[11px] text-[#9a9d96]">{candidates.length} candidates</span></div>
                  <div className="grid gap-3 md:grid-cols-2">{candidates.map((candidate, index) => <CandidateCard key={candidate.id} candidate={candidate} selected={selected?.id === candidate.id} onSelect={() => { setResult(undefined); setSelectedId(candidate.id); }} top={index === 0} />)}</div>
                </section>
              </div>

              <div className="space-y-5 lg:sticky lg:top-6">
                {result ? (
                  <section className="cockpit-rise overflow-hidden rounded-3xl border border-[#a8d2bf] bg-[#eaf7ee] p-6 shadow-[0_14px_34px_rgba(43,119,91,.12)]" data-testid="section-assignment-success">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2f8b70] text-white"><CheckCircle2 size={24} /></div>
                    <p className="mt-5 text-[10px] font-bold uppercase tracking-[.16em] text-[#347a63]">Assignment confirmed</p>
                    <h3 className="mt-2 font-display text-2xl font-bold tracking-[-.05em] text-[#1c4e40]">{result.message}</h3>
                    <div className="mt-5 rounded-2xl border border-[#c6e4d1] bg-[#f4fcf5]/70 p-4"><div className="flex items-center gap-3"><Initials value={result.candidate.initials} /><div><p className="text-sm font-semibold text-[#244d43]">{result.candidate.name}</p><p className="text-xs text-[#648278]">{result.task.title}</p></div></div><div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#d7ebdb] pt-3"><div><p className="text-[10px] uppercase tracking-[.1em] text-[#7d9a8d]">Projected load</p><p className="mt-1 font-mono text-sm text-[#2c5a4d]">{result.candidate.projectedWorkloadHours}h / {result.candidate.capacityHours}h</p></div><div><p className="text-[10px] uppercase tracking-[.1em] text-[#7d9a8d]">Team capacity</p><p className="mt-1 font-mono text-sm text-[#2c5a4d]">{result.dashboard.teamCapacityPercent}%</p></div></div></div>
                    <button onClick={() => setResult(undefined)} className="mt-5 flex items-center gap-2 text-xs font-semibold text-[#31745b] hover:text-[#1b5846]" data-testid="button-review-assignment"><ArrowRight size={14} /> Review another candidate</button>
                  </section>
                ) : selected ? (
                  <section className="cockpit-rise cockpit-delay-2 overflow-hidden rounded-3xl border border-[#315e5a] bg-[#24443f] p-6 text-[#eff7ed] shadow-[0_16px_42px_rgba(32,66,61,.18)]" data-testid="section-recommendation">
                    <div className="flex items-center justify-between"><p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.17em] text-[#9fd6c4]"><Sparkles size={14} /> Recommended decision</p><span className="rounded-full border border-[#57877b] px-2 py-1 text-[10px] font-mono text-[#c0e4d4]">AI-01</span></div>
                    <div className="mt-7 flex items-end gap-3"><p className="font-display text-[58px] font-bold leading-[.85] tracking-[-.09em] text-[#e5f4e8]" data-testid="text-recommendation-score">{selected.recommendationScore}</p><div className="pb-1"><p className="text-sm font-semibold text-[#d8ede0]">strongest fit</p><p className="text-[11px] text-[#9dc0b4]">of {candidates.length} ranked options</p></div></div>
                    <div className="mt-6 rounded-2xl border border-[#3e6b65] bg-[#1e3936]/55 p-4"><div className="flex items-center gap-3"><Initials value={selected.initials} className="bg-[#d9eee4] text-[#1e6558]" /><div><p className="text-sm font-semibold text-[#eff7ed]" data-testid="text-selected-candidate">{selected.name}</p><p className="text-[11px] text-[#a8c9be]">{selected.role}</p></div><CheckCircle2 className="ml-auto text-[#72c9a9]" size={18} /></div><p className="mt-4 text-[13px] leading-5 text-[#c5ddd2]">{selected.explanation}</p></div>
                    <button onClick={assign} disabled={assignMutation.isPending} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#e6a36e] px-4 py-3.5 text-sm font-bold text-[#442b1c] shadow-[0_5px_0_#bb7749] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#f0b17b] active:translate-y-0 active:shadow-none disabled:cursor-wait disabled:opacity-75" data-testid="button-assign-task">
                      {assignMutation.isPending ? <><LoaderCircle size={17} className="animate-spin" /> Confirming assignment…</> : <>Assign to {selected.name.split(' ')[0]} <ArrowRight size={17} /></>}
                    </button>
                    {assignMutation.isError && <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#542f2c] px-3 py-2 text-xs leading-5 text-[#ffd9c9]" data-testid="error-assign-task"><AlertCircle size={15} className="mt-0.5 shrink-0" /> Assignment could not be completed. Try again.</div>}
                    <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[10px] text-[#9dc0b4]"><ShieldCheck size={12} /> You can reassign anytime from the task view</p>
                  </section>
                ) : null}

                {selected && !result && <WhyRahul candidate={selected} />}

                <section className="rounded-2xl border border-[#e4dfd5] bg-[#fbfaf6] p-5" data-testid="section-alternatives">
                  <div className="flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#91938b]">The wider view</p><h3 className="mt-1 font-display text-lg font-bold tracking-[-.04em] text-[#314044]">Alternatives</h3></div><Gauge size={18} className="text-[#a0aaa4]" /></div>
                  <div className="mt-4 divide-y divide-[#ebe6dc]">{candidates.slice(1, 4).map((candidate) => <button key={candidate.id} onClick={() => { setResult(undefined); setSelectedId(candidate.id); }} className="flex w-full items-center gap-3 py-3 text-left first:pt-0 last:pb-0" data-testid={`button-alternative-${candidate.id}`}><Initials value={candidate.initials} className="h-8 w-8 text-[10px]" /><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-[#3c4a4d]">{candidate.name}</span><span className="block truncate text-[10px] text-[#92958d]">{candidate.role}</span></span><span className="font-mono text-xs text-[#5f7773]">{candidate.recommendationScore}</span><ChevronRight size={14} className="text-[#a5aca6]" /></button>)}</div>
                </section>
              </div>
            </div>
          )}
          <footer className="mt-10 flex flex-col justify-between gap-2 border-t border-[#e3ded4] pt-5 text-[10px] uppercase tracking-[.11em] text-[#999b92] sm:flex-row"><span>TeamFlow AI · Decision support, not decision replacement</span><span className="flex items-center gap-1.5"><LockKeyhole size={11} /> Private workspace</span></footer>
        </div>
      </main>
    </div>
  );
}