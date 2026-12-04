import { useState } from 'react';
import { Container, Row, Col, Form, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ArrowUp, Mail, MapPin, Phone } from 'lucide-react';
import Logo from '../components/common/Logo';
import '../assets/styles/footer.css';

/**
 * Footer Component - Chân trang thương hiệu TourGo (Nền xanh đậm hiện đại)
 */
const Footer = ({ settings }) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      alert('Vui lòng nhập địa chỉ email hợp lệ!');
      return;
    }
    setSubscribed(true);
    setEmail('');
    setTimeout(() => setSubscribed(false), 4000);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="footer-wrapper">
      <Container>
        <Row className="gy-4">
          {/* Cột 1: Thương hiệu & Mạng xã hội */}
          <Col lg={2} md={6} xs={12}>
            <div className="footer-brand-block">
              <Link to="/" className="text-decoration-none d-inline-block mb-2">
                <Logo height={44} logoUrl={settings?.logo_url} lightText />
              </Link>
              <p className="footer-tagline">
                Khám phá thế giới – Kết nối hành trình
              </p>
              <div className="d-flex gap-2 align-items-center mt-3">
                <a
                  href={settings?.facebook_url || 'https://facebook.com'}
                  target="_blank"
                  rel="noreferrer"
                  className="footer-social-icon"
                  aria-label="Facebook"
                >
                  <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M22.675 0h-21.35C.597 0 0 .597 0 1.326v21.348C0 23.403.597 24 1.326 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.597 1.323-1.326V1.326C24 .597 23.403 0 22.675 0z" />
                  </svg>
                </a>
                <a
                  href={settings?.youtube_url || 'https://youtube.com'}
                  target="_blank"
                  rel="noreferrer"
                  className="footer-social-icon"
                  aria-label="YouTube"
                >
                  <svg width="17" height="17" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </a>
                <a
                  href={settings?.instagram_url || 'https://instagram.com'}
                  target="_blank"
                  rel="noreferrer"
                  className="footer-social-icon"
                  aria-label="Instagram"
                >
                  <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </a>
                <a
                  href="https://twitter.com"
                  target="_blank"
                  rel="noreferrer"
                  className="footer-social-icon"
                  aria-label="Twitter"
                >
                  <svg width="15" height="15" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
              </div>
            </div>
          </Col>

          {/* Cột 2: Thông tin liên hệ */}
          <Col lg={3} md={6} xs={12}>
            <h4 className="footer-col-title">Thông tin liên hệ</h4>
            <ul className="footer-info-list">
              <li>
                <Phone size={15} />
                <a href={`tel:${settings?.phone || '0867208239'}`}>
                  {settings?.phone || '0867.208.239'}
                </a>
              </li>
              <li>
                <Mail size={15} />
                <a href={`mailto:${settings?.email || 'support@tourgo.vn'}`}>
                  {settings?.email || 'support@tourgo.vn'}
                </a>
              </li>
              <li>
                <MapPin size={15} />
                <span>{settings?.address || 'Số 123 Nguyễn Văn Cừ, Long Biên, Hà Nội'}</span>
              </li>
            </ul>
          </Col>

          {/* Cột 3: Về TourGo */}
          <Col lg={2} md={3} xs={6}>
            <h4 className="footer-col-title">Về TourGo</h4>
            <ul className="footer-links-list">
              <li><Link to="/gioi-thieu">Giới thiệu</Link></li>
              <li><Link to="/dieu-khoan">Điều khoản sử dụng</Link></li>
              <li><Link to="/chinh-sach-bao-mat">Chính sách bảo mật</Link></li>
              <li><Link to="/cau-hoi-thuong-gap">Câu hỏi thường gặp</Link></li>
            </ul>
          </Col>

          {/* Cột 4: Hỗ trợ khách hàng */}
          <Col lg={2} md={3} xs={6}>
            <h4 className="footer-col-title">Hỗ trợ khách hàng</h4>
            <ul className="footer-links-list">
              <li><Link to="/ho-tro?tab=booking">Hướng dẫn đặt tour</Link></li>
              <li><Link to="/ho-tro?tab=payment">Thanh toán</Link></li>
              <li><Link to="/ho-tro?tab=refund">Hoàn/Hủy tour</Link></li>
              <li><Link to="/lien-he">Liên hệ</Link></li>
            </ul>
          </Col>

          {/* Cột 5: Đăng ký nhận tin */}
          <Col lg={3} md={6} xs={12}>
            <h4 className="footer-col-title">Đăng ký nhận tin</h4>
            <p className="footer-newsletter-desc">
              Nhận thông tin khuyến mãi và tour mới nhất
            </p>
            <Form onSubmit={handleSubscribe} className="footer-newsletter-inline">
              <Form.Control
                type="email"
                placeholder="Nhập email của bạn"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="footer-newsletter-input"
                required
              />
              <Button type="submit" className="footer-newsletter-btn">
                {subscribed ? 'Đã gửi' : 'Đăng ký'}
              </Button>
            </Form>
          </Col>
        </Row>

        <hr className="footer-divider" />

        <div className="footer-bottom-bar">
          <p className="footer-bottom-text">
            © 2026 TourGo. All rights reserved.
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            className="footer-scroll-top-btn"
            aria-label="Lên đầu trang"
            title="Lên đầu trang"
          >
            <ArrowUp size={16} />
          </button>
        </div>
      </Container>
    </footer>
  );
};

export default Footer;
