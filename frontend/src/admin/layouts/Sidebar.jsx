import { useState, useMemo } from 'react';
import { NavLink, useLocation, matchPath } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  Map,
  Grid,
  ShoppingBag,
  CreditCard,
  RotateCcw,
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
  HelpCircle,
  Mail,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { usePermission } from '../shared/hooks/usePermission';
import { SIDEBAR_MENU_ITEMS } from '../shared/constants/routePermissions';
import { NAV_GROUPS, NAV_GROUPS_STORAGE_KEY } from '../shared/constants/navGroups';
import { ADMIN_BREADCRUMB_RULES } from '../shared/constants/breadcrumbs.config';

const ICON_MAP = {
  LayoutDashboard,
  Compass,
  Map,
  Grid,
  ShoppingBag,
  CreditCard,
  RotateCcw,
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
  HelpCircle,
  Mail,
};

function readStoredGroupState() {
  try {
    const raw = window.localStorage.getItem(NAV_GROUPS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStoredGroupState(state) {
  try {
    window.localStorage.setItem(NAV_GROUPS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Bỏ qua nếu môi trường chặn localStorage
  }
}

function resolveActiveGroupKey(pathname, visibleItems) {
  if (!pathname) return null;

  // Ưu tiên khớp đường dẫn dài hơn trước (/souvenirs/review-queue trước /souvenirs)
  const sorted = [...visibleItems].sort((a, b) => b.to.length - a.to.length);
  for (const item of sorted) {
    if (pathname === item.to || pathname.startsWith(`${item.to}/`)) {
      return item.group ?? 'system';
    }
  }

  for (const rule of ADMIN_BREADCRUMB_RULES) {
    if (matchPath({ path: rule.pattern, end: true }, pathname)) {
      return rule.group;
    }
  }

  return null;
}

function Sidebar({ collapsed = false, onToggleCollapse, mobileOpen = false, onCloseMobile }) {
  const { hasPerm } = usePermission();
  const location = useLocation();
  const [groupOpenMap, setGroupOpenMap] = useState(() => readStoredGroupState());
  const isCompact = collapsed && !mobileOpen;

  const visibleItems = useMemo(
    () => SIDEBAR_MENU_ITEMS.filter((item) => hasPerm(item.required)),
    [hasPerm]
  );

  const groups = useMemo(
    () =>
      NAV_GROUPS.map((group) => ({
        ...group,
        items: visibleItems.filter((item) => (item.group ?? 'system') === group.key),
      })).filter((group) => group.items.length > 0),
    [visibleItems]
  );

  const activeGroupKey = useMemo(
    () => resolveActiveGroupKey(location.pathname, visibleItems),
    [location.pathname, visibleItems]
  );

  const toggleGroup = (groupKey) => {
    setGroupOpenMap((prev) => {
      const currentlyOpen = prev[groupKey] !== false;
      const next = { ...prev, [groupKey]: !currentlyOpen };
      writeStoredGroupState(next);
      return next;
    });
  };

  const handleLinkClick = () => {
    if (mobileOpen && onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <aside
      className={`sidebar ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-mobile-open' : ''}`.trim()}
      aria-label="Thanh điều hướng quản trị"
    >
      <div className="sidebar-header">
        {(!isCompact || !onToggleCollapse) && (
          <div className="sidebar-brand">
            <Compass size={24} className="sidebar-brand-icon" aria-hidden="true" />
            {!isCompact && <span className="sidebar-brand-text">TourGo</span>}
          </div>
        )}
        {onToggleCollapse && !mobileOpen && (
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            title={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
            aria-label={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
          >
            {collapsed ? (
              <PanelLeftOpen size={18} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={18} aria-hidden="true" />
            )}
          </button>
        )}
        {mobileOpen && (
          <button
            type="button"
            className="sidebar-mobile-close"
            onClick={onCloseMobile}
            aria-label="Đóng menu điều hướng"
            title="Đóng menu"
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      <nav className="sidebar-menu" aria-label="Điều hướng quản trị">
        {groups.map((group, groupIdx) => {
          const GroupIcon = group.icon;
          const isActiveGroup = group.key === activeGroupKey;
          const isExpanded =
            group.standalone || isCompact || isActiveGroup || groupOpenMap[group.key] !== false;

          if (group.standalone) {
            return (
              <div key={group.key} className="sidebar-group sidebar-group--standalone">
                {group.items.map((item) => {
                  const IconComponent = ICON_MAP[item.icon] || FileText;
                  return (
                    <NavLink
                      key={item.key}
                      to={item.to}
                      end={Boolean(item.end)}
                      onClick={handleLinkClick}
                      title={isCompact ? item.label : undefined}
                      aria-label={isCompact ? item.label : undefined}
                      className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
                    >
                      <IconComponent size={18} aria-hidden="true" />
                      {!isCompact && <span className="menu-item-label">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            );
          }

          return (
            <div
              key={group.key}
              className={`sidebar-group ${isActiveGroup ? 'is-active-group' : ''}`.trim()}
              data-group-key={group.key}
            >
              {isCompact ? (
                groupIdx > 0 && <div className="sidebar-group-divider" aria-hidden="true" />
              ) : (
                <button
                  type="button"
                  className="sidebar-group-header"
                  onClick={() => toggleGroup(group.key)}
                  aria-expanded={isExpanded}
                >
                  <span className="sidebar-group-title">
                    {GroupIcon && (
                      <GroupIcon size={15} className="sidebar-group-icon" aria-hidden="true" />
                    )}
                    <span>{group.label}</span>
                  </span>
                  <span className="sidebar-group-chevron" aria-hidden="true">
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </span>
                </button>
              )}

              {isExpanded && (
                <div className="sidebar-group-items">
                  {group.items.map((item) => {
                    const IconComponent = ICON_MAP[item.icon] || FileText;
                    return (
                      <NavLink
                        key={item.key}
                        to={item.to}
                        end={Boolean(item.end)}
                        onClick={handleLinkClick}
                        title={isCompact ? `${group.label}: ${item.label}` : undefined}
                        aria-label={isCompact ? item.label : undefined}
                        className={({ isActive }) =>
                          `menu-item menu-item--nested ${isActive ? 'active' : ''}`
                        }
                      >
                        <IconComponent size={18} aria-hidden="true" />
                        {!isCompact && <span className="menu-item-label">{item.label}</span>}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}

export default Sidebar;
