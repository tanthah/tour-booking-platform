import axiosAdmin from '../../shared/lib/api-client';

const authorizationService = {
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

  // Staff Accounts (Admin)
  listStaff: (params) => axiosAdmin.get('/admin/staff', { params }),
  createStaffByAdmin: (payload) => axiosAdmin.post('/admin/staff', payload),
  assignDepartment: (id, payload) => axiosAdmin.patch(`/admin/staff/${id}/assignment`, payload),
  changeStaffStatus: (id, payload) => axiosAdmin.patch(`/admin/staff/${id}/status`, payload),
  getStaffPermissions: (id) => axiosAdmin.get(`/admin/staff/${id}/permissions`),
  setAdminOverrides: (id, payload) => axiosAdmin.put(`/admin/staff/${id}/permission-overrides`, payload),

  // Customer Accounts (Admin / CSKH)
  listCustomers: (params) => axiosAdmin.get('/admin/customers', { params }),
  getCustomerDetail: (id) => axiosAdmin.get(`/admin/customers/${id}`),
  changeCustomerStatus: (id, payload) => axiosAdmin.patch(`/admin/customers/${id}/status`, payload),

  // Team Management (Department Head)
  getMyTeam: () => axiosAdmin.get('/manage/team'),
  createTeamMember: (payload) => axiosAdmin.post('/manage/team/members', payload),
  getTeamMemberPermissions: (userId) => axiosAdmin.get(`/manage/team/${userId}/permissions`),
  getGrantablePermissions: () => axiosAdmin.get('/manage/grantable'),
  updateMemberPermissions: (userId, payload) => axiosAdmin.put(`/manage/team/${userId}/permissions`, payload),
  applyPresetToMember: (userId, payload) => axiosAdmin.post(`/manage/team/${userId}/apply-preset`, payload),
  getTeamHistory: (params) => axiosAdmin.get('/manage/team/history', { params }),

  // Audit Logs
  getAuditLogs: (params) => axiosAdmin.get('/admin/audit-logs', { params }),
};

export default authorizationService;
