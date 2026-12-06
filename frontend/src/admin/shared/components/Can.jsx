import { usePermission } from '../hooks/usePermission';

/**
 * Component khai báo để ẩn/hiện nút hành động theo mã quyền (FR-UI-04)
 * Ví dụ: <Can perform="tour.create"><button>Tạo Tour</button></Can>
 */
export default function Can({ perform, fallback = null, children }) {
  const { hasPerm } = usePermission();
  if (!hasPerm(perform)) {
    return fallback;
  }
  return children;
}
