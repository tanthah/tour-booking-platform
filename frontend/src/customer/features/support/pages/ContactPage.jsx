import { useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert } from 'react-bootstrap';
import { Phone, Mail, MapPin, Send } from 'lucide-react';
import supportService from '../api/support.api';

const INITIAL_FORM = { full_name: '', email: '', phone: '', subject: '', message: '' };

const ContactPage = ({ settings }) => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await supportService.submitContact(form);
      setFeedback({ type: 'success', text: res.message || 'Gửi liên hệ thành công!' });
      setForm(INITIAL_FORM);
    } catch (err) {
      setFeedback({ type: 'danger', text: err.message || 'Không thể gửi liên hệ. Vui lòng thử lại.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container className="py-5" style={{ maxWidth: '1040px' }}>
      <div className="mb-4">
        <h2 className="fw-bold mb-2">Liên hệ với TourGo</h2>
        <p className="text-muted">Đội ngũ hỗ trợ luôn sẵn sàng giải đáp mọi thắc mắc về tour và đơn đặt chỗ.</p>
      </div>

      <Row className="g-4">
        <Col md={5}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body className="p-4">
              <h5 className="fw-bold mb-3">Thông tin liên hệ</h5>
              <div className="d-flex align-items-start gap-3 mb-3">
                <Phone size={18} className="text-primary mt-1 flex-shrink-0" />
                <div>
                  <div className="small text-muted">Hotline</div>
                  <div className="fw-semibold">{settings?.phone || '0867.208.239'}</div>
                </div>
              </div>
              <div className="d-flex align-items-start gap-3 mb-3">
                <Mail size={18} className="text-primary mt-1 flex-shrink-0" />
                <div>
                  <div className="small text-muted">Email</div>
                  <div className="fw-semibold">{settings?.email || 'support@tourgo.vn'}</div>
                </div>
              </div>
              <div className="d-flex align-items-start gap-3">
                <MapPin size={18} className="text-primary mt-1 flex-shrink-0" />
                <div>
                  <div className="small text-muted">Văn phòng</div>
                  <div className="fw-semibold">{settings?.address || 'Số 123 Nguyễn Văn Cừ, Long Biên, Hà Nội'}</div>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col md={7}>
          <Card className="border-0 shadow-sm">
            <Card.Body className="p-4">
              <h5 className="fw-bold mb-3">Gửi yêu cầu hỗ trợ</h5>
              {feedback.text && (
                <Alert variant={feedback.type} dismissible onClose={() => setFeedback({ type: '', text: '' })}>
                  {feedback.text}
                </Alert>
              )}
              <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                  <Col sm={6}>
                    <Form.Group>
                      <Form.Label>Họ và tên *</Form.Label>
                      <Form.Control name="full_name" value={form.full_name} onChange={handleChange} required />
                    </Form.Group>
                  </Col>
                  <Col sm={6}>
                    <Form.Group>
                      <Form.Label>Email *</Form.Label>
                      <Form.Control type="email" name="email" value={form.email} onChange={handleChange} required />
                    </Form.Group>
                  </Col>
                  <Col sm={6}>
                    <Form.Group>
                      <Form.Label>Số điện thoại</Form.Label>
                      <Form.Control name="phone" value={form.phone} onChange={handleChange} />
                    </Form.Group>
                  </Col>
                  <Col sm={6}>
                    <Form.Group>
                      <Form.Label>Chủ đề *</Form.Label>
                      <Form.Control name="subject" value={form.subject} onChange={handleChange} required />
                    </Form.Group>
                  </Col>
                  <Col xs={12}>
                    <Form.Group>
                      <Form.Label>Nội dung *</Form.Label>
                      <Form.Control as="textarea" rows={4} name="message" value={form.message} onChange={handleChange} required />
                    </Form.Group>
                  </Col>
                </Row>
                <div className="mt-3 text-end">
                  <Button type="submit" variant="primary" disabled={submitting}>
                    <Send size={16} className="me-1" />
                    {submitting ? 'Đang gửi...' : 'Gửi liên hệ'}
                  </Button>
                </div>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default ContactPage;
