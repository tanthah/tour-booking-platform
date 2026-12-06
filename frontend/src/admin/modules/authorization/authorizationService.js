import axiosAdmin from '../../shared/lib/api-client';
import rbacApi from '../../features/rbac/api/rbac.api';

/**
 * Service tương thích tạm cho phần Staff & Team Management (sẽ tách sang features/staff ở Phase 21).
 * Phần RBAC (Permission catalog, Departments, Overrides) ủy thác về features/rbac/api/rbac.api.js.
 */
const authorizationService = {
  // Permission catalog & Departments (ủy thác sang rbacApi)
  getPermissionCatalog: rbacApi.getPermissionCatalog,
  listDepartments: rbacApi.listDepartments,
  getDepartmentById: rbacApi.getDepartmentById,
  createDepartment: rbacApi.createDepartment,
  updateDepartment: rbacApi.updateDepartment,
  changeDepartmentStatus: rbacApi.changeDepartmentStatus,
  deleteDepartment: rbacApi.deleteDepartment,
  updateDepartmentPermissions: rbacApi.updateDepartmentPermissions,
  updateDepartmentPresets: rbacApi.updateDepartmentPresets,
  setDepartmentHead: rbacApi.setDepartmentHead,

  // Staff Accounts (Admin)
  listStaff: (params) => axiosAdmin.get('/admin/staff', { params }),
  createStaffByAdmin: (payload) => axiosAdmin.post('/admin/staff', payload),
  assignDepartment: (id, payload) => axiosAdmin.patch(`/admin/staff/${id}/assignment`, payload),
  changeStaffStatus: (id, payload) => axiosAdmin.patch(`/admin/staff/${id}/status`, payload),
  getStaffPermissions: rbacApi.getStaffPermissions,
  setAdminOverrides: rbacApi.setAdminOverrides,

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
