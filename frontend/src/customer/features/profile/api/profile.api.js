import apiClient from '../../../shared/lib/api-client';

const profileApi = {
  getProfile: () => apiClient.get('/auth/me'),

  updateProfile: (payload) => apiClient.patch('/auth/me', payload),

  updateAvatar: (file) => {
    const formData = new FormData();
    formData.append('avatar', file);
    return apiClient.patch('/auth/me/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export default profileApi;
