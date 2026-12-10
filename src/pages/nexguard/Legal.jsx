import { useCallback, useEffect, useState } from 'react';
import { getLegalDocs, createLegalDoc, updateLegalDoc } from '../../services/nexguard/legal';
import Card from '../../components/nexguard/ui/Card';
import Badge from '../../components/nexguard/ui/Badge';
import Button from '../../components/nexguard/ui/Button';
import Input from '../../components/nexguard/ui/Input';
import Toggle from '../../components/nexguard/ui/Toggle';
import Modal from '../../components/nexguard/ui/Modal';
import Spinner from '../../components/nexguard/ui/Spinner';
import { HiPlus, HiPencil } from 'react-icons/hi';

const emptyForm = { slug: 'terms', title: '', content: '', version: '1.0', is_published: false };

export default function Legal() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState({ open: false, mode: 'create', data: null });
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getLegalDocs();
      if (!Array.isArray(response)) throw new Error('Unexpected legal documents response');
      setDocs(response);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  const openCreate = () => {
    setForm(emptyForm);
    setModal({ open: true, mode: 'create', data: null });
  };

  const openEdit = doc => {
    setForm({
      slug: doc.slug || 'terms',
      title: doc.title || '',
      content: doc.content || '',
      version: doc.version || '1.0',
      is_published: doc.is_published === true,
    });
    setModal({ open: true, mode: 'edit', data: doc });
  };

  const handleSave = async event => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (modal.mode === 'create') await createLegalDoc(form);
      else await updateLegalDoc(form);
      setModal({ open: false, mode: 'create', data: null });
      await fetchDocs();
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading && docs.length === 0) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Legal Documents</h1>
        <Button onClick={openCreate}><HiPlus className="mr-1 h-4 w-4" /> Add Document</Button>
      </div>
      {error && (
        <div className="mb-4 flex items-center justify-between rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-400">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={fetchDocs}>Retry</Button>
        </div>
      )}
      <div className="space-y-4">
        {docs.length === 0 && !loading ? (
          <Card><p className="py-8 text-center text-sm text-[var(--text-muted)]">No legal documents yet.</p></Card>
        ) : docs.map(doc => (
          <Card key={doc.id}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">{doc.title}</h2>
                <div className="mt-1 flex items-center gap-2">
                  <Badge variant="info">{doc.slug}</Badge>
                  <Badge variant={doc.is_published ? 'success' : 'default'}>{doc.is_published ? 'Published' : 'Draft'}</Badge>
                  <span className="text-xs text-[var(--text-muted)]">v{doc.version}</span>
                </div>
              </div>
              <Button size="sm" variant="secondary" onClick={() => openEdit(doc)} aria-label={`Edit ${doc.title}`}>
                <HiPencil className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false, mode: 'create', data: null })}
        title={modal.mode === 'create' ? 'Create Document' : 'Edit Document'}
        size="xl"
      >
        <form className="space-y-4" onSubmit={handleSave}>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Slug" value={form.slug} onChange={event => setForm({ ...form, slug: event.target.value })} required />
            <Input label="Version" value={form.version} onChange={event => setForm({ ...form, version: event.target.value })} required />
          </div>
          <Input label="Title" value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} required />
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">Content</label>
            <textarea
              value={form.content}
              onChange={event => setForm({ ...form, content: event.target.value })}
              rows={8}
              required
              className="w-full resize-y rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--text-primary)] focus:ring-2 focus:ring-cyan-500"
            />
          </div>
          <Toggle
            label="Published"
            checked={form.is_published}
            onChange={value => setForm({ ...form, is_published: value })}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModal({ open: false, mode: 'create', data: null })}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
