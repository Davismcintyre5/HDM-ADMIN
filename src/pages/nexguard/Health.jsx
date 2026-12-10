import { useCallback, useEffect, useRef, useState } from 'react';
import { getHealth } from '../../services/nexguard/health';
import Card from '../../components/nexguard/ui/Card';
import Badge from '../../components/nexguard/ui/Badge';
import Button from '../../components/nexguard/ui/Button';
import Spinner from '../../components/nexguard/ui/Spinner';
import {
  HiRefresh,
  HiServer,
  HiDatabase,
  HiChip,
  HiLink,
  HiShieldCheck,
  HiCreditCard,
  HiGlobe,
} from 'react-icons/hi';

const REFRESH_INTERVAL = 30000;
const SERVICE_STATUS = {
  healthy: 'success',
  up: 'success',
  running: 'success',
  connected: 'success',
  active: 'success',
  configured: 'success',
  enabled: 'success',
  degraded: 'warning',
  disabled: 'warning',
  missing: 'warning',
  down: 'danger',
  unknown: 'default',
};

function getStatus(service) {
  if (typeof service === 'string') return service;
  return service?.status || 'unknown';
}

function StatusBadge({ status }) {
  const label = status || 'unknown';
  const variant = SERVICE_STATUS[String(label).toLowerCase()] || 'danger';
  const dot = variant === 'success'
    ? 'bg-green-500'
    : variant === 'warning'
      ? 'bg-yellow-500'
      : variant === 'danger'
        ? 'bg-red-500'
        : 'bg-gray-400';

  return (
    <span className="inline-flex items-center gap-2">
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      <Badge variant={variant}>{label}</Badge>
    </span>
  );
}

function Row({ label, value, mono = false }) {
  if (value == null || value === '') return null;
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="shrink-0 text-[var(--text-secondary)]">{label}</span>
      {Array.isArray(value) ? (
        <ul className="space-y-1 text-right text-[var(--text-primary)]">
          {value.map((item, index) => <li key={`${item}-${index}`} className={mono ? 'font-mono text-xs' : ''}>{item}</li>)}
        </ul>
      ) : (
        <span className={`text-right font-medium text-[var(--text-primary)] ${mono ? 'font-mono text-xs' : ''}`}>
          {typeof value === 'boolean' ? (value ? 'Enabled' : 'Disabled') : value}
        </span>
      )}
    </div>
  );
}

function ServiceCard({ title, status, icon: Icon, rows = [] }) {
  return (
    <Card>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon className="h-5 w-5 text-[var(--text-secondary)]" />
          <h2 className="font-semibold text-[var(--text-primary)]">{title}</h2>
        </div>
        {status && <StatusBadge status={status} />}
      </div>
      <div className="space-y-2">
        {rows.map(row => <Row key={row.label} label={row.label} value={row.value} mono={row.mono} />)}
      </div>
    </Card>
  );
}

function formatTimestamp(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
}

