import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// Tách tải hoàn toàn 2 phân hệ bằng React.lazy (HIGH-04):
// Khách hàng truy cập /* không tải mã nguồn và CSS của /admin/*
const AdminApp = lazy(() => import('./admin/app/AdminApp'));
const CustomerApp = lazy(() => import('./customer/app/CustomerApp'));

function AppFallback() {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        color: '#64748b',
        fontSize: '15px',
      }}
    >
      Đang tải TourGo...
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<AppFallback />}>
        <Routes>
          <Route path="/admin/*" element={<AdminApp />} />
          <Route path="/*" element={<CustomerApp />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
