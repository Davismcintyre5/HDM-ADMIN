import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getReviews,
  sendCompletionEmail,
  updateReview,
  uploadReviewImages,
  deleteReview,
} from '../../services/portfolio/reviews';
import Card from '../../components/portfolio/ui/Card';
import Badge from '../../components/portfolio/ui/Badge';
import Button from '../../components/portfolio/ui/Button';
import Input from '../../components/portfolio/ui/Input';
import Spinner from '../../components/portfolio/ui/Spinner';
import Textarea from '../../components/portfolio/ui/Textarea';
import ConfirmDialog from '../../components/portfolio/ui/ConfirmDialog';
import Modal from '../../components/portfolio/ui/Modal';
import { useToast } from '../../context/portfolio/ToastContext';
import { formatDate, relativeTime } from '../../utils/portfolio/formatDate';
import {
  HiCheckCircle,
  HiExternalLink,
  HiMail,
  HiPhotograph,
  HiStar,
} from 'react-icons/hi';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Published' },
  { key: 'rejected', label: 'Rejected' },
];

const reviewToForm = (review) => ({
  name: review.name || '',
  role: review.role || '',
  rating: review.rating || 5,
  email: review.email || '',
  phone: review.phone || '',
  projectName: review.projectName || '',
  review: review.review || '',
  details: review.details || '',
  projectUrl: review.projectUrl || '',
  images: (review.images || []).map((image) => typeof image === 'string' ? image : image.url).join('\n'),
});

const responseReview = (response) => response?.data || response;
const initialCompletionForm = { name: '', email: '', projectName: '', message: '' };