export default function Health() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const inFlight = useRef(false);

  const fetchHealth = useCallback(async (silent = false) => {
    if (inFlight.current) return;
    inFlight.current = true;
    if (!silent) setLoading(true);

    try {
      const response = await getHealth();
      const payload = response?.data || response;
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)
        || (!payload.server && !payload.database && !payload.services)) {
        throw new Error('Unexpected health response');
      }
      setHealth(payload);
      setLastUpdated(new Date());
      setError('');
    } catch (requestError) {
      setError(
        requestError?.response?.data?.error
          || requestError?.response?.data?.message
          || requestError?.message
          || 'Unable to load health data',
      );
    } finally {
      inFlight.current = false;
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchHealth();
    const interval = setInterval(() => { void fetchHealth(true); }, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchHealth]);

  if (loading && !health) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  if (error && !health) {
    return (
      <div className="py-20 text-center">
        <p className="mb-4 text-red-500">Failed to fetch health status: {error}</p>
        <Button onClick={() => void fetchHealth()}><HiRefresh className="mr-1 h-4 w-4" /> Retry</Button>
      </div>
    );
  }

  const server = health?.server || {};
  const cpu = server.cpu || {};
  const memory = server.memory || {};
  const database = health?.database || {};
  const services = health?.services || {};
  const stats = health?.stats || {};
  const version = health?.version || {};
  const versionLabel = typeof version === 'string'
    ? version
    : [version.name, version.version].filter(Boolean).join(' ');

  const serviceStatuses = [
    server.status,
    database.status,
    services.redis?.status,
    services.hdm_bridge?.status,
    services.cors?.status,
    services.mpesa?.status,
    services.stripe?.status,
  ].filter(Boolean);
  const servicesUp = serviceStatuses.filter(status =>
    SERVICE_STATUS[String(status).toLowerCase()] === 'success'
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">System Health</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-[var(--text-secondary)]">
            <StatusBadge status={health?.status} />
            <span>{servicesUp}/{serviceStatuses.length} services ready</span>
            {versionLabel && <span>{versionLabel}</span>}
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Updated {lastUpdated?.toLocaleTimeString() || '—'} · auto-refresh every 30s
          </p>
        </div>
        <Button variant="secondary" onClick={() => void fetchHealth()} loading={loading}>
          <HiRefresh className="mr-1 h-4 w-4" /> Refresh
        </Button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-400">
          Health refresh failed: {error}
        </div>
      )}

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HiServer className="h-5 w-5 text-[var(--text-secondary)]" />
            <h2 className="font-semibold text-[var(--text-primary)]">API Server</h2>
          </div>
          <StatusBadge status={getStatus(server.status)} />
        </div>
        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          <Row label="URL" value={server.url} mono />
          <Row label="Environment" value={server.env} />
          <Row label="Platform" value={server.platformFull} />
          <Row label="Runtime" value={server.node} />
          <Row label="Version" value={versionLabel} />
          <Row label="Uptime" value={server.uptimeHuman} />
          <Row label="Started at" value={formatTimestamp(server.startedAt)} />
          <Row label="Process ID" value={server.pid} />
          <Row label="Server timestamp" value={formatTimestamp(health?.timestamp)} />
        </dl>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ServiceCard
          title="PostgreSQL"
          status={getStatus(database)}
          icon={HiDatabase}
          rows={[
            { label: 'Database', value: database.database },
            { label: 'Host', value: database.host, mono: true },
            { label: 'Tables', value: database.collections },
            { label: 'Documents', value: database.documents },
            { label: 'Ping', value: database.pingMs == null ? null : `${database.pingMs} ms` },
          ]}
        />
        <ServiceCard
          title="Redis"
          status={getStatus(services.redis)}
          icon={HiDatabase}
          rows={[
            { label: 'Host', value: services.redis?.host, mono: true },
            { label: 'Ping', value: services.redis?.pingMs == null ? null : `${services.redis.pingMs} ms` },
          ]}
        />
        <ServiceCard
          title="HDM Bridge"
          status={getStatus(services.hdm_bridge)}
          icon={HiLink}
          rows={[
            { label: 'From email', value: services.hdm_bridge?.fromEmail },
            { label: 'SMS sender', value: services.hdm_bridge?.smsSender },
            { label: 'Email', value: services.hdm_bridge?.emailEnabled },
            { label: 'SMS', value: services.hdm_bridge?.smsEnabled },
          ]}
        />
        <ServiceCard
          title="CORS"
          status={getStatus(services.cors)}
          icon={HiGlobe}
          rows={[{ label: 'Allowed origins', value: services.cors?.origins, mono: true }]}
        />
        <ServiceCard
          title="M-Pesa Gateway"
          status={getStatus(services.mpesa)}
          icon={HiCreditCard}
          rows={[{ label: 'Till number', value: services.mpesa?.tillNumber }]}
        />
        <ServiceCard
          title="Stripe Gateway"
          status={getStatus(services.stripe)}
          icon={HiCreditCard}
          rows={[{ label: 'Configuration', value: services.stripe?.status }]}
        />
        <ServiceCard
          title="Database Stats"
          icon={HiDatabase}
          rows={[
            { label: 'Users', value: stats.users },
            { label: 'Active trials', value: stats.activeTrials },
          ]}
        />
        <ServiceCard
          title="Security Stats"
          icon={HiShieldCheck}
          rows={[
            { label: 'Threats blocked', value: stats.threatsBlocked },
            { label: 'Active API keys', value: stats.apiKeys },
          ]}
        />
        <ServiceCard
          title="System Resources"
          status={getStatus(server.status)}
          icon={HiChip}
          rows={[
            { label: 'CPU cores', value: cpu.cores },
            { label: 'CPU model', value: cpu.model },
            { label: 'Process RSS', value: memory.rssMb == null ? null : `${memory.rssMb} MB` },
            { label: 'System memory used', value: memory.systemUsedMb == null ? null : `${memory.systemUsedMb} MB` },
            { label: 'System memory total', value: memory.systemTotalMb == null ? null : `${memory.systemTotalMb} MB` },
          ]}
        />
      </div>

      <p className="text-center text-xs text-[var(--text-muted)]">
        Server timestamp: {formatTimestamp(health?.timestamp)}
      </p>
    </div>
  );
}
