import axiosAdmin from '../../../shared/lib/api-client';

const adminEmailsApi = {
  getQuota() {
    return axiosAdmin.get('/admin/emails/quota');
  },
  previewRecipients(payload) {
    return axiosAdmin.post('/admin/emails/preview-recipients', payload);
  },
  previewRender(payload) {
    return axiosAdmin.post('/admin/emails/preview-render', payload);
  },
  sendTest(payload) {
    return axiosAdmin.post('/admin/emails/send-test', payload);
  },
  createCampaign(payload) {
    return axiosAdmin.post('/admin/emails/campaigns', payload);
  },
  listCampaigns(params = {}) {
    return axiosAdmin.get('/admin/emails/campaigns', { params });
  },
  getCampaignDetail(id, params = {}) {
    return axiosAdmin.get(`/admin/emails/campaigns/${id}`, { params });
  },
  cancelCampaign(id, reason = '') {
    return axiosAdmin.post(`/admin/emails/campaigns/${id}/cancel`, { reason });
  },
  listLogs(params = {}) {
    return axiosAdmin.get('/admin/emails/logs', { params });
  },
  listSubscribers(params = {}) {
    return axiosAdmin.get('/admin/emails/subscribers', { params });
  },
};

export default adminEmailsApi;
