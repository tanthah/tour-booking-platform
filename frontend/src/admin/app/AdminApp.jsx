import { AdminAuthProvider } from './providers';
import AdminRouter from './router';
import '../styles/index.css';

/**
 * Root Component của phân hệ Quản trị (tải lười qua React.lazy tại src/App.jsx).
 * CSS `admin/styles/index.css` chỉ được nạp khi truy cập `/admin/*` (HIGH-04).
 */
export default function AdminApp() {
  return (
    <div className="admin-root">
      <AdminAuthProvider>
        <AdminRouter />
      </AdminAuthProvider>
    </div>
  );
}
