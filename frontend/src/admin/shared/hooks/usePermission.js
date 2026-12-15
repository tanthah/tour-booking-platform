import { useContext, useCallback } from 'react';
import { AuthContext } from '../../app/providers';

const EMPTY_PERMISSIONS = [];

export function usePermission() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('usePermission phải được sử dụng bên trong AuthProvider');
  }

  const { user, loading, permissionNotice, dismissNotice, refreshAuth, updateLocalUser, logout } = ctx;
  const permissions = Array.isArray(user?.permissions) ? user.permissions : EMPTY_PERMISSIONS;
  const grantablePermissions = Array.isArray(user?.grantable_permissions)
    ? user.grantable_permissions
    : EMPTY_PERMISSIONS;
  const isAdmin = user?.role?.code === 'admin';
  const isHead = user?.position === 'HEAD';

  const canAccessAdmin = Boolean(
    user &&
      (user.can_access_admin === true ||
        user.role?.code === 'admin' ||
        (user.role?.code === 'staff' && Boolean(user.department)))
  );

  // Logic OR: truyền chuỗi hoặc mảng mã quyền
  const hasPerm = useCallback(
    (required) => {
      if (!user) return false;
      if (isAdmin) return true;
      if (!required) return true;
      if (Array.isArray(required)) {
        if (required.length === 0) return true;
        return required.some((p) => permissions.includes(p));
      }
      return permissions.includes(required);
    },
    [user, isAdmin, permissions]
  );

  const hasAll = useCallback(
    (requiredList) => {
      if (!user) return false;
      if (isAdmin) return true;
      if (!Array.isArray(requiredList) || requiredList.length === 0) return true;
      return requiredList.every((p) => permissions.includes(p));
    },
    [user, isAdmin, permissions]
  );

  return {
    user,
    loading,
    permissions,
    grantablePermissions,
    isAdmin,
    isHead,
    canAccessAdmin,
    hasPerm,
    hasAll,
    hasAnyPermission: isAdmin || permissions.length > 0,
    permissionNotice,
    dismissNotice,
    refreshAuth,
    updateLocalUser,
    logout,
  };
}

export default usePermission;
