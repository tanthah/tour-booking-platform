import axiosAdmin from '../../../shared/lib/api-client';

const BASE_URL = '/settings';

const settingsApi = {
  getPublicSettings: () => axiosAdmin.get(`${BASE_URL}/public`),

  updateSettings: (payload) => axiosAdmin.put(BASE_URL, payload),

  uploadNotificationSound: (file) => {
    const formData = new FormData();
    formData.append('audio', file);
    return axiosAdmin.post('/upload/audio?folder=settings', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export default settingsApi;
