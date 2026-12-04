import { NavLink } from 'react-router-dom';
import {
  Compass,
  Map,
  Grid,
  ShoppingBag,
  Ticket,
  Settings,
  Users,
  UserCheck,
  UserCog,
  Building2,
  ClipboardList,
  FileText,
  Inbox,
  Navigation,
  Camera,
  Sparkles,
  Image,
  MapPin,
  MessageSquare,
  Flag,
} from 'lucide-react';
import { usePermission } from '../auth/usePermission';
import { SIDEBAR_MENU_ITEMS } from '../config/routePermissions';

const ICON_MAP = {
  Compass,
  Map,
  Grid,
  ShoppingBag,
  Ticket,
  Settings,
  Users,
  UserCheck,
  UserCog,
  Building2,
  ClipboardList,
  FileText,
  Inbox,
  Navigation,
  Camera,
  Sparkles,
  Image,
  MapPin,
  MessageSquare,
  Flag,
};
import { Compass, Map, Grid, ShoppingBag, Ticket, Settings as SettingsIcon, Users as UsersIcon, ShieldCheck, FileText, Inbox, Navigation, Camera, Sparkles, Image, MapPin, MessageSquare, HelpCircle } from 'lucide-react';

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user')) || {};
  } catch {
    return {};
  }
}

function Sidebar() {
  const { hasPerm } = usePermission();

  const visibleItems = SIDEBAR_MENU_ITEMS.filter((item) => hasPerm(item.required));

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <Compass size={28} color="var(--primary-color)" />
        <span>TourBooking</span>
      </div>
      <nav className="sidebar-menu">
        {visibleItems.map((item) => {
          const IconComponent = ICON_MAP[item.icon] || FileText;
          return (
        {hasPerm(['tour.view', 'tour.create', 'tour.update']) && (
          <NavLink 
            to="/admin/tours" 
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <Map size={20} />
            <span>Quản lý Tour</span>
          </NavLink>
        )}

        {hasPerm('category.manage') && (
          <NavLink 
            to="/admin/categories" 
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <Grid size={20} />
            <span>Quản lý Danh mục</span>
          </NavLink>
        )}

        {hasPerm(['article.view', 'article.create', 'article.update']) && (
          <NavLink 
            to="/admin/articles" 
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <FileText size={20} />
            <span>Quản lý Tin tức</span>
          </NavLink>
        )}

        {hasPerm('article.review') && (
          <NavLink 
            to="/admin/articles/review-queue" 
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <Inbox size={20} />
            <span>Hàng đợi duyệt bài</span>
          </NavLink>
        )}

        {hasPerm('article_category.manage') && (
          <NavLink 
            to="/admin/article-categories" 
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <Grid size={20} />
            <span>Danh mục Tin tức</span>
          </NavLink>
        )}

        {hasPerm(['booking.view', 'booking.manage']) && (
          <NavLink 
            to="/admin/orders" 
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <ShoppingBag size={20} />
            <span>Quản lý Đơn hàng</span>
          </NavLink>
        )}

        {(isAdmin || isStaff) && (
          <NavLink 
            to="/admin/reviews" 
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <MessageSquare size={20} />
            <span>Quản lý Đánh giá</span>
          </NavLink>
        )}

        {(isAdmin || hasPerm(['journey.admin', 'journey.assign_guide'])) && (
          <NavLink 
            to="/admin/journeys" 
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <Navigation size={20} />
            <span>Giám sát Hành trình</span>
          </NavLink>
        )}

        {(isStaff || hasPerm(['journey.view', 'journey.manage'])) && (
          <NavLink 
            to="/admin/my-journeys" 
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <Compass size={20} />
            <span>Hành trình phụ trách</span>
          </NavLink>
        )}

        {(isAdmin || isStaff || hasPerm(['souvenir.album.view', 'souvenir.card.view'])) && (
          <NavLink 
            to="/admin/souvenirs" 
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <Camera size={20} />
            <span>Thiệp & Album kỷ niệm</span>
          </NavLink>
        )}

        {(isAdmin || hasPerm('souvenir.card.review')) && (
          <NavLink 
            to="/admin/souvenirs/review-queue" 
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <Sparkles size={20} />
            <span>Hộp duyệt Thiệp</span>
          </NavLink>
        )}

        {hasPerm(['coupon.view', 'coupon.manage']) && (
          <NavLink 
            to="/admin/coupons" 
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <Ticket size={20} />
            <span>Quản lý Coupon</span>
          </NavLink>
        )}

        {hasPerm(['user.view', 'user.manage']) && (
          <NavLink 
            to="/admin/users" 
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <UsersIcon size={20} />
            <span>Quản lý Tài khoản</span>
          </NavLink>
        )}

        {hasPerm('role.manage') && (
          <NavLink 
            to="/admin/roles" 
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <ShieldCheck size={20} />
            <span>Vai trò & Phân quyền</span>
          </NavLink>
        )}

        {hasPerm('audit.view') && (
          <NavLink 
            to="/admin/audit-logs" 
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <FileText size={20} />
            <span>Nhật ký hệ thống</span>
          </NavLink>
        )}

        {(isAdmin || isStaff) && (
          <NavLink
            to="/admin/support"
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <HelpCircle size={20} />
            <span>Trang thông tin & Hỗ trợ</span>
          </NavLink>
        )}

        {hasPerm('settings.manage') && (
          <>
            <NavLink
              to="/admin/homepage/banners"
              className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            >
              <Image size={20} />
              <span>Banner Trang Chủ</span>
            </NavLink>
            <NavLink
              key={item.key}
              to={item.to}
              className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            >
              <IconComponent size={20} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}

export default Sidebar;
