import { useCallback, useEffect, useState } from 'react';
import { getThreats } from '../../services/nexguard/threats';
import Card from '../../components/nexguard/ui/Card';
import Table from '../../components/nexguard/ui/Table';
import Button from '../../components/nexguard/ui/Button';
import Spinner from '../../components/nexguard/ui/Spinner';
import { formatDate } from '../../utils/nexguard/formatDate';

export default function Threats() {
  const [threats, setThreats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchThreats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getThreats();
      if (!Array.isArray(response)) throw new Error('Unexpected threats response');
      setThreats(response);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchThreats(); }, [fetchThreats]);

  const columns = [
    { key: 'ip_address', label: 'IP Address' },
    { key: 'threat_type', label: 'Threat Type' },
    {
      key: 'payload',
      label: 'Payload',
      render: threat => <span className="block max-w-md truncate font-mono text-xs" title={threat.payload}>{threat.payload || '—'}</span>,
    },
    { key: 'created_at', label: 'Blocked At', render: threat => formatDate(threat.created_at) },
  ];

  if (loading && threats.length === 0) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-6">Blocked Threats</h1>
      {error && (
        <div className="mb-4 flex items-center justify-between rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-400">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={fetchThreats}>Retry</Button>
        </div>
      )}
      <Card><Table columns={columns} data={threats} loading={loading} emptyMessage="No blocked threats found." /></Card>
    </div>
  );
}
