import { useState, useEffect } from 'react';
import { Container, Row, Col, Card, ToastContainer, Toast } from 'react-bootstrap';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  CUSTOMER_STORAGE_KEYS,
  setCustomerUser,
  clearCustomerSession,
} from '../../../shared/constants/storageKeys';
import profileApi from '../api/profile.api';
import AvatarUploader from '../components/AvatarUploader';
import ProfileTabsNav from '../components/ProfileTabsNav';
import ProfileForm from '../components/ProfileForm';
import ChangePasswordPage from './ChangePasswordPage';
import UserOrdersList from '../../../modules/order/components/UserOrdersList';
import MySouvenirCardsList from '../../album/components/MySouvenirCardsList';
import MyJourneys from '../../journey/pages/MyJourneys';
import UserNotificationsList from '../../notifications/components/UserNotificationsList';
import { useNotification } from '../../notifications/hooks/useNotification';
import UserWishlistList from '../../wishlist/components/UserWishlistList';
import authApi from '../../auth/api/auth.api';
import '../../../styles/tour.css';

const VALID_TABS = ['profile', 'password', 'orders', 'journeys', 'souvenirs', 'wishlist', 'notifications'];

const buildFormState = (u) => ({
  full_name: u?.full_name || '',
  phone: u?.phone || '',
  date_of_birth: u?.date_of_birth ? new Date(u.date_of_birth).toISOString().split('T')[0] : '',
  address: u?.address || '',
  gender: u?.gender || '',
  id_number: u?.id_number || '',
});

export default function ProfilePage({ user, setUser }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { unreadCount } = useNotification();

  const getInitialTab = () => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl && VALID_TABS.includes(tabFromUrl)) return tabFromUrl;
    if (location.state?.tab && VALID_TABS.includes(location.state.tab)) return location.state.tab;
    const savedTab = localStorage.getItem(CUSTOMER_STORAGE_KEYS.PROFILE_TAB);
    if (savedTab && VALID_TABS.includes(savedTab)) return savedTab;
    return 'profile';
  };

  const [activeTab, setActiveTab] = useState(getInitialTab);
  const [loading, setLoading] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', variant: 'success' });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [formData, setFormData] = useState(() => buildFormState(user));

  const showToast = (message, variant = 'success') => {
    setToast({ show: true, message, variant });
  };

  const handleTabSelect = (tabKey) => {
    if (!tabKey || !VALID_TABS.includes(tabKey)) return;
    setActiveTab(tabKey);
    setSearchParams({ tab: tabKey }, { replace: true });
    localStorage.setItem(CUSTOMER_STORAGE_KEYS.PROFILE_TAB, tabKey);
  };

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl && tabFromUrl !== activeTab && VALID_TABS.includes(tabFromUrl)) {
      setActiveTab(tabFromUrl);
      localStorage.setItem(CUSTOMER_STORAGE_KEYS.PROFILE_TAB, tabFromUrl);
    } else if (location.state?.tab && location.state.tab !== activeTab && VALID_TABS.includes(location.state.tab)) {
      setActiveTab(location.state.tab);
      setSearchParams({ tab: location.state.tab }, { replace: true });
      localStorage.setItem(CUSTOMER_STORAGE_KEYS.PROFILE_TAB, location.state.tab);
    }
  }, [searchParams, location.state, activeTab, setSearchParams]);

  useEffect(() => {
    if (!searchParams.get('tab')) {
      setSearchParams({ tab: activeTab }, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const fetchFreshProfile = async () => {
      try {
        const res = await profileApi.getProfile();
        const freshUser = res?.data || res;
        if (freshUser?.email) {
          setUser(freshUser);
          setCustomerUser(freshUser);
          setFormData(buildFormState(freshUser));
        }
      } catch (err) {
        console.error('Lỗi tải thông tin cá nhân:', err);
      }
    };
    fetchFreshProfile();
  }, [setUser]);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleUpdateProfile = async () => {
    setLoading(true);
    try {
      const res = await profileApi.updateProfile(formData);
      const updatedUser = res?.data || res;
      if (updatedUser) {
        const merged = { ...user, ...updatedUser };
        setUser(merged);
        setCustomerUser(merged);
      }
      showToast('Cập nhật thông tin cá nhân thành công!', 'success');
    } catch (err) {
      const detail =
        Array.isArray(err?.errors) && err.errors.length > 0
          ? err.errors.map((e) => e.message).join('. ')
          : err?.message || 'Cập nhật thất bại. Vui lòng thử lại.';
      showToast(detail, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAvatar = (file) => {
    if (!file.type.startsWith('image/')) {
      showToast('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WEBP).', 'danger');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Kích thước ảnh không được vượt quá 5MB.', 'danger');
      return;
    }
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleConfirmAvatarUpload = async () => {
    if (!avatarFile) return;
    setAvatarLoading(true);
    try {
      const res = await profileApi.updateAvatar(avatarFile);
      const updatedUser = res?.data || res;
      if (updatedUser) {
        const merged = { ...user, ...updatedUser };
        setUser(merged);
        setCustomerUser(merged);
      }
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
      setAvatarFile(null);
      setAvatarPreview(null);
      showToast('Cập nhật ảnh đại diện thành công!', 'success');
    } catch (err) {
      showToast(err?.message || 'Tải ảnh đại diện thất bại.', 'danger');
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleCancelAvatar = () => {
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(null);
    setAvatarPreview(null);
  };

  const handleLogout = async () => {
    await authApi.logout();
    clearCustomerSession();
    setUser(null);
    navigate('/');
  };

  return (
    <div style={{ backgroundColor: '#f8fafc', minHeight: '85vh', padding: '40px 0' }}>
      <ToastContainer position="top-end" className="p-3" style={{ zIndex: 9999 }}>
        <Toast
          show={toast.show}
          onClose={() => setToast((prev) => ({ ...prev, show: false }))}
          delay={3500}
          autohide
          bg={toast.variant}
        >
          <Toast.Body className="text-white fw-medium">{toast.message}</Toast.Body>
        </Toast>
      </ToastContainer>

      <Container>
        <Row className="g-4">
          <Col lg={3}>
            <Card className="border-0 shadow-sm" style={{ borderRadius: '14px' }}>
              <Card.Body className="p-4">
                <AvatarUploader
                  user={user}
                  avatarPreview={avatarPreview}
                  hasPendingFile={Boolean(avatarFile)}
                  uploading={avatarLoading}
                  onSelectFile={handleSelectAvatar}
                  onConfirmUpload={handleConfirmAvatarUpload}
                  onCancelUpload={handleCancelAvatar}
                />
                <ProfileTabsNav
                  activeTab={activeTab}
                  unreadCount={unreadCount}
                  onSelectTab={handleTabSelect}
                  onLogout={handleLogout}
                />
              </Card.Body>
            </Card>
          </Col>

          <Col lg={9}>
            <Card className="border-0 shadow-sm" style={{ borderRadius: '14px', minHeight: '500px' }}>
              <Card.Body className="p-4 p-md-5">
                {activeTab === 'profile' && (
                  <ProfileForm
                    email={user?.email}
                    formData={formData}
                    loading={loading}
                    onChange={handleInputChange}
                    onSubmit={handleUpdateProfile}
                  />
                )}
                {activeTab === 'password' && <ChangePasswordPage />}
                {activeTab === 'orders' && <UserOrdersList />}
                {activeTab === 'notifications' && <UserNotificationsList />}
                {activeTab === 'journeys' && <MyJourneys embedded />}
                {activeTab === 'souvenirs' && <MySouvenirCardsList />}
                {activeTab === 'wishlist' && <UserWishlistList />}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
}
