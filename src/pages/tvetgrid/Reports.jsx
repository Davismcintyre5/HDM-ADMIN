import { useEffect, useState } from 'react';
import Card from '../../components/tvetgrid/ui/Card';
import Table from '../../components/tvetgrid/ui/Table';
import Badge from '../../components/tvetgrid/ui/Badge';
import Button from '../../components/tvetgrid/ui/Button';
import Select from '../../components/tvetgrid/ui/Select';
import Modal from '../../components/tvetgrid/ui/Modal';
import Input from '../../components/tvetgrid/ui/Input';
import Pagination from '../../components/tvetgrid/ui/Pagination';
import { useToast } from '../../context/tvetgrid/ToastContext';
import { getReports, updateReport } from '../../services/tvetgrid/reports';
import { formatDateTime } from '../../utils/tvetgrid/formatDate';

export default function Reports() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [target, setTarget] = useState(null);
  const [resolution, setResolution] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    getReports({ page, limit: 25, status: status || undefined })
      .then((res) => { const data = res?.data || res; setItems(data?.reports || data?.items || []); setMeta(data?.meta || { page: 1, pages: 1, total: 0 }); })
      .catch((err) => toast.error(err.message || 'Failed to load reports'))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [page, status]);

  const resolve = async () => {
    setSaving(true);
    try { await updateReport(target._id || target.id, { status: 'resolved', resolutionNote: resolution }); toast.success('Report resolved'); setTarget(null); load(); }
    catch (err) { toast.error(err.message || 'Failed to resolve report'); }
    finally { setSaving(false); }
  };
  const columns = [
    { key: 'reason', label: 'Reason', render: (row) => <span className="text-sm">{row.reason || row.category || '—'}</span> },
    { key: 'status', label: 'Status', render: (row) => <Badge variant={row.status === 'resolved' ? 'success' : 'warning'} dot>{row.status || 'pending'}</Badge> },
    { key: 'createdAt', label: 'Reported', render: (row) => <span className="text-xs text-[var(--text-muted)]">{row.createdAt ? formatDateTime(row.createdAt) : '—'}</span> },
    { key: 'actions', label: '', align: 'right', render: (row) => row.status !== 'resolved' ? <Button size="sm" variant="ghost" onClick={() => { setTarget(row); setResolution(''); }}>Resolve</Button> : null },
  ];
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-[var(--text-primary)]">Moderation reports</h1><p className="text-sm text-[var(--text-muted)] mt-1">{meta.total} reports</p></div>
      <Card padding={false}><div className="p-4 border-b border-[var(--border-color)] w-full sm:w-48"><Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} options={[{ value: '', label: 'All statuses' }, { value: 'open', label: 'Open' }, { value: 'reviewing', label: 'Reviewing' }, { value: 'resolved', label: 'Resolved' }, { value: 'dismissed', label: 'Dismissed' }]} /></div><div className="p-4"><Table columns={columns} data={items} loading={loading} rowKey={(row) => row._id || row.id} /><Pagination page={meta.page} totalPages={meta.pages} onPageChange={setPage} /></div></Card>
      <Modal open={!!target} onClose={() => setTarget(null)} title="Resolve report" footer={<><Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button><Button onClick={resolve} loading={saving}>Resolve</Button></>}><Input label="Resolution note" value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="Reviewed and content moderated." /></Modal>
    </div>
  );
}
