import axiosAdmin from '../../../shared/lib/api-client';

const rbacApi = {
  // Permission catalog
  getPermissionCatalog: () => axiosAdmin.get('/admin/permissions'),

  // Departments (Admin)
  listDepartments: (params) => axiosAdmin.get('/admin/departments', { params }),
  getDepartmentById: (id) => axiosAdmin.get(`/admin/departments/${id}`),
  createDepartment: (payload) => axiosAdmin.post('/admin/departments', payload),
  updateDepartment: (id, payload) => axiosAdmin.put(`/admin/departments/${id}`, payload),
  changeDepartmentStatus: (id, payload) => axiosAdmin.patch(`/admin/departments/${id}/status`, payload),
  deleteDepartment: (id) => axiosAdmin.delete(`/admin/departments/${id}`),
  updateDepartmentPermissions: (id, payload) => axiosAdmin.put(`/admin/departments/${id}/permissions`, payload),
  updateDepartmentPresets: (id, payload) => axiosAdmin.put(`/admin/departments/${id}/presets`, payload),
  setDepartmentHead: (id, payload) => axiosAdmin.put(`/admin/departments/${id}/head`, payload),

  // Staff effective permissions & overrides (Admin)
  getStaffPermissions: (id) => axiosAdmin.get(`/admin/staff/${id}/permissions`),
  setAdminOverrides: (id, payload) => axiosAdmin.put(`/admin/staff/${id}/permission-overrides`, payload),

  // Audit logs scoped by department
  getDepartmentAuditLogs: (departmentId, params = {}) =>
    axiosAdmin.get('/admin/audit-logs', { params: { department_id: departmentId, limit: 30, ...params } }),
};

export default rbacApi;
