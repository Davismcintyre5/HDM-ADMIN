import { useEffect, useState } from 'react';
import Card from '../../components/tvetgrid/ui/Card';
import Table from '../../components/tvetgrid/ui/Table';
import Badge from '../../components/tvetgrid/ui/Badge';
import Select from '../../components/tvetgrid/ui/Select';
import Pagination from '../../components/tvetgrid/ui/Pagination';
import { useToast } from '../../context/tvetgrid/ToastContext';
import { getPayments } from '../../services/tvetgrid/billing';
import { formatDateTime } from '../../utils/tvetgrid/formatDate';

export default function Payments() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    getPayments({ page, limit: 25, status: status || undefined })
      .then((res) => {
        if (!active) return;
        const data = res?.data || res;
        setItems(data?.items || data?.payments || []);
        setMeta(data?.meta || { page: 1, pages: 1, total: data?.payments?.length || 0 });
      })
      .catch((err) => toast.error(err.message || 'Failed to load payments'))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, status, toast]);

  const columns = [
    { key: 'reference', label: 'Reference', render: (row) => <span className="font-mono text-xs">{row.mpesaReceiptNumber || row.reference || row._id?.slice(-8) || '—'}</span> },
    { key: 'amount', label: 'Amount', align: 'right', render: (row) => <span className="font-medium">KES {(row.amount || 0).toLocaleString()}</span> },
    { key: 'method', label: 'Method', render: (row) => <Badge variant="info">{row.method || row.provider || '—'}</Badge> },
    { key: 'status', label: 'Status', render: (row) => <Badge variant={row.status === 'success' ? 'success' : row.status === 'failed' || row.status === 'cancelled' ? 'danger' : 'warning'} dot>{row.status || '—'}</Badge> },
    { key: 'createdAt', label: 'When', render: (row) => <span className="text-xs text-[var(--text-muted)]">{row.createdAt ? formatDateTime(row.createdAt) : '—'}</span> },
  ];
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-[var(--text-primary)]">Payments</h1><p className="text-sm text-[var(--text-muted)] mt-1">{meta.total} payments</p></div>
      <Card padding={false}>
        <div className="p-4 border-b border-[var(--border-color)] w-full sm:w-48"><Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} options={[{ value: '', label: 'All statuses' }, { value: 'pending', label: 'Pending' }, { value: 'success', label: 'Success' }, { value: 'failed', label: 'Failed' }]} /></div>
        <div className="p-4"><Table columns={columns} data={items} loading={loading} rowKey={(row) => row._id || row.id} /><Pagination page={meta.page} totalPages={meta.pages} onPageChange={setPage} /></div>
      </Card>
    </div>
  );
}
