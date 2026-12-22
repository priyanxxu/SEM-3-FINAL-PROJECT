import api from './api';

export const sessionService = {
  start: (data) => api.post('/sessions/start', data).then((r) => r.data),
  pause: (id) => api.post(`/sessions/${id}/pause`).then((r) => r.data),
  resume: (id) => api.post(`/sessions/${id}/resume`).then((r) => r.data),
  complete: (id, data = {}) => api.post(`/sessions/${id}/complete`, data).then((r) => r.data),
  cancel: (id) => api.post(`/sessions/${id}/cancel`).then((r) => r.data),
  getActive: () => api.get('/sessions/active').then((r) => r.data),
  list: (params) => api.get('/sessions', { params }).then((r) => r.data),
  getStats: () => api.get('/sessions/stats').then((r) => r.data),
};
