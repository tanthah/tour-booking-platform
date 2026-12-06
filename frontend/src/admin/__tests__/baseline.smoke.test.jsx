import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  LayoutDashboard,
  Map,
  ShoppingCart,
  Wallet,
  Route,
  Newspaper,
  Users,
  Settings,
} from 'lucide-react';
import {
  SIDEBAR_MENU_ITEMS,
  getFirstAllowedAdminRoute,
} from '../shared/constants/routePermissions';
import { PERMISSIONS } from '../shared/constants/permission-keys';
import Can from '../shared/components/Can';
import { AuthContext } from '../app/providers';

function renderWithAuth(ui, user) {
  const value = {
    user,
    loading: false,
    permissionNotice: null,
    dismissNotice: vi.fn(),
    refreshAuth: vi.fn(),
    updateLocalUser: vi.fn(),
    logout: vi.fn(),
  };
  return render(<AuthContext.Provider value={value}>{ui}</AuthContext.Provider>);
}

describe('Admin Đợt 0 — Baseline smoke checks', () => {
  it('SIDEBAR_MENU_ITEMS has 25 unique entries with valid keys, routes, icons, and permissions', () => {
    expect(SIDEBAR_MENU_ITEMS).toHaveLength(25);
    const keys = new Set();
    for (const item of SIDEBAR_MENU_ITEMS) {
      expect(item.key).toBeTruthy();
      expect(keys.has(item.key)).toBe(false);
      keys.add(item.key);
      expect(item.label).toBeTruthy();
      expect(item.to.startsWith('/admin/')).toBe(true);
      expect(item.icon).toBeTruthy();
      expect(item.required).toBeTruthy();
    }
  });

  it('getFirstAllowedAdminRoute routes admin, 0-perm staff, and partial-perm staff accurately', () => {
    expect(getFirstAllowedAdminRoute(() => false, true)).toBe('/admin/dashboard');
    expect(getFirstAllowedAdminRoute(() => false, false)).toBe('/admin/no-permission');
    expect(
      getFirstAllowedAdminRoute((req) => {
        const list = Array.isArray(req) ? req : [req];
        return list.includes(PERMISSIONS.PAYMENT_VIEW);
      }, false)
    ).toBe('/admin/payments');
  });

  it('all 8 planned lucide-react group icons render cleanly', () => {
    const icons = [
      LayoutDashboard,
      Map,
      ShoppingCart,
      Wallet,
      Route,
      Newspaper,
      Users,
      Settings,
    ];
    const { container } = render(
      <div>
        {icons.map((Icon, idx) => (
          <Icon key={idx} size={18} />
        ))}
      </div>
    );
    expect(container.querySelectorAll('svg')).toHaveLength(8);
  });

  it('Can component renders children only when user has required permission', () => {
    const staffUser = {
      role: { code: 'staff' },
      department: { code: 'product', name: 'Sản phẩm Tour' },
      permissions: [PERMISSIONS.TOUR_CREATE],
    };

    renderWithAuth(
      <>
        <Can perform={PERMISSIONS.TOUR_CREATE}>
          <button type="button">Tạo Tour</button>
        </Can>
        <Can perform={PERMISSIONS.SETTINGS_MANAGE} fallback={<span>Bị ẩn</span>}>
          <button type="button">Cài đặt</button>
        </Can>
      </>,
      staffUser
    );

    expect(screen.getByRole('button', { name: 'Tạo Tour' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cài đặt' })).not.toBeInTheDocument();
    expect(screen.getByText('Bị ẩn')).toBeInTheDocument();
  });
});
