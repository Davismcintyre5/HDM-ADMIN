import { useEffect, useState } from 'react';
import { HiPlus, HiPencil, HiTrash } from 'react-icons/hi';
import Card from '../../components/tvetgrid/ui/Card';
import Badge from '../../components/tvetgrid/ui/Badge';
import Button from '../../components/tvetgrid/ui/Button';
import Input from '../../components/tvetgrid/ui/Input';
import Toggle from '../../components/tvetgrid/ui/Toggle';
import Modal from '../../components/tvetgrid/ui/Modal';
import Spinner from '../../components/tvetgrid/ui/Spinner';
import { useToast } from '../../context/tvetgrid/ToastContext';
import { getPlans, createPlan, updatePlan, deletePlan } from '../../services/tvetgrid/plans';

const EMPTY = { name: '', slug: '', description: '', priceKes: 0, durationDays: 30, isFree: false, isActive: true, sortOrder: 0, features: '', aiQueriesPerDay: 0, meetingMinutesPerDay: 0, maxMeetingHostsPerDay: 0 };

export default function Plans() {
  const toast = useToast();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, plan: null });
  const [draft, setDraft] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getPlans();
      const data = res?.data || res;
      setPlans(Array.isArray(data) ? data : data?.plans || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load plans');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setDraft(EMPTY); setModal({ open: true, plan: null }); };
  const openEdit = (plan) => {
    const intervalDays = plan.interval === 'year' ? 365 : plan.interval === 'once' || plan.interval === 'one_time' ? 1 : 30;
    const unlimited = !!plan.features?.unlimited;
    setDraft({
      name: plan.name || '', slug: plan.slug || '', description: plan.description || '',
      priceKes: plan.price ?? plan.priceKes ?? 0, durationDays: intervalDays,
      isFree: unlimited || plan.name === 'Free', isActive: plan.active !== false && plan.isActive !== false, sortOrder: plan.order ?? plan.sortOrder ?? 0,
      features: typeof plan.features?.summary === 'string' ? plan.features.summary : '',
      aiQueriesPerDay: plan.features?.aiLimit ?? plan.limits?.aiQueriesPerDay ?? 0,
      meetingMinutesPerDay: plan.features?.minutesLimit ?? plan.limits?.meetingMinutesPerDay ?? 0,
      maxMeetingHostsPerDay: plan.features?.hostsLimit ?? plan.limits?.maxMeetingHostsPerDay ?? 0,
    });
    setModal({ open: true, plan });
  };
  const patch = (key, value) => setDraft((v) => ({ ...v, [key]: value }));

  const save = async () => {
    if (!draft.name.trim()) return toast.error('Plan name is required');
    setSaving(true);
    try {
      const payload = {
        name: draft.name.trim(),
        price: Number(draft.priceKes),
        currency: 'KES',
        interval: draft.durationDays >= 365 ? 'year' : 'month',
        description: draft.description.trim(),
        order: Number(draft.sortOrder),
        active: draft.isActive,
        features: {
          aiLimit: Number(draft.aiQueriesPerDay) || -1,
          minutesLimit: Number(draft.meetingMinutesPerDay) || -1,
          hostsLimit: Number(draft.maxMeetingHostsPerDay) || -1,
          summary: !draft.isFree,
          unlimited: !!draft.isFree,
        },
      };
      if (modal.plan) await updatePlan(modal.plan._id || modal.plan.id, payload);
      else await createPlan(payload);
      toast.success(modal.plan ? 'Plan updated' : 'Plan created');
      setModal({ open: false, plan: null });
      load();
    } catch (err) { toast.error(err.message || 'Failed to save plan'); }
    finally { setSaving(false); }
  };
  const remove = async (plan) => {
    if (!window.confirm(`Delete ${plan.name}?`)) return;
    try { await deletePlan(plan._id || plan.id); toast.success('Plan deleted'); load(); }
    catch (err) { toast.error(err.message || 'Failed to delete plan'); }
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div><h1 className="text-2xl font-bold text-[var(--text-primary)]">Subscription plans</h1><p className="text-sm text-[var(--text-muted)] mt-1">{plans.length} plans</p></div>
        <Button icon={<HiPlus className="w-4 h-4" />} onClick={openCreate}>New plan</Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {plans.map((plan) => (
          <Card key={plan._id || plan.id} title={plan.name} description={plan.description}>
            <div className="space-y-4">
              <p className="text-2xl font-bold text-[var(--text-primary)]">{plan.features?.unlimited || plan.name === 'Free' ? 'Free' : `KES ${(plan.price ?? plan.priceKes ?? 0).toLocaleString()}`}<span className="text-xs font-normal text-[var(--text-muted)]"> / {plan.interval || 'month'}</span></p>
              <div className="flex gap-2"><Badge variant={(plan.active ?? plan.isActive) !== false ? 'success' : 'default'} dot>{(plan.active ?? plan.isActive) !== false ? 'Active' : 'Inactive'}</Badge>{(plan.features?.unlimited || plan.name === 'Free') && <Badge variant="info">Free</Badge>}</div>
              <ul className="text-sm text-[var(--text-secondary)] space-y-1">
                <li>AI limit: {plan.features?.aiLimit ?? '—'}</li>
                <li>Meeting minutes: {plan.features?.minutesLimit ?? '—'}</li>
                <li>Meeting hosts: {plan.features?.hostsLimit ?? '—'}</li>
              </ul>
              <div className="flex gap-2 pt-2"><Button fullWidth size="sm" variant="outline" icon={<HiPencil className="w-3.5 h-3.5" />} onClick={() => openEdit(plan)}>Edit</Button><Button size="sm" variant="danger" icon={<HiTrash className="w-3.5 h-3.5" />} onClick={() => remove(plan)} /></div>
            </div>
          </Card>
        ))}
      </div>
      <Modal open={modal.open} onClose={() => setModal({ open: false, plan: null })} title={modal.plan ? 'Edit plan' : 'New plan'} size="lg" footer={<><Button variant="secondary" onClick={() => setModal({ open: false, plan: null })}>Cancel</Button><Button onClick={save} loading={saving}>Save</Button></>}>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4"><Input label="Name *" value={draft.name} onChange={(e) => patch('name', e.target.value)} /><Input label="Slug" value={draft.slug} onChange={(e) => patch('slug', e.target.value)} /></div>
          <Input label="Description" value={draft.description} onChange={(e) => patch('description', e.target.value)} />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4"><Input label="Price (KES)" type="number" value={draft.priceKes} onChange={(e) => patch('priceKes', e.target.value)} /><Input label="Duration (days)" type="number" value={draft.durationDays} onChange={(e) => patch('durationDays', e.target.value)} /><Input label="Sort order" type="number" value={draft.sortOrder} onChange={(e) => patch('sortOrder', e.target.value)} /></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4"><Input label="AI queries/day" type="number" value={draft.aiQueriesPerDay} onChange={(e) => patch('aiQueriesPerDay', e.target.value)} /><Input label="Meeting minutes/day" type="number" value={draft.meetingMinutesPerDay} onChange={(e) => patch('meetingMinutesPerDay', e.target.value)} /><Input label="Meeting hosts/day" type="number" value={draft.maxMeetingHostsPerDay} onChange={(e) => patch('maxMeetingHostsPerDay', e.target.value)} /></div>
          <div><label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Features (one per line)</label><textarea rows={5} value={draft.features} onChange={(e) => patch('features', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] text-sm" /></div>
          <Toggle label="Free plan" checked={draft.isFree} onChange={(v) => patch('isFree', v)} /><Toggle label="Active" checked={draft.isActive} onChange={(v) => patch('isActive', v)} />
        </div>
      </Modal>
    </div>
  );
}
