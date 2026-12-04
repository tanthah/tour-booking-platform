import axiosClient from '../../config/axiosClient';

const supportService = {
  getPageBySlug: (slug) => axiosClient.get(`/support/pages/${slug}`),
  getFaqs: (params = {}) => axiosClient.get('/support/faqs', { params }),
  submitContact: (data) => axiosClient.post('/support/contacts', data),
};

export default supportService;
