import { useCallback, useEffect, useState } from 'react';
import { getPlans, createPlan, updatePlan, togglePlan, deletePlan } from '../../services/nexguard/plans';
import Card from '../../components/nexguard/ui/Card';
import Badge from '../../components/nexguard/ui/Badge';
import Button from '../../components/nexguard/ui/Button';
import Input from '../../components/nexguard/ui/Input';
import Toggle from '../../components/nexguard/ui/Toggle';
import Modal from '../../components/nexguard/ui/Modal';
import Spinner from '../../components/nexguard/ui/Spinner';
import { HiPlus, HiPencil, HiTrash } from 'react-icons/hi';

const emptyForm = { name: '', price: 0, billing_cycle: 'monthly', stripe_price_id: '' };

export default function Plans() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [editingPlan, setEditingPlan] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getPlans();
      if (!Array.isArray(response)) throw new Error('Unexpected plans response');
      setPlans(response);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPlans(); }, [fetchPlans]);

  const openCreate = () => {
    setError('');
    setEditingPlan(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = plan => {
    setError('');
    setEditingPlan(plan);
    setForm({
      name: plan.name,
      price: Number(plan.price),
      billing_cycle: plan.billing_cycle,
      stripe_price_id: plan.stripe_price_id || '',
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingPlan(null);
  };

  const handleSave = async event => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        price: Number(form.price),
        stripe_price_id: form.stripe_price_id.trim() || null,
      };
      if (editingPlan) await updatePlan(editingPlan.id, payload);
      else await createPlan(payload);
      setModalOpen(false);
      setEditingPlan(null);
      setForm(emptyForm);
      await fetchPlans();
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleActiveChange = async (plan, isActive) => {
    const id = plan.id;
    setUpdatingId(id);
    setError('');
    try {
      await togglePlan(id, { is_active: isActive });
      setPlans(current => current.map(item => item.id === id ? { ...item, is_active: isActive } : item));
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async plan => {
    if (!window.confirm(`Delete "${plan.name}"? Plans used by subscriptions or payment history cannot be deleted.`)) return;
    setDeletingId(plan.id);
    setError('');
    try {
      await deletePlan(plan.id);
      setPlans(current => current.filter(item => item.id !== plan.id));
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || err.message);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading && plans.length === 0) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Plans</h1>
        <Button onClick={openCreate}>
          <HiPlus className="mr-1 h-4 w-4" /> Add Plan
        </Button>
      </div>
      {error && (
        <div className="mb-4 flex items-center justify-between rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-400">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={fetchPlans}>Retry</Button>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {plans.map(plan => (
          <Card key={plan.id}>
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-[var(--text-primary)]">{plan.name}</h2>
                <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
                  {Number(plan.price).toLocaleString()}
                  <span className="ml-1 text-sm font-normal text-[var(--text-secondary)]">/ {plan.billing_cycle}</span>
                </p>
              </div>
              <Badge variant={plan.is_active ? 'success' : 'default'}>{plan.is_active ? 'Active' : 'Inactive'}</Badge>
            </div>
            <p className="mb-4 text-xs text-[var(--text-muted)]">
              Stripe Price ID: {plan.stripe_price_id || 'Not set'}
            </p>
            <Toggle
              label="Plan active"
              checked={plan.is_active}
              onChange={value => handleActiveChange(plan, value)}
              disabled={updatingId === plan.id || deletingId === plan.id}
            />
            <div className="mt-4 flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => openEdit(plan)}
                disabled={updatingId === plan.id || deletingId === plan.id}
              >
                <HiPencil className="mr-1 h-4 w-4" /> Edit
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => handleDelete(plan)}
                loading={deletingId === plan.id}
                disabled={updatingId === plan.id}
              >
                <HiTrash className="mr-1 h-4 w-4" /> Delete
              </Button>
            </div>
          </Card>
        ))}
        {!loading && plans.length === 0 && (
          <Card><p className="py-6 text-center text-sm text-[var(--text-muted)]">No plans found.</p></Card>
        )}
      </div>

      <Modal open={modalOpen} onClose={closeModal} title={editingPlan ? 'Edit Plan' : 'Create Plan'}>
        <form className="space-y-4" onSubmit={handleSave}>
          <Input label="Name" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} required />
          <Input
            label="Price"
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={event => setForm({ ...form, price: event.target.value })}
            required
          />
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">Billing Cycle</label>
            <select
              value={form.billing_cycle}
              onChange={event => setForm({ ...form, billing_cycle: event.target.value })}
              className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value="permanent">Permanent</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <Input
            label="Stripe Price ID"
            value={form.stripe_price_id}
            onChange={event => setForm({ ...form, stripe_price_id: event.target.value })}
          />
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button type="submit" loading={saving}>{editingPlan ? 'Save changes' : 'Create'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
