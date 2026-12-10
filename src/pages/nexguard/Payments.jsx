import { useCallback, useEffect, useMemo, useState } from 'react';
import { getPayments, deletePayment } from '../../services/nexguard/payments';
import Card from '../../components/nexguard/ui/Card';
import Table from '../../components/nexguard/ui/Table';
import SearchBar from '../../components/nexguard/ui/SearchBar';
import Badge from '../../components/nexguard/ui/Badge';
import Button from '../../components/nexguard/ui/Button';
import Spinner from '../../components/nexguard/ui/Spinner';
import { formatDate } from '../../utils/nexguard/formatDate';

function getStatusVariant(status) {
  if (['paid', 'completed', 'succeeded'].includes(String(status).toLowerCase())) return 'success';
  if (String(status).toLowerCase() === 'pending') return 'warning';
  if (['failed', 'cancelled', 'canceled'].includes(String(status).toLowerCase())) return 'danger';
  return 'default';
}

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getPayments();
      if (!Array.isArray(response)) throw new Error('Unexpected payments response');
      setPayments(response);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPayments(); }, [fetchPayments]);

  const handleDelete = async payment => {
    const description = payment.transaction_id || payment.id;
    if (!window.confirm(`Permanently delete payment record ${description}? This does not reverse the provider transaction.`)) return;
    setDeletingId(payment.id);
    setError('');
    try {
      await deletePayment(payment.id);
      setPayments(current => current.filter(item => item.id !== payment.id));
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? payments.filter(payment => [
        payment.email,
        payment.user_email,
        payment.provider,
        payment.transaction_id,
        payment.status,
      ].some(value => String(value || '').toLowerCase().includes(query)))
      : payments;
  }, [payments, search]);

  const columns = [
    { key: 'email', label: 'User', render: payment => payment.email || payment.user_email || '—' },
    {
      key: 'amount',
      label: 'Amount',
      render: payment => `${payment.currency || ''} ${Number(payment.amount || 0).toLocaleString()}`.trim(),
    },
    {
      key: 'provider',
      label: 'Provider',
      render: payment => <Badge variant="info">{payment.provider || '—'}</Badge>,
    },
    {
      key: 'transaction_id',
      label: 'Transaction ID',
      render: payment => <span className="font-mono text-xs">{payment.transaction_id || '—'}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: payment => <Badge variant={getStatusVariant(payment.status)}>{payment.status || 'Unknown'}</Badge>,
    },
    { key: 'created_at', label: 'Created', render: payment => formatDate(payment.created_at || payment.createdAt) },
    {
      key: 'actions',
      label: 'Actions',
      render: payment => (
        <Button
          size="sm"
          variant="danger"
          loading={deletingId === payment.id}
          onClick={() => handleDelete(payment)}
        >
          Delete
        </Button>
      ),
    },
  ];

  if (loading && payments.length === 0) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  return (
    <div>
      <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Payments</h1>
        <SearchBar value={search} onChange={setSearch} placeholder="Search payments..." />
      </div>
      {error && (
        <div className="mb-4 flex items-center justify-between rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-400">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={fetchPayments}>Retry</Button>
        </div>
      )}
      <Card>
        <Table
          columns={columns}
          data={filteredPayments}
          loading={loading}
          emptyMessage="No payments found."
        />
      </Card>
    </div>
  );
}
