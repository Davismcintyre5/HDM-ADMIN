import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOverview } from '../../services/nexguard/dashboard';
import Button from '../../components/nexguard/ui/Button';
import Spinner from '../../components/nexguard/ui/Spinner';
import {
  HiArrowRight,
  HiCreditCard,
  HiCube,
  HiExclamation,
  HiHeart,
  HiKey,
  HiRefresh,
  HiSearch,
  HiShieldCheck,
  HiSparkles,
  HiUsers,
} from 'react-icons/hi';

const metrics = [
  {
    key: 'total_users',
    label: 'Total users',
    description: 'Registered accounts',
    Icon: HiUsers,
    tone: 'bg-blue-500/10 text-blue-600 dark:text-blue-300',
  },
  {
    key: 'total_threats_blocked',
    label: 'Threats blocked',
    description: 'Recorded security events',
    Icon: HiShieldCheck,
    tone: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  },
  {
    key: 'active_trials',
    label: 'Active trials',
    description: 'Trial subscriptions',
    Icon: HiSearch,
    tone: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  },
];

const quickActions = [
  {
    label: 'Users',
    description: 'Manage accounts and access',
    path: '/nexguard/clients',
    Icon: HiUsers,
    tone: 'bg-blue-500/10 text-blue-600 dark:text-blue-300',
  },
  {
    label: 'API keys',
    description: 'Review and revoke keys',
    path: '/nexguard/keys',
    Icon: HiKey,
    tone: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  {
    label: 'Threats',
    description: 'Inspect recent detections',
    path: '/nexguard/threats',
    Icon: HiExclamation,
    tone: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
  },
  {
    label: 'Payments',
    description: 'Review payment records',
    path: '/nexguard/payments',
    Icon: HiCreditCard,
    tone: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  {
    label: 'Plans',
    description: 'Update pricing and availability',
    path: '/nexguard/plans',
    Icon: HiCube,
    tone: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  },
  {
    label: 'Health',
    description: 'Check infrastructure status',
    path: '/nexguard/health',
    Icon: HiHeart,
    tone: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  },
];

function formatCount(value) {
  const count = Number(value);
  return Number.isFinite(count) ? count.toLocaleString() : '—';
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getOverview();
      const overview = response?.data || response;
      if (!overview || typeof overview !== 'object' || Array.isArray(overview)) {
        throw new Error('Unexpected dashboard response');
      }
      setData(overview);
    } catch (requestError) {
      setError(
        requestError?.response?.data?.error
          || requestError?.response?.data?.message
          || requestError?.message
          || 'Unable to load dashboard overview',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchOverview(); }, [fetchOverview]);

  if (loading && !data) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  if (error && !data) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-red-500/20 bg-red-500/[0.04] px-6 py-12 text-center">
        <p className="mb-4 text-sm text-red-500">{error}</p>
        <Button onClick={fetchOverview}>Retry</Button>
      </div>
    );
  }

  const overview = data || {};
  const isHealthy = overview.system_status === 'healthy';

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-400">
            NexGuard control center
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">Dashboard</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            A live overview of users, threat activity, and platform status.
          </p>
        </div>
        <Button variant="outline" onClick={fetchOverview} loading={loading}>
          <HiRefresh className="mr-2 h-4 w-4" /> Refresh overview
        </Button>
      </header>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
          <span>Refresh failed: {error}</span>
          <Button size="sm" variant="outline" onClick={fetchOverview}>Try again</Button>
        </div>
      )}

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-cyan-700 via-cyan-800 to-slate-900 p-6 text-white shadow-xl shadow-cyan-950/10 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-white/[0.08] blur-3xl" />
        <div className="pointer-events-none absolute -bottom-36 left-1/3 h-64 w-64 rounded-full bg-cyan-300/10 blur-3xl" />
        <div className="relative flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-xs font-medium text-cyan-50">
              <HiSparkles className="h-4 w-4" />
              Platform overview
            </div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Your security platform, at a glance.</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-cyan-50/80">
              Monitor account growth, review blocked activity, and manage NexGuard operations from one place.
            </p>
          </div>
          <div className="flex min-w-56 items-center gap-4 rounded-2xl border border-white/15 bg-slate-950/20 p-4 backdrop-blur-sm">
            <span className={`rounded-xl p-3 ${isHealthy ? 'bg-emerald-300/15 text-emerald-200' : 'bg-amber-300/15 text-amber-100'}`}>
              {isHealthy ? <HiShieldCheck className="h-6 w-6" /> : <HiExclamation className="h-6 w-6" />}
            </span>
            <div>
              <p className="text-xs text-cyan-50/70">System status</p>
              <p className="mt-1 text-lg font-semibold capitalize">{overview.system_status || 'Unknown'}</p>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Platform metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map(({ key, label, description, Icon, tone }) => (
          <article
            key={key}
            className="rounded-2xl border border-[var(--border-color)] bg-[var(--card-bg)] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[var(--text-secondary)]">{label}</p>
                <p className="mt-3 text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                  {formatCount(overview[key])}
                </p>
              </div>
              <span className={`rounded-xl p-3 ${tone}`}><Icon className="h-5 w-5" /></span>
            </div>
            <p className="mt-4 border-t border-[var(--border-color)] pt-3 text-xs text-[var(--text-muted)]">{description}</p>
          </article>
        ))}
      </section>

      <section aria-labelledby="quick-actions-title">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 id="quick-actions-title" className="text-lg font-semibold text-[var(--text-primary)]">Quick actions</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">Jump to the areas you manage most.</p>
          </div>
          <Link to="/nexguard/settings" className="hidden items-center gap-1 text-sm font-medium text-cyan-700 hover:text-cyan-600 dark:text-cyan-300 sm:inline-flex">
            All settings <HiArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {quickActions.map(({ label, description, path, Icon, tone }) => (
            <Link
              key={path}
              to={path}
              className="group flex items-center gap-4 rounded-2xl border border-[var(--border-color)] bg-[var(--card-bg)] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-500/30 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
            >
              <span className={`shrink-0 rounded-xl p-3 ${tone}`}><Icon className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-[var(--text-primary)]">{label}</span>
                <span className="mt-1 block text-xs text-[var(--text-secondary)]">{description}</span>
              </span>
              <HiArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition group-hover:translate-x-1 group-hover:text-cyan-600 dark:group-hover:text-cyan-300" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
