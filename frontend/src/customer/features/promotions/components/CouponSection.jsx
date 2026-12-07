import { useState, useEffect, useCallback } from 'react';
import { Row, Col, Alert, Button } from 'react-bootstrap';
import { Ticket, Flame, Zap, Clock, CheckCircle2, Tag, ArrowDown } from 'lucide-react';
import CouponCard from './CouponCard';
import { getPublicCoupons } from '../api/promotions.api';
import StatusBadge from '../../../shared/components/StatusBadge';
import LoadingState from '../../../shared/components/LoadingState';
import EmptyState from '../../../shared/components/EmptyState';
import ErrorState from '../../../shared/components/ErrorState';

/**
 * CouponSection Component - Khối hiển thị danh sách các Mã Giảm Giá trên Trang Ưu Đãi
 */
const CouponSection = ({ onSelectCoupon }) => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterType, setFilterType] = useState('ALL');
  const [copiedCode, setCopiedCode] = useState('');

  // Tải danh sách coupon đang hoạt động
  const fetchCoupons = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getPublicCoupons();
      setCoupons(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Lỗi tải danh sách coupon:', err);
      setError('Không thể tải danh sách mã giảm giá. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  // Xử lý thông báo sao chép
  const handleCopied = (code) => {
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 4000);
  };

  // Xử lý khi nhấn dùng ngay
  const handleUseNow = (code) => {
    if (onSelectCoupon) {
      onSelectCoupon(code);
    } else {
      const tourSection = document.getElementById('promotion-tours-section');
      if (tourSection) {
        tourSection.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  // Lọc coupon theo tiêu chí
  const filteredCoupons = coupons.filter((coupon) => {
    if (filterType === 'NO_MIN') {
      return !coupon.min_order_amount || coupon.min_order_amount === 0;
    }
    if (filterType === 'HIGH_DISCOUNT') {
      return (coupon.discount_percent || 0) >= 15;
    }
    if (filterType === 'EXPIRING_SOON') {
      if (!coupon.end_at) return false;
      const end = new Date(coupon.end_at);
      const now = new Date();
      const diffDays = (end - now) / (1000 * 60 * 60 * 24);
      return diffDays >= 0 && diffDays <= 7;
    }
    return true;
  });

  return (
    <section className="mb-5 pb-2">
      {/* Tiêu đề Section */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-4 gap-3">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
            <Ticket size={22} color="var(--cust-primary)" aria-hidden="true" />
            <h2 className="fw-bold mb-0" style={{ fontSize: '1.5rem', color: 'var(--cust-text)' }}>
              Kho mã giảm giá đặc quyền
            </h2>
            <StatusBadge tone="primary">
              {coupons.length} mã ưu đãi
            </StatusBadge>
          </div>
          <p className="text-muted mb-0" style={{ fontSize: '0.875rem' }}>
            Lấy mã ngay để nhận ưu đãi trực tiếp khi thanh toán các tour du lịch
          </p>
        </div>

        {/* Bộ lọc loại Coupon */}
        <div className="d-flex flex-wrap gap-2">
          <Button
            variant={filterType === 'ALL' ? 'primary' : 'outline-secondary'}
            size="sm"
            className="fw-semibold"
            onClick={() => setFilterType('ALL')}
          >
            Tất cả ({coupons.length})
          </Button>
          <Button
            variant={filterType === 'HIGH_DISCOUNT' ? 'primary' : 'outline-secondary'}
            size="sm"
            className="fw-semibold d-inline-flex align-items-center gap-1"
            onClick={() => setFilterType('HIGH_DISCOUNT')}
          >
            <Flame size={14} aria-hidden="true" />
            <span>Giảm từ 15%</span>
          </Button>
          <Button
            variant={filterType === 'NO_MIN' ? 'primary' : 'outline-secondary'}
            size="sm"
            className="fw-semibold d-inline-flex align-items-center gap-1"
            onClick={() => setFilterType('NO_MIN')}
          >
            <Zap size={14} aria-hidden="true" />
            <span>Không giới hạn đơn</span>
          </Button>
          <Button
            variant={filterType === 'EXPIRING_SOON' ? 'primary' : 'outline-secondary'}
            size="sm"
            className="fw-semibold d-inline-flex align-items-center gap-1"
            onClick={() => setFilterType('EXPIRING_SOON')}
          >
            <Clock size={14} aria-hidden="true" />
            <span>Sắp hết hạn</span>
          </Button>
        </div>
      </div>

      {/* Thông báo sao chép mã thành công */}
      {copiedCode && (
        <Alert
          variant="success"
          className="d-flex flex-wrap align-items-center justify-content-between gap-2 py-2 px-3 shadow-sm mb-4"
          style={{ borderRadius: 'var(--cust-radius-sm)', borderLeft: '4px solid var(--cust-success)' }}
        >
          <div className="d-flex align-items-center gap-2">
            <CheckCircle2 size={18} color="var(--cust-success)" aria-hidden="true" />
            <span>
              <strong>Đã sao chép mã &quot;{copiedCode}&quot;.</strong> Bạn có thể dán mã tại bước đặt tour.
            </span>
          </div>
          <Button
            variant="outline-success"
            size="sm"
            className="fw-semibold d-inline-flex align-items-center gap-1"
            onClick={() => handleUseNow(copiedCode)}
          >
            <span>Chọn tour ngay</span>
            <ArrowDown size={14} aria-hidden="true" />
          </Button>
        </Alert>
      )}

      {/* Trạng thái tải dữ liệu / Lỗi / Danh sách */}
      {loading ? (
        <LoadingState compact message="Đang tải kho mã giảm giá..." />
      ) : error ? (
        <ErrorState title="Không thể tải mã giảm giá" message={error} onRetry={fetchCoupons} />
      ) : filteredCoupons.length > 0 ? (
        <Row className="gy-4">
          {filteredCoupons.map((coupon) => (
            <Col key={coupon._id || coupon.code} lg={4} md={6} xs={12}>
              <CouponCard
                coupon={coupon}
                onCopied={handleCopied}
                onUseNow={handleUseNow}
              />
            </Col>
          ))}
        </Row>
      ) : (
        <EmptyState
          icon={<Tag size={36} />}
          title="Chưa có mã giảm giá trong danh mục này"
          description='Bạn hãy chuyển sang xem "Tất cả" hoặc quay lại sau để nhận thêm ưu đãi.'
          actionLabel="Xem tất cả mã"
          onAction={() => setFilterType('ALL')}
          actionVariant="secondary"
        />
      )}
    </section>
  );
};

export default CouponSection;
