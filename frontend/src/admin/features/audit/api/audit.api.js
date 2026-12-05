import axiosAdmin from '../../../shared/lib/api-client';

const adminAuditApi = {
  getAuditLogs(params = {}) {
    return axiosAdmin.get('/admin/audit-logs', { params });
  },

  getFilterDepartments(params = { limit: 50 }) {
    return axiosAdmin.get('/admin/departments', { params });
  },
};

export default adminAuditApi;
