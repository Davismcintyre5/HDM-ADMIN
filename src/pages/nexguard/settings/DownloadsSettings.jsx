import { useCallback, useEffect, useState } from 'react';
import { HiPlus, HiPencil, HiTrash } from 'react-icons/hi';
import { createDownload, deleteDownload, getDownloads, toggleDownload, updateDownload } from '../../../services/nexguard/downloads';
import Badge from '../../../components/nexguard/ui/Badge';
import Button from '../../../components/nexguard/ui/Button';
import Card from '../../../components/nexguard/ui/Card';
import ConfirmDialog from '../../../components/nexguard/ui/ConfirmDialog';
import Input from '../../../components/nexguard/ui/Input';
import Modal from '../../../components/nexguard/ui/Modal';
import Spinner from '../../../components/nexguard/ui/Spinner';
import Table from '../../../components/nexguard/ui/Table';

const EMPTY_FORM = {
  name: '',
  type: 'windows',
  version: '',
  arch: '',
  link: '',
  size: '',
  minOS: '',
  releaseNotes: '',
  enabled: true,
};

const errorMessage = error =>
  error.response?.data?.error || error.response?.data?.message || error.message || 'Request failed';

export default function DownloadsSettings() {
  const [downloads, setDownloads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workingId, setWorkingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modal, setModal] = useState({ open: false, item: null });
  const [form, setForm] = useState(EMPTY_FORM);
  const [confirm, setConfirm] = useState({ open: false, item: null });

  const fetchDownloads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getDownloads();
      if (!Array.isArray(data)) throw new Error('Unexpected downloads response');
      setDownloads(data);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDownloads(); }, [fetchDownloads]);

  const openCreate = () => {
    setForm({ ...EMPTY_FORM });
    setModal({ open: true, item: null });
    setError('');
  };

  const openEdit = item => {
    setForm({
      name: item.name || '',
      type: item.type || 'windows',
      version: item.version || '',
      arch: item.arch || '',
      link: item.link || '',
      size: item.size || '',
      minOS: item.minOS || '',
      releaseNotes: item.releaseNotes || '',
      enabled: item.enabled ?? true,
    });
    setModal({ open: true, item });
    setError('');
  };

  const handleSave = async event => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      if (modal.item) await updateDownload(modal.item.id, form);
      else await createDownload(form);
      setModal({ open: false, item: null });
      setSuccess(modal.item ? 'Download updated.' : 'Download created.');
      await fetchDownloads();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async item => {
    setWorkingId(item.id);
    setError('');
    setSuccess('');
    try {
      await toggleDownload(item.id);
      setDownloads(current => current.map(download =>
        download.id === item.id ? { ...download, enabled: !download.enabled } : download
      ));
      setSuccess(`Download ${item.enabled ? 'disabled' : 'enabled'}.`);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setWorkingId(null);
    }
  };

  const handleDelete = async () => {
    if (!confirm.item) return;
    setWorkingId(confirm.item.id);
    setError('');
    setSuccess('');
    try {
      await deleteDownload(confirm.item.id);
      setDownloads(current => current.filter(item => item.id !== confirm.item.id));
      setSuccess('Download deleted.');
      setConfirm({ open: false, item: null });
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setWorkingId(null);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Download',
      render: item => (
        <div>
          <p className="font-medium">{item.name}</p>
          <p className="text-xs text-[var(--text-muted)]">Version {item.version}</p>
        </div>
      ),
    },
    { key: 'type', label: 'Platform' },
    { key: 'arch', label: 'Architecture' },
    { key: 'size', label: 'Size' },
    {
      key: 'enabled',
      label: 'Status',
      render: item => <Badge variant={item.enabled ? 'success' : 'default'}>{item.enabled ? 'Enabled' : 'Disabled'}</Badge>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: item => (
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="secondary"
            disabled={workingId === item.id}
            onClick={() => handleToggle(item)}
            aria-label={`${item.enabled ? 'Disable' : 'Enable'} ${item.name}`}
          >
            {item.enabled ? 'Disable' : 'Enable'}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => openEdit(item)} aria-label={`Edit ${item.name}`}>
            <HiPencil className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => setConfirm({ open: true, item })}
            aria-label={`Delete ${item.name}`}
          >
            <HiTrash className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-5xl space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Download releases</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Manage platform builds available to users.</p>
        </div>
        <Button onClick={openCreate} className="self-start sm:self-auto">
          <HiPlus className="h-4 w-4" /> Add download
        </Button>
      </div>

      {error && (
        <div className="flex flex-col gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-400 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={fetchDownloads}>Retry</Button>
        </div>
      )}
      {success && (
        <div className="rounded-lg bg-green-50 p-3 text-sm text-green-600 dark:bg-green-900/30 dark:text-green-400">{success}</div>
      )}

      <Card className="!p-0">
        {loading ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : (
          <Table columns={columns} data={downloads} emptyMessage="No downloads have been added." />
        )}
      </Card>

      <Modal
        open={modal.open}
        onClose={() => !saving && setModal({ open: false, item: null })}
        title={modal.item ? 'Edit download' : 'Add download'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Name" value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} required />
            <div>
              <label htmlFor="download-type" className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">Platform</label>
              <select
                id="download-type"
                className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--text-primary)]"
                value={form.type}
                onChange={event => setForm(current => ({ ...current, type: event.target.value }))}
              >
                {['windows', 'macos', 'linux', 'android', 'ios'].map(type => <option key={type} value={type}>{type}</option>)}
              </select>
            </div>
            <Input label="Version" value={form.version} onChange={event => setForm(current => ({ ...current, version: event.target.value }))} required />
            <Input label="Architecture" value={form.arch} onChange={event => setForm(current => ({ ...current, arch: event.target.value }))} placeholder="x64, arm64" />
            <Input label="Download URL" type="url" value={form.link} onChange={event => setForm(current => ({ ...current, link: event.target.value }))} required className="sm:col-span-2" />
            <Input label="File size" value={form.size} onChange={event => setForm(current => ({ ...current, size: event.target.value }))} placeholder="120 MB" />
            <Input label="Minimum OS" value={form.minOS} onChange={event => setForm(current => ({ ...current, minOS: event.target.value }))} placeholder="Windows 10" />
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">Release notes</span>
              <textarea
                className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--text-primary)]"
                rows={4}
                value={form.releaseNotes}
                onChange={event => setForm(current => ({ ...current, releaseNotes: event.target.value }))}
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] sm:col-span-2">
              <input type="checkbox" checked={form.enabled} onChange={event => setForm(current => ({ ...current, enabled: event.target.checked }))} />
              Enabled and visible to users
            </label>
          </div>
          <div className="flex flex-col-reverse justify-end gap-3 pt-2 sm:flex-row">
            <Button type="button" variant="secondary" disabled={saving} onClick={() => setModal({ open: false, item: null })}>Cancel</Button>
            <Button type="submit" loading={saving}>{modal.item ? 'Save changes' : 'Create download'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirm.open}
        onClose={() => setConfirm({ open: false, item: null })}
        onConfirm={handleDelete}
        title="Delete download"
        message={`Delete ${confirm.item?.name || 'this download'}? This cannot be undone.`}
        confirmLabel="Delete"
        loading={workingId === confirm.item?.id}
      />
    </div>
  );
}
