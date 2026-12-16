import api from './api';

export async function getReviews(params) {
  const res = await api.get('/reviews', { params });
  return res.data;
}

export async function sendCompletionEmail(data) {
  const res = await api.post('/reviews/completion-email', data);
  return res.data;
}

export async function updateReview(id, data) {
  const res = await api.put(`/reviews/${id}`, data);
  return res.data;
}

export async function uploadReviewImages(id, formData) {
  const res = await api.post(`/reviews/${id}/images`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function deleteReview(id) {
  const res = await api.delete(`/reviews/${id}`);
  return res.data;
}
