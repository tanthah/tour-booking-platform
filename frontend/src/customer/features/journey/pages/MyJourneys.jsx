import { useState, useEffect } from 'react';
import { Container, Row, Col, Alert, Card, ProgressBar, Button } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Calendar, Navigation, ArrowRight, Compass } from 'lucide-react';
import { getMyJourneys } from '../api/journey.api';
import { JOURNEY_STATUS_META, formatDateTimeVN } from '../constants/journeyConstants';
import StatusBadge from '../../../shared/components/StatusBadge';
import LoadingState from '../../../shared/components/LoadingState';
import EmptyState from '../../../shared/components/EmptyState';

function MyJourneys() {
  const navigate = useNavigate();
  const [journeys, setJourneys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoading(true);
        const res = await getMyJourneys();
        setJourneys(res?.data || []);
      } catch (err) {
        setError(err?.message || 'Không thể tải danh sách hành trình của bạn.');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  if (loading) {
    return <LoadingState message="Đang tải danh sách hành trình..." minHeight="60vh" />;
  }

  return (
    <div style={{ backgroundColor: 'var(--cust-bg-page)', minHeight: '80vh', padding: '36px 0 72px' }}>
      <Container>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <div>
            <h1 style={{ fontSize: '1.625rem', fontWeight: 800, color: 'var(--cust-text)', margin: 0 }}>
              Hành trình tour của tôi
            </h1>
            <p className="text-muted mb-0 mt-1" style={{ fontSize: '0.875rem' }}>
              Theo dõi tiến độ tham quan thực tế, lịch trình và bản đồ cho các tour bạn đã đặt.
            </p>
          </div>
          <Button as={Link} to="/tours" variant="outline-primary">
            Khám phá thêm tour
          </Button>
        </div>

        {error && <Alert variant="danger">{error}</Alert>}

        {journeys.length === 0 ? (
          <EmptyState
            icon={<Compass size={44} />}
            title="Bạn chưa có hành trình tour nào"
            description="Các đơn đặt tour đã được xác nhận hoặc đặt cọc thành công sẽ tự động hiển thị hành trình theo dõi tại đây."
            actionLabel="Đặt tour ngay"
            actionTo="/tours"
          />
        ) : (
          <Row className="gy-4">
            {journeys.map((item) => {
              const statusMeta = JOURNEY_STATUS_META[item.status] || JOURNEY_STATUS_META.NOT_STARTED;
              const tour = item.tour_id || {};
              const dep = item.departure_id || {};

              return (
                <Col md={6} lg={4} key={item._id}>
                  <Card className="cust-card cust-card-interactive h-100 overflow-hidden">
                    {tour.main_image && (
                      <div style={{ height: '170px', overflow: 'hidden', position: 'relative' }}>
                        <img
                          src={tour.main_image}
                          alt={tour.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <div className="position-absolute top-0 end-0 m-2">
                          <StatusBadge tone={statusMeta.tone}>{statusMeta.label}</StatusBadge>
                        </div>
                      </div>
                    )}

                    <Card.Body className="d-flex flex-column p-3 p-md-4">
                      <div className="text-muted mb-1" style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                        Mã tour: {tour.code} {item.order_info?.order_code ? `• Đơn: ${item.order_info.order_code}` : ''}
                      </div>
                      <h2 className="fw-bold mb-2" style={{ color: 'var(--cust-text)', fontSize: '1.05rem' }}>
                        {tour.title}
                      </h2>

                      <div className="d-flex flex-column gap-1 text-muted mb-3" style={{ fontSize: '0.8125rem' }}>
                        <div className="d-flex align-items-center gap-2">
                          <Calendar size={14} color="var(--cust-primary)" aria-hidden="true" />
                          <span className="tabular-nums">Khởi hành: {formatDateTimeVN(dep.start_datetime)}</span>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <MapPin size={14} color="var(--cust-primary)" aria-hidden="true" />
                          <span>Điểm tập trung: {dep.meeting_point || 'Đang cập nhật'}</span>
                        </div>
                        {item.guide_id && (
                          <div className="d-flex align-items-center gap-2">
                            <Navigation size={14} color="var(--cust-primary)" aria-hidden="true" />
                            <span>HDV: {item.guide_id.full_name} ({item.guide_id.phone})</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-auto">
                        <div className="d-flex justify-content-between align-items-center mb-1 tabular-nums" style={{ fontSize: '0.8rem' }}>
                          <span className="text-muted">Tiến độ ({item.stats?.completed_stops || 0}/{item.stats?.active_stops || 0} điểm)</span>
                          <strong style={{ color: 'var(--cust-text)' }}>{item.progress || 0}%</strong>
                        </div>
                        <ProgressBar
                          now={item.progress || 0}
                          variant={item.status === 'COMPLETED' ? 'success' : 'warning'}
                          style={{ height: '8px', borderRadius: 'var(--cust-radius-full)' }}
                          className="mb-3"
                        />

                        <Button
                          variant="primary"
                          className="w-100 d-inline-flex align-items-center justify-content-center gap-2 fw-semibold"
                          onClick={() => navigate(`/journey/${item._id}`)}
                        >
                          <span>{item.is_departure_day_reached ? 'Theo dõi hành trình' : 'Xem lịch trình dự kiến'}</span>
                          <ArrowRight size={16} aria-hidden="true" />
                        </Button>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              );
            })}
          </Row>
        )}
      </Container>
    </div>
  );
}

export default MyJourneys;

