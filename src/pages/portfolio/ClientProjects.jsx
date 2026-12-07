import { useEffect, useMemo, useState } from 'react';
import {
  HiPlus,
  HiRefresh,
  HiEye,
  HiPencil,
  HiClipboardList,
  HiCreditCard,
  HiPrinter,
} from 'react-icons/hi';
import Card from '../../components/portfolio/ui/Card';
import Table from '../../components/portfolio/ui/Table';
import Badge from '../../components/portfolio/ui/Badge';
import Button from '../../components/portfolio/ui/Button';
import Modal from '../../components/portfolio/ui/Modal';
import Input from '../../components/portfolio/ui/Input';
import Textarea from '../../components/portfolio/ui/Textarea';
import { useToast } from '../../context/portfolio/ToastContext';
import {
  getClientProjects,
  createClientProject,
  updateClientProject,
  addClientProjectTask,
  updateClientProjectTask,
  addClientProjectPayment,
} from '../../services/portfolio/clientProjects';

const PROJECT_STATUSES = [
  ['pending', 'Pending'],
  ['in_progress', 'In progress'],
  ['completed', 'Completed'],
  ['on_hold', 'On hold'],
  ['cancelled', 'Cancelled'],
];

const TASK_STATUSES = PROJECT_STATUSES.filter(([value]) => value !== 'cancelled');

const STATUS_VARIANT = {
  pending: 'default',
  in_progress: 'info',
  completed: 'success',
  on_hold: 'warning',
  cancelled: 'danger',
};

const EMPTY_PROJECT = {
  clientName: '',
  clientEmail: '',
  clientPhone: '',
  projectName: '',
  description: '',
  status: 'pending',
  totalAmount: '',
  currency: 'KES',
};

const EMPTY_TASK = { title: '', dueDate: '' };

function dateInputValue(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

function createEmptyPayment() {
  return {
    type: 'partial',
    amount: '',
    method: 'cash',
    reference: '',
    notes: '',
    paidAt: dateInputValue(new Date()),
  };
}

function unwrap(response) {
  return response?.data ?? response;
}

function formatMoney(currency, amount) {
  const value = Number(amount || 0).toLocaleString('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${currency || 'KES'} ${value}`;
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString();
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));
}

function StatusBadge({ status }) {
  const label = PROJECT_STATUSES.find(([value]) => value === status)?.[1] || status;
  return <Badge variant={STATUS_VARIANT[status] || 'default'}>{label}</Badge>;
}

