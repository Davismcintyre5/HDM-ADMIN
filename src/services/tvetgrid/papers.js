import api from './api';

export async function getPapers(params) {
  const res = await api.get('/papers', { params });
  return res.data;
}

export async function getPaper(id) {
  const res = await api.get(`/papers/${id}`);
  return res.data;
}

export async function requestUploadSignature({
  folder = 'tvetgrid/papers',
  resourceType = 'raw',
} = {}) {
  const res = await api.post('/papers/upload/sign', { folder, resourceType });
  return res.data;
}

export async function confirmUpload({ publicId, resourceType = 'raw' }) {
  const res = await api.post('/papers/upload/confirm', {
    publicId,
    resourceType,
  });
  return res.data;
}

export async function createPaper(data) {
  if (data?.file instanceof File) {
    const form = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (key !== 'file' && value !== undefined && value !== null) {
        form.append(key, Array.isArray(value) ? value.join(',') : String(value));
      }
    });
    form.append('file', data.file);
    const res = await api.post('/papers', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  }
  const res = await api.post('/papers', data);
  return res.data;
}

export async function updatePaper(id, data) {
  if (data?.file instanceof File) {
    const form = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (key !== 'file' && value !== undefined && value !== null) {
        form.append(key, Array.isArray(value) ? value.join(',') : String(value));
      }
    });
    form.append('file', data.file);
    const res = await api.patch(`/papers/${id}`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  }
  const res = await api.patch(`/papers/${id}`, data);
  return res.data;
}

export async function renamePaper(id, title) {
  const res = await api.patch(`/papers/${id}/rename`, { title });
  return res.data;
}

export async function replacePaperPdf(id, sourcePdf) {
  const res = await api.patch(`/papers/${id}/replace`, { sourcePdf });
  return res.data;
}

export async function updatePaperQuestions(id, questions) {
  const res = await api.patch(`/papers/${id}/questions`, { questions });
  return res.data;
}

export async function deletePaper(id) {
  const res = await api.delete(`/papers/${id}`);
  return res.data;
}