export default function Reviews() {
  const toast = useToast();
  const fileInput = useRef(null);
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [completionEmailOpen, setCompletionEmailOpen] = useState(false);
  const [completionForm, setCompletionForm] = useState(initialCompletionForm);
  const [sendingCompletionEmail, setSendingCompletionEmail] = useState(false);
  const [filter, setFilter] = useState('pending');
  const [selectedId, setSelectedId] = useState(null);

  const fetchReviews = () => {
    setLoading(true);
    getReviews()
      .then((response) => {
        const items = response?.data || response || [];
        setReviews(items);
        setSelectedId((current) => current && items.some((item) => item._id === current)
          ? current
          : items[0]?._id || null);
      })
      .catch((error) => toast.error(error.message || 'Failed to load reviews'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = reviews.find((item) => item._id === selectedId) || null;

  useEffect(() => {
    setForm(selected ? reviewToForm(selected) : null);
  }, [selectedId, selected?.updatedAt]);

  const filteredReviews = useMemo(
    () => reviews.filter((item) => filter === 'all' || item.status === filter),
    [reviews, filter]
  );

  const pendingCount = reviews.filter((item) => item.status === 'pending').length;
  const setField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const setCompletionField = (field) => (event) => {
    setCompletionForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const sendCompletionMessage = async (event) => {
    event.preventDefault();
    setSendingCompletionEmail(true);
    try {
      const response = await sendCompletionEmail(completionForm);
      const result = response?.data || response;
      if (result?.queued) {
        toast.warning('Email could not be sent immediately and has been queued for retry');
      } else {
        toast.success(`Completion email sent to ${completionForm.email}`);
      }
      setCompletionEmailOpen(false);
      setCompletionForm(initialCompletionForm);
    } catch (error) {
      toast.error(error.message || 'Failed to send completion email');
    } finally {
      setSendingCompletionEmail(false);
    }
  };

  const saveReview = async (status = selected?.status) => {
    if (!selected || !form) return;
    const images = form.images.split('\n').map((url) => url.trim()).filter(Boolean);
    setSaving(true);
    try {
      const saved = responseReview(await updateReview(selected._id, {
        ...form,
        images,
        status,
      }));
      setReviews((current) => current.map((item) => item._id === saved._id ? saved : item));
      setForm(reviewToForm(saved));
      if (status === 'approved') toast.success('Review approved and published');
      else if (status === 'rejected') toast.success('Review rejected');
      else if (selected.status === 'approved' && status !== 'approved') toast.success('Review unpublished');
      else toast.success('Review updated');
    } catch (error) {
      toast.error(error.message || 'Failed to save review');
    } finally {
      setSaving(false);
    }
  };

  const removeReview = async () => {
    if (!selected) return;
    setDeleting(true);
    try {
      await deleteReview(selected._id);
      const remaining = reviews.filter((item) => item._id !== selected._id);
      setReviews(remaining);
      setSelectedId(remaining[0]?._id || null);
      setDeleteConfirmOpen(false);
      toast.success('Review deleted');
    } catch (error) {
      toast.error(error.message || 'Failed to delete review');
    } finally {
      setDeleting(false);
    }
  };

  const uploadImages = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!selected || !files.length) return;

    const existing = (form?.images || '').split('\n').filter((url) => url.trim());
    if (files.some((file) => file.size > 10 * 1024 * 1024)) {
      toast.error('Each image must be 10MB or smaller');
      return;
    }
    if (existing.length + files.length > 5) {
      toast.error('A review can have no more than 5 images');
      return;
    }

    const data = new FormData();
    files.forEach((file) => data.append('images', file));
    setUploading(true);
    try {
      const saved = responseReview(await uploadReviewImages(selected._id, data));
      setReviews((current) => current.map((item) => item._id === saved._id ? saved : item));
      setForm(reviewToForm(saved));
      toast.success(`${files.length} image${files.length === 1 ? '' : 's'} uploaded`);
    } catch (error) {
      toast.error(error.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Client Reviews</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Review submissions, add project details and images, then publish approved reviews.
            {pendingCount > 0 && ` ${pendingCount} pending approval.`}
          </p>
        </div>
        <Button
          variant="outline"
          icon={<HiMail className="w-4 h-4" />}
          onClick={() => setCompletionEmailOpen(true)}
        >
          Send completion email
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card padding={false} className="lg:col-span-1 overflow-hidden">
          <div className="p-4 border-b border-[var(--border-color)]">
            <div className="flex gap-1">
              {FILTERS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFilter(item.key)}
                  className={`flex-1 px-2 py-1.5 rounded-lg text-xs font-medium ${
                    filter === item.key
                      ? 'bg-green-600 text-white'
                      : 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="max-h-[680px] overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-12"><Spinner /></div>
            ) : filteredReviews.length === 0 ? (
              <p className="text-sm text-center text-[var(--text-muted)] py-12">No reviews here yet</p>
            ) : filteredReviews.map((item) => (
              <button
                key={item._id}
                type="button"
                onClick={() => setSelectedId(item._id)}
                className={`w-full text-left px-4 py-3 border-b border-[var(--border-color)] ${
                  selectedId === item._id ? 'bg-green-50 dark:bg-green-950/30' : 'hover:bg-[var(--bg-secondary)]'
                }`}
              >
                <div className="flex justify-between gap-2">
                  <span className="text-sm font-semibold truncate text-[var(--text-primary)]">{item.name}</span>
                  <Badge variant={item.status === 'approved' ? 'success' : item.status === 'rejected' ? 'danger' : 'warning'}>
                    {item.status}
                  </Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1 truncate">{item.projectName}</p>
                <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">{item.review}</p>
                <p className="text-[10px] text-[var(--text-muted)] mt-2">{relativeTime(item.createdAt)}</p>
              </button>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          {selected && form ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[var(--text-primary)]">{selected.name}</h2>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    Submitted {formatDate(selected.createdAt, 'full')}
                  </p>
                </div>
                <Badge variant={selected.status === 'approved' ? 'success' : selected.status === 'rejected' ? 'danger' : 'warning'}>
                  {selected.status}
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Client name" value={form.name} onChange={setField('name')} maxLength={120} />
                <Input label="Role / Position" value={form.role} onChange={setField('role')} placeholder="e.g. CEO" maxLength={120} />
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">Rating</span>
                  <div className="flex items-center gap-1 h-10">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        onClick={() => setForm((current) => ({ ...current, rating }))}
                        aria-label={`${rating} stars`}
                      >
                        <HiStar className={`w-6 h-6 ${rating <= form.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
                      </button>
                    ))}
                    <span className="ml-2 text-xs text-[var(--text-muted)]">{form.rating}/5</span>
                  </div>
                </div>
                <Input label="Email" type="email" value={form.email} onChange={setField('email')} maxLength={254} />
                <Input label="Phone (optional)" value={form.phone} onChange={setField('phone')} maxLength={40} />
                <Input label="Project name" value={form.projectName} onChange={setField('projectName')} maxLength={160} />
              </div>

              <Textarea label="Client review" rows={5} value={form.review} onChange={setField('review')} maxLength={5000} />
              <Input
                label="Project URL (optional)"
                type="url"
                value={form.projectUrl}
                onChange={setField('projectUrl')}
                placeholder="https://example.com"
                maxLength={2048}
              />
              <Textarea
                label="Additional project details (optional)"
                rows={4}
                value={form.details}
                onChange={setField('details')}
                maxLength={2000}
                hint="Add context to accompany the client’s review."
              />
              <div className="space-y-2">
                <Textarea
                  label="Image URLs (one per line)"
                  rows={4}
                  value={form.images}
                  onChange={setField('images')}
                  hint="Use full http(s) URLs. You can also upload images below (up to 5 total)."
                />
                <div className="flex items-center gap-3 flex-wrap">
                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    multiple
                    className="hidden"
                    onChange={uploadImages}
                  />
                  <Button
                    variant="outline"
                    icon={<HiPhotograph className="w-4 h-4" />}
                    onClick={() => fileInput.current?.click()}
                    disabled={uploading || (form.images.split('\n').filter((url) => url.trim()).length >= 5)}
                    loading={uploading}
                  >
                    Upload images
                  </Button>
                  <span className="text-xs text-[var(--text-muted)]">
                    {form.images.split('\n').filter((url) => url.trim()).length}/5 images
                  </span>
                  {form.projectUrl && (
                    <a href={form.projectUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-green-600 hover:underline">
                      Preview project <HiExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                {form.images.split('\n').map((url) => url.trim()).filter(Boolean).length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {form.images.split('\n').map((url) => url.trim()).filter(Boolean).map((url) => (
                      <img key={url} src={url} alt="Review project" className="h-24 w-full rounded-lg object-cover bg-[var(--bg-tertiary)]" />
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 border-t border-[var(--border-color)] pt-4">
                <Button onClick={() => saveReview()} loading={saving}>Save changes</Button>
                {selected.status !== 'approved' && (
                  <Button variant="success" icon={<HiCheckCircle className="w-4 h-4" />} onClick={() => saveReview('approved')} loading={saving}>
                    Approve &amp; publish
                  </Button>
                )}
                {selected.status !== 'rejected' && selected.status !== 'approved' && (
                  <Button variant="danger" onClick={() => saveReview('rejected')} loading={saving}>
                    Reject
                  </Button>
                )}
                {selected.status === 'approved' && (
                  <Button variant="outline" onClick={() => saveReview('pending')} loading={saving}>
                    Unpublish
                  </Button>
                )}
                <Button
                  variant="danger"
                  onClick={() => setDeleteConfirmOpen(true)}
                  disabled={saving || uploading || deleting}
                >
                  Delete review
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-20 text-center">
              <HiStar className="w-12 h-12 text-[var(--text-muted)]" />
              <p className="text-sm text-[var(--text-muted)]">
                {loading ? 'Loading reviews...' : 'Select a review to manage it'}
              </p>
            </div>
          )}
        </Card>
      </div>
      <ConfirmDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={removeReview}
        title="Delete review"
        message={`Permanently delete ${selected?.name || 'this review'} and its uploaded images? This cannot be undone.`}
        confirmLabel="Delete review"
        variant="danger"
        loading={deleting}
      />
      <Modal
        open={completionEmailOpen}
        onClose={() => setCompletionEmailOpen(false)}
        title="Send project completion email"
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setCompletionEmailOpen(false)} disabled={sendingCompletionEmail}>
              Cancel
            </Button>
            <Button type="submit" form="completion-email-form" loading={sendingCompletionEmail}>
              Send email
            </Button>
          </>
        }
      >
        <form id="completion-email-form" onSubmit={sendCompletionMessage} className="space-y-4">
          <p className="text-sm text-[var(--text-muted)]">
            Send a project completion note with a link to the client review form. The message is optional.
          </p>
          <Input
            label="Client name"
            value={completionForm.name}
            onChange={setCompletionField('name')}
            maxLength={120}
            required
          />
          <Input
            label="Client email"
            type="email"
            value={completionForm.email}
            onChange={setCompletionField('email')}
            maxLength={254}
            required
          />
          <Input
            label="Project name"
            value={completionForm.projectName}
            onChange={setCompletionField('projectName')}
            maxLength={160}
            required
          />
          <Textarea
            label="Personal message (optional)"
            rows={4}
            value={completionForm.message}
            onChange={setCompletionField('message')}
            maxLength={2000}
            hint="Leave blank to use the standard completion message."
          />
        </form>
      </Modal>
    </div>
  );
}
