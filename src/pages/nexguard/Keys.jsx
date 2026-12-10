import { useCallback, useEffect, useState } from 'react';
import { getKeys, revokeKey } from '../../services/nexguard/keys';
import Card from '../../components/nexguard/ui/Card';
import Table from '../../components/nexguard/ui/Table';
import Badge from '../../components/nexguard/ui/Badge';
import Button from '../../components/nexguard/ui/Button';
import ConfirmDialog from '../../components/nexguard/ui/ConfirmDialog';
import Spinner from '../../components/nexguard/ui/Spinner';
import { formatDate } from '../../utils/nexguard/formatDate';

export default function Keys() {
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [revoking, setRevoking] = useState(false);

  const fetchKeys = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getKeys();
      if (!Array.isArray(response)) throw new Error('Unexpected API keys response');
      setKeys(response);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchKeys(); }, [fetchKeys]);

  const handleRevoke = async () => {
    if (!selected) return;
    setRevoking(true);
    setError('');
    try {
      await revokeKey(selected.id);
      setSelected(null);
      await fetchKeys();
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setRevoking(false);
    }
  };

  const columns = [
    { key: 'prefix', label: 'Key Prefix' },
    { key: 'label', label: 'Label' },
    { key: 'email', label: 'Owner' },
    { key: 'created_at', label: 'Created', render: key => formatDate(key.created_at) },
    {
      key: 'revoked_at',
      label: 'Status',
      render: key => <Badge variant={key.revoked_at ? 'danger' : 'success'}>{key.revoked_at ? 'Revoked' : 'Active'}</Badge>,
    },
    {
      key: 'actions',
      label: '',
      render: key => key.revoked_at ? null : (
        <Button size="sm" variant="danger" onClick={() => setSelected(key)}>Revoke</Button>
      ),
    },
  ];

  if (loading && keys.length === 0) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-6">API Keys</h1>
      {error && (
        <div className="mb-4 flex items-center justify-between rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-400">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={fetchKeys}>Retry</Button>
        </div>
      )}
      <Card><Table columns={columns} data={keys} loading={loading} emptyMessage="No API keys found." /></Card>
      <ConfirmDialog
        open={!!selected}
        onClose={() => setSelected(null)}
        onConfirm={handleRevoke}
        title="Revoke API key"
        message={`Revoke ${selected?.prefix || 'this API key'}? This action takes effect immediately.`}
        confirmLabel="Revoke"
        variant="danger"
        loading={revoking}
      />
    </div>
  );
}
