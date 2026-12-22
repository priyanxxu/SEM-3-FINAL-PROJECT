import api from './api';

export const roomService = {
  list: (params) => api.get('/rooms', { params }).then((r) => r.data),
  create: (data) => api.post('/rooms', data).then((r) => r.data),
  getById: (id) => api.get(`/rooms/${id}`).then((r) => r.data),
  update: (id, data) => api.put(`/rooms/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/rooms/${id}`).then((r) => r.data),
  join: (id, inviteCode = '') => api.post(`/rooms/${id}/join`, { inviteCode }).then((r) => r.data),
  joinByCode: (inviteCode) => api.post('/rooms/join-code', { inviteCode }).then((r) => r.data),
  leave: (id) => api.post(`/rooms/${id}/leave`).then((r) => r.data),
  invite: (id, username) => api.post(`/rooms/${id}/invite`, { username }).then((r) => r.data),
  getMessages: (id, limit = 60) =>
    api.get(`/rooms/${id}/messages`, { params: { limit } }).then((r) => r.data),
  sendMessage: (id, content) =>
    api.post(`/rooms/${id}/messages`, { content }).then((r) => r.data),
};
