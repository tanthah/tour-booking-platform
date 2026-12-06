import { NavLink } from 'react-router-dom';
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
} from 'lucide-react';
import { usePermission } from '../shared/hooks/usePermission';
import { SIDEBAR_MENU_ITEMS } from '../shared/constants/routePermissions';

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
};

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
