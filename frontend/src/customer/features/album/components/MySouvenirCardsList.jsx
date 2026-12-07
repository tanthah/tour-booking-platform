import { useState, useEffect } from 'react';
import { Row, Col, Card } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { Calendar, User, Heart, Sparkles, ArrowRight, Camera, Check } from 'lucide-react';
import { getMyCards } from '../api/album.api';
import StatusBadge from '../../../shared/components/StatusBadge';
import LoadingState from '../../../shared/components/LoadingState';
import EmptyState from '../../../shared/components/EmptyState';
import ErrorState from '../../../shared/components/ErrorState';
import { formatDate } from '../../../shared/utils/formatters';

function MySouvenirCardsList() {
  const navigate = useNavigate();
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchCards = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await getMyCards();
        if (active && res?.success) {
          setCards(res.data.cards || []);
        }
      } catch (err) {
        if (active) setError(err?.message || 'Không thể tải danh sách thiệp kỷ niệm.');
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchCards();
    return () => {
      active = false;
    };
  }, [reloadTick]);

  if (loading) {
    return <LoadingState message="Đang tải thiệp kỷ niệm của bạn..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Không thể tải thiệp kỷ niệm"
        message={error}
        onRetry={() => setReloadTick((prev) => prev + 1)}
      />
    );
  }

  if (cards.length === 0) {
    return (
      <EmptyState
        icon={<Sparkles size={40} />}
        title="Bạn chưa có thiệp kỷ niệm nào"
        description="Sau khi chuyến đi của bạn kết thúc, hướng dẫn viên và đội ngũ TourGo sẽ chuẩn bị bộ ảnh riêng và thiệp kỷ niệm gửi tặng bạn tại đây."
        actionLabel="Khám phá các tour hấp dẫn"
        actionTo="/tours"
      />
    );
  }

  return (
    <div>
      <Row className="g-4">
        {cards.map((card) => {
          const depDate = card.departure_date ? formatDate(card.departure_date) : '';
          return (
            <Col key={card._id} xs={12} sm={6} lg={4}>
              <Card
                className="cust-card cust-card-interactive h-100 overflow-hidden"
                style={{ cursor: 'pointer' }}
                onClick={() => navigate(`/account/souvenirs/${card.public_code}`)}
              >
                <div style={{ position: 'relative', height: '180px', backgroundColor: 'var(--cust-navy)' }}>
                  {card.cover_photo?.url ? (
                    <img
                      src={card.cover_photo.url}
                      alt={card.tour_name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div className="d-flex align-items-center justify-content-center h-100 text-white-50">
                      <Camera size={32} aria-hidden="true" />
                    </div>
                  )}

                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 60%)',
                    }}
                  />

                  <div style={{ position: 'absolute', top: '12px', left: '12px' }}>
                    {!card.customer_viewed ? (
                      <StatusBadge tone="danger" variant="tag" icon={<Sparkles size={12} aria-hidden="true" />}>
                        Mới
                      </StatusBadge>
                    ) : (
                      <StatusBadge tone="success" variant="tag" icon={<Check size={12} aria-hidden="true" />}>
                        Đã xem
                      </StatusBadge>
                    )}
                  </div>

                  {card.personal_photo_count > 0 && (
                    <div style={{ position: 'absolute', top: '12px', right: '12px' }}>
                      <StatusBadge tone="info" variant="tag" icon={<Heart size={12} aria-hidden="true" />}>
                        {card.personal_photo_count} ảnh riêng
                      </StatusBadge>
                    </div>
                  )}

                  <div style={{ position: 'absolute', bottom: '12px', left: '16px', right: '16px', color: '#fff' }}>
                    <div className="tabular-nums" style={{ fontSize: '0.75rem', opacity: 0.9, display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={13} aria-hidden="true" /> {depDate}
                    </div>
                  </div>
                </div>

                <Card.Body className="d-flex flex-column justify-content-between p-3">
                  <div>
                    <h3
                      className="fw-bold text-dark mb-1 text-truncate"
                      title={card.tour_name}
                      style={{ fontSize: '0.95rem' }}
                    >
                      {card.tour_name}
                    </h3>

                    <div className="d-flex align-items-center gap-2 text-muted mt-2" style={{ fontSize: '0.8125rem' }}>
                      <User size={14} color="var(--cust-primary)" aria-hidden="true" />
                      <span>
                        Dành cho: <strong className="text-dark">{card.recipient_name}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-top d-flex justify-content-between align-items-center">
                    <span style={{ fontSize: '0.8rem', color: 'var(--cust-primary-text)', fontWeight: 600 }}>
                      Mở xem thiệp & ảnh
                    </span>
                    <ArrowRight size={16} color="var(--cust-primary)" aria-hidden="true" />
                  </div>
                </Card.Body>
              </Card>
            </Col>
          );
        })}
      </Row>
    </div>
  );
}

export default MySouvenirCardsList;
