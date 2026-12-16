import { useState, useMemo, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { AdminBreadcrumb, AdminErrorBoundary, AdminToastHost } from '../shared/components';
import { usePermission } from '../shared/hooks/usePermission';
import { SIDEBAR_COLLAPSED_STORAGE_KEY } from '../shared/constants/navGroups';
import { resolveAdminBreadcrumb } from '../shared/constants/breadcrumbs.config';

function readStoredCollapsed() {
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function AdminLayout() {
  const location = useLocation();
  const { hasPerm } = usePermission();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => readStoredCollapsed());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Tự động cuộn lên đầu trang khi chuyển route trong Admin và giải phóng khóa cuộn body nếu bị kẹt
  useEffect(() => {
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
    if (document.documentElement) {
      document.documentElement.scrollTop = 0;
    }
    if (document.body) {
      document.body.scrollTop = 0;
      const hasOpenModal = Boolean(document.querySelector('.modal.show, .auth-modal-backdrop'));
      if (!hasOpenModal) {
        if (document.body.style.overflow === 'hidden') {
          document.body.style.overflow = '';
        }
        if (document.body.classList.contains('modal-open')) {
          document.body.classList.remove('modal-open');
          document.body.style.paddingRight = '';
        }
      }
    }
  }, [location.pathname]);

  const handleToggleCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(next));
      } catch {
        // Bỏ qua nếu môi trường chặn localStorage
      }
      return next;
    });
  };

  const breadcrumbItems = useMemo(
    () => resolveAdminBreadcrumb(location.pathname, { hasPerm }),
    [location.pathname, hasPerm]
  );

  return (
    <div className="admin-layout">
      {mobileMenuOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleCollapse}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="main-content">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <div className="page-container">
          {breadcrumbItems.length > 0 && <AdminBreadcrumb items={breadcrumbItems} />}
          <AdminErrorBoundary resetKey={location.pathname}>
            <Outlet />
          </AdminErrorBoundary>
        </div>
      </div>

      <AdminToastHost />
    </div>
  );
}

export default AdminLayout;
