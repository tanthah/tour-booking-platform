import axiosAdmin from '../../../shared/lib/api-client';

const staffApi = {
  // Staff Accounts (Admin)
  listStaff: (params) => axiosAdmin.get('/admin/staff', { params }),
  createStaffByAdmin: (payload) => axiosAdmin.post('/admin/staff', payload),
  assignDepartment: (id, payload) => axiosAdmin.patch(`/admin/staff/${id}/assignment`, payload),
  changeStaffStatus: (id, payload) => axiosAdmin.patch(`/admin/staff/${id}/status`, payload),

  // Team Management (Department Head)
  getMyTeam: () => axiosAdmin.get('/manage/team'),
  createTeamMember: (payload) => axiosAdmin.post('/manage/team/members', payload),
  getTeamMemberPermissions: (userId) => axiosAdmin.get(`/manage/team/${userId}/permissions`),
  getGrantablePermissions: () => axiosAdmin.get('/manage/grantable'),
  updateMemberPermissions: (userId, payload) => axiosAdmin.put(`/manage/team/${userId}/permissions`, payload),
  applyPresetToMember: (userId, payload) => axiosAdmin.post(`/manage/team/${userId}/apply-preset`, payload),
  getTeamHistory: (params) => axiosAdmin.get('/manage/team/history', { params }),
};

export default staffApi;
