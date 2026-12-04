import { useEffect, useState } from 'react';
import { HiCog } from 'react-icons/hi';
import Card from '../../components/tvetgrid/ui/Card';
import Badge from '../../components/tvetgrid/ui/Badge';
import Button from '../../components/tvetgrid/ui/Button';
import Input from '../../components/tvetgrid/ui/Input';
import Toggle from '../../components/tvetgrid/ui/Toggle';
import Modal from '../../components/tvetgrid/ui/Modal';
import Spinner from '../../components/tvetgrid/ui/Spinner';
import { useToast } from '../../context/tvetgrid/ToastContext';
import { getPaymentMethods, updatePaymentMethod } from '../../services/tvetgrid/paymentMethods';

export default function PaymentMethods() {
  const toast = useToast();
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState(null);
  const [enabled, setEnabled] = useState(false);
  const [sortOrder, setSortOrder] = useState(0);
  const [config, setConfig] = useState({});
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getPaymentMethods();
      const payload = res?.data ?? res;
      setMethods(Array.isArray(payload) ? payload : payload?.methods || []);
    }
    catch (err) { toast.error(err.message || 'Failed to load payment methods'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openEdit = (method) => { setTarget(method); setEnabled(method.enabled); setSortOrder(method.order ?? method.sortOrder ?? 0); setConfig({ ...(method.config || {}) }); };
  const patchConfig = (key, value) => setConfig((v) => ({ ...v, [key]: value }));
  const save = async () => {
    setSaving(true);
    try { await updatePaymentMethod(target.code, { enabled, order: Number(sortOrder), config }); toast.success('Payment method updated'); setTarget(null); load(); }
    catch (err) { toast.error(err.message || 'Failed to update payment method'); }
    finally { setSaving(false); }
  };
  const renderConfig = () => {
    if (!target) return null;
    if (target.code === 'mpesa_paybill') return <><Input label="Paybill number" value={config.paybillNumber || ''} onChange={(e) => patchConfig('paybillNumber', e.target.value)} /><Input label="Account number" value={config.accountNumber || ''} onChange={(e) => patchConfig('accountNumber', e.target.value)} /><Input label="Name" value={config.name || ''} onChange={(e) => patchConfig('name', e.target.value)} /></>;
    if (target.code === 'mpesa_till') return <><Input label="Till number" value={config.tillNumber || ''} onChange={(e) => patchConfig('tillNumber', e.target.value)} /><Input label="Name" value={config.name || ''} onChange={(e) => patchConfig('name', e.target.value)} /></>;
    if (target.code === 'mpesa_send') return <><Input label="Phone" value={config.phone || ''} onChange={(e) => patchConfig('phone', e.target.value)} /><Input label="Name" value={config.name || ''} onChange={(e) => patchConfig('name', e.target.value)} /></>;
    if (target.code === 'bank') return <><Input label="Bank name" value={config.bankName || ''} onChange={(e) => patchConfig('bankName', e.target.value)} /><Input label="Account name" value={config.accountName || ''} onChange={(e) => patchConfig('accountName', e.target.value)} /><Input label="Account number" value={config.accountNumber || ''} onChange={(e) => patchConfig('accountNumber', e.target.value)} /><Input label="Branch" value={config.branch || ''} onChange={(e) => patchConfig('branch', e.target.value)} /><Input label="SWIFT" value={config.swift || ''} onChange={(e) => patchConfig('swift', e.target.value)} /></>;
    return <p className="text-sm text-[var(--text-muted)]">Server-managed configuration.</p>;
  };
  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-[var(--text-primary)]">Payment methods</h1><p className="text-sm text-[var(--text-muted)] mt-1">{methods.length} methods configured</p></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{methods.map((method) => <Card key={method.code}><div className="flex items-start justify-between gap-3"><div><div className="flex items-center gap-2"><p className="font-medium text-[var(--text-primary)]">{method.label || method.code}</p><Badge variant={method.enabled ? 'success' : 'default'} dot>{method.enabled ? 'Enabled' : 'Disabled'}</Badge></div><p className="text-xs text-[var(--text-muted)] mt-1">Code: {method.code}</p><p className="text-xs text-[var(--text-muted)] mt-1">Sort order: {method.order ?? method.sortOrder ?? 0}</p></div><button type="button" onClick={() => openEdit(method)} className="p-2 rounded-lg hover:bg-[var(--sidebar-hover)]" title="Configure"><HiCog className="w-4 h-4" /></button></div></Card>)}</div>
      <Modal open={!!target} onClose={() => setTarget(null)} title={`Configure ${target?.code || ''}`} footer={<><Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button><Button onClick={save} loading={saving}>Save</Button></>}>
        <div className="space-y-4"><Toggle label="Enabled" checked={enabled} onChange={setEnabled} /><Input label="Sort order" type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} /><div className="border-t border-[var(--border-color)] pt-4 space-y-3">{renderConfig()}</div></div>
      </Modal>
    </div>
  );
}
