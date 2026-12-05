import axiosAdmin from '../../../shared/lib/api-client';

const BASE_URL = '/coupons/admin';

const promotionsApi = {
  getCoupons: (params = {}) => axiosAdmin.get(BASE_URL, { params }),

  getCouponById: (id) => axiosAdmin.get(`${BASE_URL}/${id}`),

  createCoupon: (payload) => axiosAdmin.post(BASE_URL, payload),

  createBatchCoupons: (payload) => axiosAdmin.post(`${BASE_URL}/batch`, payload),

  updateCoupon: (id, payload) => axiosAdmin.patch(`${BASE_URL}/${id}`, payload),

  changeCouponStatus: (id, status) => axiosAdmin.patch(`${BASE_URL}/${id}/status`, { status }),

  deleteCoupon: (id) => axiosAdmin.delete(`${BASE_URL}/${id}`),

  getCouponReport: () => axiosAdmin.get(`${BASE_URL}/report`),

  getCouponUsages: (couponId, params = {}) => {
    const url = couponId ? `${BASE_URL}/${couponId}/usages` : `${BASE_URL}/usages/all`;
    return axiosAdmin.get(url, { params });
  },

  exportUsagesCsv: (params = {}) =>
    axiosAdmin.get(`${BASE_URL}/usages/export`, {
      params,
      responseType: 'blob',
    }),
};

export default promotionsApi;
