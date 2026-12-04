import { useEffect, useState } from 'react';
import Card from '../../components/tvetgrid/ui/Card';
import Table from '../../components/tvetgrid/ui/Table';
import Badge from '../../components/tvetgrid/ui/Badge';
import Pagination from '../../components/tvetgrid/ui/Pagination';
import { getAuditLogs } from '../../services/tvetgrid/audit';
import { formatDateTime } from '../../utils/tvetgrid/formatDate';

export default function AuditLogs() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  useEffect(() => {
    let active = true;
    setLoading(true);
    getAuditLogs({ page, limit: 50 })
      .then((res) => { if (!active) return; const data = res?.data || res; setItems(data?.logs || data?.items || []); setMeta(data?.meta || { page: 1, pages: 1, total: 0 }); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page]);
  const columns = [
    { key: 'action', label: 'Action', render: (row) => <div><Badge variant="info">{row.action || '—'}</Badge><p className="text-[10px] font-mono text-[var(--text-muted)] mt-1">{row.resource || row.resourceType || ''}</p></div> },
    { key: 'admin', label: 'Admin', render: (row) => <span className="text-sm">{row.adminName || row.admin?.name || row.adminId || '—'}</span> },
    { key: 'ip', label: 'IP', render: (row) => <span className="text-xs font-mono text-[var(--text-muted)]">{row.ip || '—'}</span> },
    { key: 'createdAt', label: 'When', render: (row) => <span className="text-xs text-[var(--text-muted)]">{row.createdAt ? formatDateTime(row.createdAt) : '—'}</span> },
  ];
  return (
    <div className="space-y-6"><div><h1 className="text-2xl font-bold text-[var(--text-primary)]">Audit logs</h1><p className="text-sm text-[var(--text-muted)] mt-1">{meta.total} recorded actions</p></div><Card padding={false}><div className="p-4"><Table columns={columns} data={items} loading={loading} rowKey={(row) => row._id || row.id} /><Pagination page={meta.page} totalPages={meta.pages} onPageChange={setPage} /></div></Card></div>
  );
}
