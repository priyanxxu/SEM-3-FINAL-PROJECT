import api from './api';

export const userService = {
  updateProfile: (data) => api.put('/users/profile', data).then((r) => r.data),
  updatePreferences: (data) => api.put('/users/preferences', data).then((r) => r.data),
  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append('avatar', file);
    return api
      .post('/users/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
  getAchievements: (userId) =>
    api.get(userId ? `/users/achievements/${userId}` : '/users/achievements').then((r) => r.data),
  searchStudents: (q, limit = 12) =>
    api.get('/users/search', { params: { q, limit } }).then((r) => r.data),
  getPublicProfile: (username) => api.get(`/users/profile/${username}`).then((r) => r.data),
};