export default function ClientProjects() {
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [projectModal, setProjectModal] = useState({ open: false, project: null });
  const [projectForm, setProjectForm] = useState(EMPTY_PROJECT);
  const [savingProject, setSavingProject] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [taskForm, setTaskForm] = useState(EMPTY_TASK);
  const [savingTask, setSavingTask] = useState(false);
  const [savingTaskId, setSavingTaskId] = useState(null);
  const [paymentForm, setPaymentForm] = useState(createEmptyPayment);
  const [addingPayment, setAddingPayment] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);

  const loadProjects = async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const response = await getClientProjects();
      const data = unwrap(response);
      setProjects(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(error.message || 'Failed to load client projects');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProjects();
    // Load once on mount; subsequent refreshes are user-triggered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visibleProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesStatus = !statusFilter || project.status === statusFilter;
      const matchesSearch =
        !query ||
        [project.clientName, project.projectName, project.clientEmail, project.clientPhone]
          .some((value) => String(value || '').toLowerCase().includes(query));
      return matchesStatus && matchesSearch;
    });
  }, [projects, search, statusFilter]);

  const upsertProject = (project) => {
    if (!project?._id) return;
    setProjects((current) => {
      const exists = current.some((item) => item._id === project._id);
      return exists
        ? current.map((item) => item._id === project._id ? project : item)
        : [project, ...current];
    });
    setSelectedProject(project);
  };

  const openCreate = () => {
    setProjectForm(EMPTY_PROJECT);
    setProjectModal({ open: true, project: null });
  };

  const openEdit = (project) => {
    setSelectedProject(null);
    setProjectForm({
      clientName: project.clientName || '',
      clientEmail: project.clientEmail || '',
      clientPhone: project.clientPhone || '',
      projectName: project.projectName || '',
      description: project.description || '',
      status: project.status || 'pending',
      totalAmount: project.totalAmount ?? '',
      currency: project.currency || 'KES',
    });
    setProjectModal({ open: true, project });
  };

  const saveProject = async () => {
    const totalAmount = Number(projectForm.totalAmount);
    if (!projectForm.clientName.trim() || !projectForm.projectName.trim()) {
      toast.error('Client name and project name are required');
      return;
    }
    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      toast.error('Enter a valid project amount');
      return;
    }

    setSavingProject(true);
    try {
      const data = {
        ...projectForm,
        totalAmount,
        currency: projectForm.currency.trim().toUpperCase() || 'KES',
      };
      const response = projectModal.project
        ? await updateClientProject(projectModal.project._id, data)
        : await createClientProject(data);
      const project = unwrap(response);
      if (project?._id) {
        setProjects((current) => projectModal.project
          ? current.map((item) => item._id === project._id ? project : item)
          : [project, ...current]);
        if (selectedProject?._id === project._id) setSelectedProject(project);
      }
      setProjectModal({ open: false, project: null });
      toast.success(projectModal.project ? 'Client project updated' : 'Client project created');
    } catch (error) {
      toast.error(error.message || 'Failed to save client project');
    } finally {
      setSavingProject(false);
    }
  };

  const saveTask = async (event) => {
    event.preventDefault();
    if (!taskForm.title.trim()) {
      toast.error('Enter a task title');
      return;
    }
    setSavingTask(true);
    try {
      const task = {
        title: taskForm.title,
        ...(taskForm.dueDate ? { dueDate: taskForm.dueDate } : {}),
      };
      const response = await addClientProjectTask(selectedProject._id, task);
      upsertProject(unwrap(response));
      setTaskForm(EMPTY_TASK);
      toast.success('Task added');
    } catch (error) {
      toast.error(error.message || 'Failed to add task');
    } finally {
      setSavingTask(false);
    }
  };

  const changeTaskStatus = async (task, status) => {
    setSavingTaskId(task._id);
    try {
      const response = await updateClientProjectTask(
        selectedProject._id,
        task._id,
        { status }
      );
      upsertProject(unwrap(response));
      toast.success('Task status updated');
    } catch (error) {
      toast.error(error.message || 'Failed to update task');
    } finally {
      setSavingTaskId(null);
    }
  };

  const savePayment = async (event) => {
    event.preventDefault();
    const balanceDue = Number(selectedProject.balanceDue || 0);
    const amount = Number(paymentForm.amount);
    if (paymentForm.type === 'partial' &&
        (!Number.isFinite(amount) || amount <= 0 || amount >= balanceDue)) {
      toast.error('Enter a partial payment less than the outstanding balance');
      return;
    }
    if (!paymentForm.paidAt) {
      toast.error('Select the date the payment was received');
      return;
    }

    setSavingPayment(true);
    try {
      const data = {
        type: paymentForm.type,
        method: paymentForm.method,
        reference: paymentForm.reference,
        notes: paymentForm.notes,
        paidAt: paymentForm.paidAt,
      };
      if (paymentForm.type === 'partial') data.amount = amount;
      const response = await addClientProjectPayment(selectedProject._id, data);
      upsertProject(unwrap(response));
      setPaymentForm(createEmptyPayment());
      setAddingPayment(false);
      toast.success('Payment recorded');
    } catch (error) {
      toast.error(error.message || 'Failed to record payment');
    } finally {
      setSavingPayment(false);
    }
  };

  const printProject = () => {
    if (!selectedProject) return;
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) {
      toast.error('Allow pop-ups to print project details');
      return;
    }

    const project = selectedProject;
    const projectStatus = PROJECT_STATUSES.find(([value]) => value === project.status)?.[1] || project.status;
    const taskRows = (project.tasks || []).map((task) => `
      <tr>
        <td>${escapeHtml(task.title)}</td>
        <td>${escapeHtml(TASK_STATUSES.find(([value]) => value === task.status)?.[1] || task.status)}</td>
        <td>${escapeHtml(formatDate(task.dueDate))}</td>
      </tr>
    `).join('') || '<tr><td colspan="3">No tasks recorded</td></tr>';
    const paymentRows = (project.payments || []).slice().reverse().map((payment) => `
      <tr>
        <td>${escapeHtml(formatDate(payment.paidAt))}</td>
        <td>${escapeHtml(payment.type)}</td>
        <td>${escapeHtml(payment.method?.replace('_', ' ') || '—')}</td>
        <td>${escapeHtml(formatMoney(project.currency, payment.amount))}</td>
        <td>${escapeHtml(payment.reference || '—')}</td>
        <td>${escapeHtml(payment.notes || '—')}</td>
      </tr>
    `).join('') || '<tr><td colspan="6">No payments recorded</td></tr>';

    printWindow.document.open();
    printWindow.document.write(`<!doctype html>
      <html>
        <head>
          <title>${escapeHtml(project.projectName)} - Project record</title>
          <meta charset="utf-8">
          <style>
            @page { margin: 18mm; }
            body { font: 14px Arial, sans-serif; color: #111; }
            h1 { margin: 0 0 4px; font-size: 24px; }
            h2 { margin: 24px 0 8px; font-size: 17px; }
            p { margin: 5px 0; }
            .muted { color: #555; }
            .summary { display: flex; gap: 32px; margin-top: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; }
            th, td { padding: 8px; border: 1px solid #ccc; text-align: left; }
            th { background: #f3f4f6; }
            .printed { margin-top: 28px; color: #666; font-size: 11px; }
          </style>
        </head>
        <body>
          <h1>${escapeHtml(project.projectName)}</h1>
          <p><strong>Client:</strong> ${escapeHtml(project.clientName)}</p>
          <p class="muted">${escapeHtml([project.clientEmail, project.clientPhone].filter(Boolean).join(' · ') || 'No contact details')}</p>
          <p><strong>Status:</strong> ${escapeHtml(projectStatus)} &nbsp; <strong>Date created:</strong> ${escapeHtml(formatDate(project.createdAt))}</p>
          <p>${escapeHtml(project.description || '')}</p>
          <div class="summary">
            <p><strong>Project value:</strong> ${escapeHtml(formatMoney(project.currency, project.totalAmount))}</p>
            <p><strong>Paid:</strong> ${escapeHtml(formatMoney(project.currency, project.amountPaid))}</p>
            <p><strong>Balance due:</strong> ${escapeHtml(formatMoney(project.currency, project.balanceDue))}</p>
          </div>
          <h2>Tasks</h2>
          <table><thead><tr><th>Task</th><th>Status</th><th>Due date</th></tr></thead><tbody>${taskRows}</tbody></table>
          <h2>Payments</h2>
          <table><thead><tr><th>Date</th><th>Type</th><th>Method</th><th>Amount</th><th>Reference</th><th>Notes</th></tr></thead><tbody>${paymentRows}</tbody></table>
          <p class="printed">Printed ${escapeHtml(new Date().toLocaleString())}</p>
        </body>
      </html>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.onafterprint = () => printWindow.close();
    setTimeout(() => printWindow.print(), 250);
  };

  const columns = [
    {
      key: 'clientName',
      label: 'Client',
      render: (project) => (
        <div>
          <div className="font-medium">{project.clientName}</div>
          <div className="text-xs text-[var(--text-muted)]">
            {project.clientEmail || project.clientPhone || 'No contact details'}
          </div>
        </div>
      ),
    },
    {
      key: 'projectName',
      label: 'Project',
      render: (project) => (
        <button
          type="button"
          className="text-left font-medium hover:text-green-600"
          onClick={() => setSelectedProject(project)}
        >
          {project.projectName}
        </button>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (project) => <StatusBadge status={project.status} />,
    },
    {
      key: 'createdAt',
      label: 'Date created',
      render: (project) => <span className="text-sm">{formatDate(project.createdAt)}</span>,
    },
    {
      key: 'payments',
      label: 'Payments',
      render: (project) => (
        <div className="min-w-36">
          <div className="text-xs text-[var(--text-secondary)]">
            {formatMoney(project.currency, project.amountPaid)} / {formatMoney(project.currency, project.totalAmount)}
          </div>
          <Badge variant={project.paymentStatus === 'paid' ? 'success' : project.paymentStatus === 'partial' ? 'warning' : 'default'}>
            {project.paymentStatus || 'unpaid'}
          </Badge>
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (project) => (
        <div className="flex gap-1">
          <Button size="sm" variant="secondary" aria-label="View project" onClick={() => setSelectedProject(project)}>
            <HiEye className="w-4 h-4" />
          </Button>
          <Button size="sm" variant="secondary" aria-label="Edit project" onClick={() => openEdit(project)}>
            <HiPencil className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  const countInProgress = projects.filter((project) => project.status === 'in_progress').length;
  const outstandingByCurrency = projects.reduce((totals, project) => {
    const currency = project.currency || 'KES';
    totals[currency] = (totals[currency] || 0) + Number(project.balanceDue || 0);
    return totals;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Client Projects</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Track client work, tasks, and payments.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" icon={<HiRefresh className="w-4 h-4" />} loading={refreshing} onClick={() => loadProjects(true)}>
            Refresh
          </Button>
          <Button icon={<HiPlus className="w-4 h-4" />} onClick={openCreate}>
            New project
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-[var(--text-muted)]">Total projects</p>
          <p className="mt-1 text-2xl font-semibold">{projects.length}</p>
        </Card>
        <Card>
          <p className="text-sm text-[var(--text-muted)]">In progress</p>
          <p className="mt-1 text-2xl font-semibold">{countInProgress}</p>
        </Card>
        <Card>
          <p className="text-sm text-[var(--text-muted)]">Outstanding balance</p>
          <div className="mt-1 space-y-0.5">
            {Object.entries(outstandingByCurrency).length
              ? Object.entries(outstandingByCurrency).map(([currency, amount]) => (
                <p key={currency} className="text-xl font-semibold">{formatMoney(currency, amount)}</p>
              ))
              : <p className="text-xl font-semibold">{formatMoney('KES', 0)}</p>}
          </div>
        </Card>
      </div>

      <Card padding={false}>
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="search"
            aria-label="Search projects"
            placeholder="Search clients or projects"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2 text-sm sm:max-w-xs"
          />
          <select
            aria-label="Filter by project status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2 text-sm"
          >
            <option value="">All statuses</option>
            {PROJECT_STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <Table
          columns={columns}
          data={visibleProjects}
          loading={loading}
          emptyMessage="No client projects found."
        />
      </Card>

      <Modal
        open={projectModal.open}
        onClose={() => setProjectModal({ open: false, project: null })}
        title={projectModal.project ? 'Edit client project' : 'New client project'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setProjectModal({ open: false, project: null })}>Cancel</Button>
            <Button loading={savingProject} onClick={saveProject}>Save project</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Client name" required value={projectForm.clientName} onChange={(event) => setProjectForm({ ...projectForm, clientName: event.target.value })} />
          <Input label="Project name" required value={projectForm.projectName} onChange={(event) => setProjectForm({ ...projectForm, projectName: event.target.value })} />
          <Input label="Client email" type="email" value={projectForm.clientEmail} onChange={(event) => setProjectForm({ ...projectForm, clientEmail: event.target.value })} />
          <Input label="Client phone" type="tel" value={projectForm.clientPhone} onChange={(event) => setProjectForm({ ...projectForm, clientPhone: event.target.value })} />
          <Input label="Total amount" type="number" min="0.01" step="0.01" required value={projectForm.totalAmount} onChange={(event) => setProjectForm({ ...projectForm, totalAmount: event.target.value })} />
          <Input label="Currency" maxLength={3} value={projectForm.currency} onChange={(event) => setProjectForm({ ...projectForm, currency: event.target.value })} />
          <label className="block text-sm font-medium text-[var(--text-secondary)]">
            Project status
            <select
              value={projectForm.status}
              onChange={(event) => setProjectForm({ ...projectForm, status: event.target.value })}
              className="mt-1 block w-full rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2 text-sm"
            >
              {PROJECT_STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <Textarea
            label="Description"
            rows={3}
            className="sm:col-span-2"
            value={projectForm.description}
            onChange={(event) => setProjectForm({ ...projectForm, description: event.target.value })}
          />
        </div>
      </Modal>

      <Modal
        open={!!selectedProject}
        onClose={() => { setSelectedProject(null); setAddingPayment(false); }}
        title={selectedProject?.projectName || 'Client project'}
        size="xl"
        footer={<Button variant="secondary" onClick={() => { setSelectedProject(null); setAddingPayment(false); }}>Close</Button>}
      >
        {selectedProject && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{selectedProject.clientName}</p>
                <p className="text-sm text-[var(--text-muted)]">
                  {[selectedProject.clientEmail, selectedProject.clientPhone].filter(Boolean).join(' · ') || 'No contact details'}
                </p>
                <p className="text-xs text-[var(--text-muted)]">Created {formatDate(selectedProject.createdAt)}</p>
                {selectedProject.description && <p className="mt-2 text-sm">{selectedProject.description}</p>}
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={selectedProject.status} />
                <Button size="sm" variant="outline" icon={<HiPrinter className="w-4 h-4" />} onClick={printProject}>Print</Button>
                <Button size="sm" variant="outline" icon={<HiPencil className="w-4 h-4" />} onClick={() => openEdit(selectedProject)}>Edit</Button>
              </div>
            </div>

            <div className="grid gap-3 rounded-lg bg-[var(--bg-secondary)] p-4 sm:grid-cols-3">
              <div><p className="text-xs text-[var(--text-muted)]">Project value</p><p className="font-semibold">{formatMoney(selectedProject.currency, selectedProject.totalAmount)}</p></div>
              <div><p className="text-xs text-[var(--text-muted)]">Paid</p><p className="font-semibold">{formatMoney(selectedProject.currency, selectedProject.amountPaid)}</p></div>
              <div><p className="text-xs text-[var(--text-muted)]">Balance due</p><p className="font-semibold">{formatMoney(selectedProject.currency, selectedProject.balanceDue)}</p></div>
            </div>

            <section>
              <div className="mb-3 flex items-center gap-2">
                <HiClipboardList className="h-5 w-5" />
                <h3 className="font-semibold">Tasks ({selectedProject.tasks?.length || 0})</h3>
              </div>
              <div className="space-y-2">
                {(selectedProject.tasks || []).map((task) => (
                  <div key={task._id} className="flex flex-col gap-2 rounded-lg border border-[var(--border-color)] p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium">{task.title}</p>
                      {task.description && <p className="text-xs text-[var(--text-muted)]">{task.description}</p>}
                      {task.dueDate && <p className="text-xs text-[var(--text-muted)]">Due {formatDate(task.dueDate)}</p>}
                    </div>
                    <select
                      aria-label={`Status for ${task.title}`}
                      value={task.status}
                      disabled={savingTaskId === task._id}
                      onChange={(event) => changeTaskStatus(task, event.target.value)}
                      className="rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-2 py-1.5 text-sm"
                    >
                      {TASK_STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </div>
                ))}
                {!selectedProject.tasks?.length && <p className="text-sm text-[var(--text-muted)]">No tasks added yet.</p>}
              </div>
              <form onSubmit={saveTask} className="mt-3 flex flex-wrap gap-2">
                <Input
                  aria-label="New task title"
                  placeholder="Add a task"
                  value={taskForm.title}
                  onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })}
                />
                <Input
                  aria-label="Task due date"
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(event) => setTaskForm({ ...taskForm, dueDate: event.target.value })}
                />
                <Button type="submit" loading={savingTask} icon={<HiPlus className="h-4 w-4" />}>Add task</Button>
              </form>
            </section>

            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <HiCreditCard className="h-5 w-5" />
                  <h3 className="font-semibold">Payments ({selectedProject.payments?.length || 0})</h3>
                </div>
                {Number(selectedProject.balanceDue) > 0 && !addingPayment && (
                  <Button size="sm" onClick={() => setAddingPayment(true)}>Record payment</Button>
                )}
              </div>
              {addingPayment && (
                <form onSubmit={savePayment} className="mb-4 space-y-3 rounded-lg border border-[var(--border-color)] p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-sm font-medium text-[var(--text-secondary)]">
                      Payment type
                      <select
                        value={paymentForm.type}
                        onChange={(event) => setPaymentForm({ ...paymentForm, type: event.target.value, amount: '' })}
                        className="mt-1 block w-full rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2 text-sm"
                      >
                        <option value="partial">Partial</option>
                        <option value="full">Full balance</option>
                      </select>
                    </label>
                    {paymentForm.type === 'partial'
                      ? <Input label="Amount" type="number" min="0.01" max={selectedProject.balanceDue} step="0.01" required value={paymentForm.amount} onChange={(event) => setPaymentForm({ ...paymentForm, amount: event.target.value })} />
                      : <div><p className="text-sm font-medium text-[var(--text-secondary)]">Amount</p><p className="mt-2">{formatMoney(selectedProject.currency, selectedProject.balanceDue)}</p></div>}
                    <Input
                      label="Date paid"
                      type="date"
                      required
                      value={paymentForm.paidAt}
                      onChange={(event) => setPaymentForm({ ...paymentForm, paidAt: event.target.value })}
                    />
                    <label className="block text-sm font-medium text-[var(--text-secondary)]">
                      Method
                      <select
                        value={paymentForm.method}
                        onChange={(event) => setPaymentForm({ ...paymentForm, method: event.target.value })}
                        className="mt-1 block w-full rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2 text-sm"
                      >
                        <option value="cash">Cash</option>
                        <option value="bank_transfer">Bank transfer</option>
                        <option value="mobile_money">Mobile money</option>
                        <option value="card">Card</option>
                        <option value="other">Other</option>
                      </select>
                    </label>
                    <Input label="Reference (optional)" value={paymentForm.reference} onChange={(event) => setPaymentForm({ ...paymentForm, reference: event.target.value })} />
                    <Input label="Notes (optional)" className="sm:col-span-2" value={paymentForm.notes} onChange={(event) => setPaymentForm({ ...paymentForm, notes: event.target.value })} />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="secondary" onClick={() => setAddingPayment(false)}>Cancel</Button>
                    <Button type="submit" loading={savingPayment}>Save payment</Button>
                  </div>
                </form>
              )}
              <div className="space-y-2">
                {(selectedProject.payments || []).slice().reverse().map((payment) => (
                  <div key={payment._id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-color)] p-3">
                    <div>
                      <p className="font-medium">{formatMoney(selectedProject.currency, payment.amount)} <Badge variant={payment.type === 'full' ? 'success' : 'warning'}>{payment.type}</Badge></p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {payment.method?.replace('_', ' ')} · {formatDate(payment.paidAt)}
                        {payment.reference ? ` · ${payment.reference}` : ''}
                      </p>
                      {payment.notes && <p className="mt-1 text-xs">{payment.notes}</p>}
                    </div>
                  </div>
                ))}
                {!selectedProject.payments?.length && <p className="text-sm text-[var(--text-muted)]">No payments recorded.</p>}
              </div>
            </section>
          </div>
        )}
      </Modal>
    </div>
  );
}
