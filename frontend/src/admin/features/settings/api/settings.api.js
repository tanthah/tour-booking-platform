import axiosAdmin from '../../../shared/lib/api-client';

const BASE_URL = '/settings';

const settingsApi = {
  getPublicSettings: () => axiosAdmin.get(`${BASE_URL}/public`),

  updateSettings: (payload) => axiosAdmin.put(BASE_URL, payload),
};

export default settingsApi;
