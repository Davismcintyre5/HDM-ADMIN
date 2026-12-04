import api from './api';

export async function getBackupSettings() {
  const res = await api.get('/settings');
  return res.data;
}

export async function updateBackupSettings(data) {
  const res = await api.patch('/settings', {
    backup: {
      enabled: !!data.autoEnabled,
      cron: data.frequency === 'weekly' ? '0 2 * * 0'
        : data.frequency === 'monthly' ? '0 2 1 * *'
        : '0 2 * * *',
      emailOnComplete: !!data.emailOnCompletion,
      retentionDays: Number(data.retentionDays ?? 30),
      notifyEmails: data.notifyEmails || [],
    },
  });
  return res.data;
}

export async function createBackupNow() {
  const res = await api.post('/backups');
  return res.data;
}

export async function getBackups(params) {
  const res = await api.get('/backups', { params });
  return res.data;
}

export async function getBackup(id) {
  const res = await api.get(`/backups/${id}`);
  return res.data;
}

export async function getBackupDownloadUrl(id) {
  const res = await api.get(`/backups/${id}/download`);
  return res.data;
}

export async function emailBackup(id, { emails, to }) {
  const res = await api.post(`/backups/${id}/email`, { to: to || emails?.[0] });
  return res.data;
}

export async function restoreBackup(id) {
  const res = await api.post(`/backups/${id}/restore`, { confirm: 'RESTORE' });
  return res.data;
}

export async function deleteBackup(id) {
  const res = await api.delete(`/backups/${id}`);
  return res.data;
}

export async function uploadBackup(file) {
  const form = new FormData();
  form.append('file', file);
  const res = await api.post('/backups/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}