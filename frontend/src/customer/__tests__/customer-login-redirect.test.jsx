import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import LoginForm from '../features/auth/components/LoginForm';
import AuthModal from '../features/auth/components/AuthModal';
import useAuthModal from '../features/auth/hooks/useAuthModal';
import authApi from '../features/auth/api/auth.api';

vi.mock('../features/auth/api/auth.api', () => ({
  default: {
    login: vi.fn(),
  },
}));

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="current-path">{location.pathname}</div>;
}

function renderLoginForm(props = {}) {
  const onLoginSuccess = props.onLoginSuccess || vi.fn();
  const onClose = props.onClose || vi.fn();

  const utils = render(
    <MemoryRouter initialEntries={['/']}>
      <LocationDisplay />
      <Routes>
        <Route
          path="/"
          element={
            <LoginForm
              onSwitchToRegister={vi.fn()}
              onSwitchToForgot={vi.fn()}
              onSwitchToOtp={vi.fn()}
              onLoginSuccess={onLoginSuccess}
              onClose={onClose}
            />
          }
        />
        <Route path="/admin/dashboard" element={<div>Admin Dashboard</div>} />
        <Route path="/admin" element={<div>Admin Index</div>} />
      </Routes>
    </MemoryRouter>
  );

  return { ...utils, onLoginSuccess, onClose };
}

function fillAndSubmit(email, password = 'Admin@123456') {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
}

describe('Customer LoginForm — Auto redirect to Admin for admin/staff accounts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('redirects admin account to /admin/dashboard, saves only tourgo_admin_*, and preserves existing customer session', async () => {
    window.localStorage.setItem('tourgo_customer_token', 'existing-cust-token');
    window.localStorage.setItem('tourgo_customer_user', JSON.stringify({ email: 'khach@tourgo.vn' }));

    const adminUser = {
      _id: 'admin-2',
      email: 'admin2@tourgo.com',
      role: { code: 'admin', name: 'Quản trị viên' },
      can_access_admin: true,
    };
    authApi.login.mockResolvedValue({
      data: { token: 'admin-jwt-token', user: adminUser },
    });

    const { onLoginSuccess, onClose } = renderLoginForm();
    fillAndSubmit('admin2@tourgo.com');

    await waitFor(() => {
      expect(screen.getByTestId('current-path')).toHaveTextContent('/admin/dashboard');
    });

    expect(window.localStorage.getItem('tourgo_admin_token')).toBe('admin-jwt-token');
    expect(JSON.parse(window.localStorage.getItem('tourgo_admin_user')).email).toBe('admin2@tourgo.com');
    expect(window.localStorage.getItem('tourgo_customer_token')).toBe('existing-cust-token');
    expect(JSON.parse(window.localStorage.getItem('tourgo_customer_user')).email).toBe('khach@tourgo.vn');
    expect(onLoginSuccess).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('redirects staff account with admin access to /admin and isolates admin token', async () => {
    const staffUser = {
      _id: 'staff-1',
      email: 'staff@tourgo.vn',
      role: { code: 'staff', name: 'Nhân viên' },
      department: { _id: 'dept-1', code: 'product' },
      can_access_admin: true,
    };
    authApi.login.mockResolvedValue({
      data: { token: 'staff-jwt-token', user: staffUser },
    });

    const { onLoginSuccess, onClose } = renderLoginForm();
    fillAndSubmit('staff@tourgo.vn');

    await waitFor(() => {
      expect(screen.getByTestId('current-path')).toHaveTextContent('/admin');
    });

    expect(window.localStorage.getItem('tourgo_admin_token')).toBe('staff-jwt-token');
    expect(window.localStorage.getItem('tourgo_customer_token')).toBeNull();
    expect(onLoginSuccess).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps customer account on customer page and writes only tourgo_customer_*', async () => {
    const customerUser = {
      _id: 'cust-1',
      email: 'khach@tourgo.vn',
      role: { code: 'customer', name: 'Khách hàng' },
      can_access_admin: false,
    };
    authApi.login.mockResolvedValue({
      data: { token: 'cust-jwt-token', user: customerUser },
    });

    const { onLoginSuccess, onClose } = renderLoginForm();
    fillAndSubmit('khach@tourgo.vn', 'Customer@123');

    await waitFor(() => {
      expect(onLoginSuccess).toHaveBeenCalledTimes(1);
    });

    expect(screen.getByTestId('current-path')).toHaveTextContent('/');
    expect(window.localStorage.getItem('tourgo_customer_token')).toBe('cust-jwt-token');
    expect(window.localStorage.getItem('tourgo_admin_token')).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

function AuthModalHarness() {
  const { isOpen, currentView, sharedEmail, openModal, closeModal, switchView } = useAuthModal();
  return (
    <div>
      <button type="button" onClick={() => openModal('login')}>
        Mở đăng nhập
      </button>
      <AuthModal
        isOpen={isOpen}
        currentView={currentView}
        sharedEmail={sharedEmail}
        onClose={closeModal}
        onSwitchView={switchView}
        onLoginSuccess={vi.fn()}
      />
    </div>
  );
}

describe('useAuthModal + AuthModal — giải phóng document.body.style.overflow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    document.body.style.overflow = '';
  });

  it('khóa cuộn khi mở modal và khôi phục hoàn toàn khi bấm đóng', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthModalHarness />
      </MemoryRouter>
    );

    expect(document.body.style.overflow).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'Mở đăng nhập' }));
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(document.body.style.overflow).toBe('');
  });

  it('khôi phục cuộn body khi đăng nhập Admin từ AuthModal và chuyển sang /admin/dashboard', async () => {
    authApi.login.mockResolvedValue({
      data: {
        token: 'admin-jwt-token',
        user: {
          _id: 'admin-2',
          email: 'admin2@tourgo.com',
          role: { code: 'admin', name: 'Quản trị viên' },
          can_access_admin: true,
        },
      },
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <LocationDisplay />
        <Routes>
          <Route path="/" element={<AuthModalHarness />} />
          <Route path="/admin/dashboard" element={<div>Admin Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Mở đăng nhập' }));
    expect(document.body.style.overflow).toBe('hidden');

    fillAndSubmit('admin2@tourgo.com');

    await waitFor(() => {
      expect(screen.getByTestId('current-path')).toHaveTextContent('/admin/dashboard');
    });

    expect(document.body.style.overflow).toBe('');
  });
});
