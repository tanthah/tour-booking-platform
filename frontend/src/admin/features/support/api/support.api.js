import axiosAdmin from '../../../shared/lib/api-client';

const supportAdminService = {
  getPages: () => axiosAdmin.get('/support/admin/pages'),
  updatePage: (slug, data) => axiosAdmin.put(`/support/admin/pages/${slug}`, data),

  getFaqs: () => axiosAdmin.get('/support/admin/faqs'),
  createFaq: (data) => axiosAdmin.post('/support/admin/faqs', data),
  updateFaq: (id, data) => axiosAdmin.put(`/support/admin/faqs/${id}`, data),
  deleteFaq: (id) => axiosAdmin.delete(`/support/admin/faqs/${id}`),

  getContacts: (status = 'all') => axiosAdmin.get('/support/admin/contacts', { params: { status } }),
  updateContact: (id, data) => axiosAdmin.patch(`/support/admin/contacts/${id}`, data),
};

export default supportAdminService;
