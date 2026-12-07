import { Container, Row, Col, Form, Alert } from 'react-bootstrap';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';
import LoadingState from '../../../shared/components/LoadingState';
import PassengerItemForm from '../components/PassengerItemForm';
import CustomerInfoSection from '../components/CustomerInfoSection';
import PaymentMethodSection from '../components/PaymentMethodSection';
import CheckoutSummaryCard from '../components/CheckoutSummaryCard';
import ZaloPayQRModal from '../../payment/components/ZaloPayQRModal';
import useCheckout from '../hooks/useCheckout';
import '../../../styles/checkout.css';

/**
 * CheckoutPage - Trang Đặt Tour & Thanh Toán (1 tour / đơn — Q2)
 */
const CheckoutPage = () => {
  const {
    loading,
    submitting,
    errorMsg,
    setErrorMsg,
    selectedCartItems,
    customerInfo,
    customerErrors,
    handleCustomerInfoChange,
    passengers,
    passengerErrors,
    handlePassengerChange,
    useBookerInfo,
    handleToggleBookerInfo,
    paymentMethod,
    setPaymentMethod,
    paymentType,
    setPaymentType,
    depositEligibility,
    subtotal,
    totalAmount,
    couponCode,
    setCouponCode,
    discount,
    appliedCoupon,
    couponMessage,
    couponError,
    handleApplyCoupon,
    handleRecommendCoupon,
    handleRemoveCoupon,
    handleSubmitOrder,
    showZaloPayModal,
    zaloPayModalData,
    handlePaymentSuccess,
    handleCloseZaloPayModal,
  } = useCheckout();

  if (loading) {
    return (
      <div className="checkout-wrapper">
        <LoadingState message="Đang tải thông tin đặt tour..." minHeight="55vh" />
      </div>
    );
  }

  return (
    <div className="checkout-wrapper">
      <CustomerBreadcrumb
        items={[
          { label: 'Giỏ hàng', to: '/gio-hang' },
          { label: 'Đặt tour & Thanh toán' },
        ]}
      />
      <Container>
        <h1 className="cust-sr-only">Thông tin đặt tour và thanh toán</h1>
        <div className="checkout-steps">
          <div className="checkout-step-item">
            <span className="checkout-step-num">1</span>
            <span>Giỏ hàng</span>
          </div>
          <ChevronRight size={16} className="text-muted" aria-hidden="true" />
          <div className="checkout-step-item active">
            <span className="checkout-step-num">2</span>
            <span>Thông tin đặt tour</span>
          </div>
          <ChevronRight size={16} className="text-muted" aria-hidden="true" />
          <div className="checkout-step-item">
            <span className="checkout-step-num">3</span>
            <span>Hoàn tất đặt</span>
          </div>
        </div>

        {depositEligibility?.canBook === false && (
          <Alert variant="danger" className="mb-4 d-flex align-items-center gap-2">
            <AlertTriangle size={18} className="flex-shrink-0" aria-hidden="true" />
            <span>
              <strong>Không thể đặt tour:</strong> {depositEligibility.reason}
            </span>
          </Alert>
        )}

        {errorMsg && (
          <Alert variant="danger" dismissible onClose={() => setErrorMsg('')}>
            {errorMsg}
          </Alert>
        )}

        <Form onSubmit={handleSubmitOrder}>
          <Row className="gy-4">
            <Col lg={8}>
              <CustomerInfoSection
                customerInfo={customerInfo}
                onChange={handleCustomerInfoChange}
                errors={customerErrors}
              />

              <div className="checkout-card">
                <h2 className="checkout-card-title">
                  2. Thông Tin Khách Đi Tour ({passengers.length} khách)
                </h2>
                <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>
                  Vui lòng cung cấp chính xác thông tin hành khách để làm bảo hiểm du lịch và xác nhận chỗ.
                </p>
                {passengers.map((passenger, idx) => (
                  <PassengerItemForm
                    key={`${passenger.cart_item_id}-${idx}`}
                    index={idx}
                    passenger={passenger}
                    itemTitle={passenger.item_title}
                    useBookerInfo={useBookerInfo}
                    onToggleBookerInfo={handleToggleBookerInfo}
                    onChange={handlePassengerChange}
                    errors={passengerErrors[idx] || {}}
                  />
                ))}
              </div>

              <PaymentMethodSection
                paymentType={paymentType}
                onPaymentTypeChange={setPaymentType}
                paymentMethod={paymentMethod}
                onChange={setPaymentMethod}
                totalAmount={totalAmount}
                depositEligibility={depositEligibility}
              />
            </Col>

            <Col lg={4}>
              <CheckoutSummaryCard
                selectedCartItems={selectedCartItems}
                subtotal={subtotal}
                totalAmount={totalAmount}
                paymentType={paymentType}
                submitting={submitting}
                couponCode={couponCode}
                setCouponCode={setCouponCode}
                discount={discount}
                appliedCoupon={appliedCoupon}
                couponMessage={couponMessage}
                couponError={couponError}
                onApplyCoupon={handleApplyCoupon}
                onRecommendCoupon={handleRecommendCoupon}
                onRemoveCoupon={handleRemoveCoupon}
                canBook={depositEligibility?.canBook !== false}
              />
            </Col>
          </Row>
        </Form>

        {/* Modal quét mã QR ZaloPay */}
        <ZaloPayQRModal
          show={showZaloPayModal}
          onHide={handleCloseZaloPayModal}
          paymentData={zaloPayModalData}
          onPaymentSuccess={handlePaymentSuccess}
        />
      </Container>
    </div>
  );
};

export default CheckoutPage;
