import adminApiClient from '../../../shared/lib/api-client';

const customersApi = {
  listCustomers: (params) => adminApiClient.get('/admin/customers', { params }),

  getCustomerDetail: (id) => adminApiClient.get(`/admin/customers/${id}`),

  changeCustomerStatus: (id, payload) => adminApiClient.patch(`/admin/customers/${id}/status`, payload),
};

export default customersApi;
