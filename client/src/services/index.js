import api from './api';

export const challengeService = {
  list: (params) => api.get('/challenges', { params }).then((r) => r.data),
  getById: (id) => api.get(`/challenges/${id}`).then((r) => r.data),
  create: (data) => api.post('/challenges', data).then((r) => r.data),
  join: (id) => api.post(`/challenges/${id}/join`).then((r) => r.data),
  leave: (id) => api.post(`/challenges/${id}/leave`).then((r) => r.data),
  remove: (id) => api.delete(`/challenges/${id}`).then((r) => r.data),
};

export const dashboardService = {
  get: () => api.get('/dashboard').then((r) => r.data),
};

export const analyticsService = {
  get: (params) => api.get('/analytics', { params }).then((r) => r.data),
};

export const streakService = {
  get: (days = 84) => api.get('/streaks', { params: { days } }).then((r) => r.data),
};

export const leaderboardService = {
  get: (params) => api.get('/leaderboard', { params }).then((r) => r.data),
};

export const notificationService = {
  list: (limit = 25) => api.get('/notifications', { params: { limit } }).then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data),
  remove: (id) => api.delete(`/notifications/${id}`).then((r) => r.data),
};

export const socialService = {
  toggleFollow: (userId) => api.post(`/social/follow/${userId}`).then((r) => r.data),
  getFeed: () => api.get('/social/feed').then((r) => r.data),
};
