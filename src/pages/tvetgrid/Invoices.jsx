import { useEffect, useState } from 'react';
import Card from '../../components/tvetgrid/ui/Card';
import Table from '../../components/tvetgrid/ui/Table';
import Badge from '../../components/tvetgrid/ui/Badge';
import Select from '../../components/tvetgrid/ui/Select';
import Pagination from '../../components/tvetgrid/ui/Pagination';
import { useToast } from '../../context/tvetgrid/ToastContext';
import { getInvoices } from '../../services/tvetgrid/billing';
import { formatDate } from '../../utils/tvetgrid/formatDate';

export default function Invoices() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    getInvoices({ page, limit: 25, status: status || undefined })
      .then((res) => {
        if (!active) return;
        const data = res?.data || res;
        setItems(data?.invoices || data?.items || []);
        setMeta(data?.meta || { page: 1, pages: 1, total: 0 });
      })
      .catch((err) => toast.error(err.message || 'Failed to load invoices'))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, status, toast]);

  const columns = [
    { key: 'invoiceNumber', label: 'Invoice', render: (row) => <span className="font-mono text-xs">{row.invoiceNumber || row._id?.slice(-8) || '—'}</span> },
    { key: 'customer', label: 'Customer', render: (row) => <span className="text-sm">{row.customer?.name || row.user?.name || row.userId || '—'}</span> },
    { key: 'total', label: 'Total', align: 'right', render: (row) => <span className="font-medium">KES {(row.total || 0).toLocaleString()}</span> },
    { key: 'status', label: 'Status', render: (row) => <Badge variant={row.status === 'paid' ? 'success' : row.status === 'overdue' ? 'danger' : 'warning'} dot>{row.status || '—'}</Badge> },
    { key: 'dueDate', label: 'Due', render: (row) => <span className="text-xs text-[var(--text-muted)]">{row.dueDate ? formatDate(row.dueDate) : '—'}</span> },
  ];

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-[var(--text-primary)]">Invoices</h1><p className="text-sm text-[var(--text-muted)] mt-1">{meta.total} invoices</p></div>
      <Card padding={false}>
        <div className="p-4 border-b border-[var(--border-color)] w-full sm:w-48"><Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} options={[{ value: '', label: 'All statuses' }, { value: 'draft', label: 'Draft' }, { value: 'sent', label: 'Sent' }, { value: 'paid', label: 'Paid' }, { value: 'overdue', label: 'Overdue' }, { value: 'cancelled', label: 'Cancelled' }]} /></div>
        <div className="p-4"><Table columns={columns} data={items} loading={loading} rowKey={(row) => row._id || row.id} /><Pagination page={meta.page} totalPages={meta.pages} onPageChange={setPage} /></div>
      </Card>
    </div>
  );
}
