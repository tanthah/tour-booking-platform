import { useState, useEffect } from 'react';
import { Container, Accordion, Form, InputGroup, Button, Spinner, Alert } from 'react-bootstrap';
import { Search } from 'lucide-react';
import supportService from '../api/support.api';

const CATEGORIES = [
  { key: 'all', label: 'Tất cả' },
  { key: 'booking', label: 'Đặt tour' },
  { key: 'payment', label: 'Thanh toán' },
  { key: 'refund', label: 'Hoàn / Hủy' },
  { key: 'account', label: 'Tài khoản' },
  { key: 'other', label: 'Khác' },
];

const FaqPage = () => {
  const [faqs, setFaqs] = useState([]);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchFaqs = async (cat = category, q = search) => {
    setLoading(true);
    setError('');
    try {
      const res = await supportService.getFaqs({ category: cat, search: q });
      setFaqs(res.data || []);
    } catch (err) {
      setError(err.message || 'Không thể tải câu hỏi thường gặp.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFaqs(category, search);
  }, [category]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchFaqs(category, search);
  };

  return (
    <Container className="py-5" style={{ maxWidth: '920px' }}>
      <div className="mb-4">
        <h2 className="fw-bold mb-2">Câu hỏi thường gặp (FAQ)</h2>
        <p className="text-muted">Giải đáp nhanh các thắc mắc phổ biến khi đặt tour tại TourGo.</p>
      </div>

      <Form onSubmit={handleSearch} className="mb-3">
        <InputGroup>
          <Form.Control
            placeholder="Tìm kiếm câu hỏi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button type="submit" variant="primary">
            <Search size={16} className="me-1" /> Tìm
          </Button>
        </InputGroup>
      </Form>

      <div className="d-flex flex-wrap gap-2 mb-4">
        {CATEGORIES.map((cat) => (
          <Button
            key={cat.key}
            size="sm"
            variant={category === cat.key ? 'primary' : 'outline-secondary'}
            onClick={() => setCategory(cat.key)}
          >
            {cat.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
        </div>
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : faqs.length === 0 ? (
        <Alert variant="info">Không tìm thấy câu hỏi phù hợp.</Alert>
      ) : (
        <Accordion defaultActiveKey="0" className="shadow-sm">
          {faqs.map((faq, idx) => (
            <Accordion.Item eventKey={String(idx)} key={faq._id}>
              <Accordion.Header>{faq.question}</Accordion.Header>
              <Accordion.Body style={{ whiteSpace: 'pre-line', lineHeight: 1.7 }}>
                {faq.answer}
              </Accordion.Body>
            </Accordion.Item>
          ))}
        </Accordion>
      )}
    </Container>
  );
};

export default FaqPage;
