import { Sparkles, Send, Eye, Edit, Mail, CheckCircle2, Ban } from 'lucide-react';
import { AdminDataTable } from '../../../shared/components';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { CARD_STATUS_META, EMAIL_STATUS_META } from '../constants/albumsConstants';

function CardListManager({
  cards = [],
  loading = false,
  batchActionLoading = false,
  onBatchCreateCards,
  onBatchSubmitCards,
  onBatchPublishCards,
  onPreviewCard,
  onEditCard,
  onSubmitSingleCard,
  onPublishSingleCard,
  onRevokeCard,
  onResendEmail,
}) {
  const hasApprovedCards = cards.some((c) => c.status === 'APPROVED');

  return (
    <div>
      {/* Action Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
          Tổng cộng <strong>{cards.length}</strong> thiệp trong đợt khởi hành này
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Can perform={PERMISSIONS.SOUVENIR_CARD_CREATE}>
            <button
              className="btn btn-outline-primary btn-sm"
              onClick={onBatchCreateCards}
              disabled={batchActionLoading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.813rem',
              }}
            >
              <Sparkles size={15} /> Tạo thiệp hàng loạt
            </button>
          </Can>

          <Can perform={PERMISSIONS.SOUVENIR_CARD_SUBMIT_REVIEW}>
            <button
              className="btn btn-primary btn-sm"
              onClick={onBatchSubmitCards}
              disabled={batchActionLoading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '6px',
                backgroundColor: '#2563eb',
                color: '#fff',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.813rem',
              }}
            >
              <Send size={15} /> Gửi duyệt toàn bộ bản nháp
            </button>
          </Can>

          {hasApprovedCards && (
            <Can perform={PERMISSIONS.SOUVENIR_CARD_PUBLISH}>
              <button
                className="btn btn-sm"
                onClick={onBatchPublishCards}
                disabled={batchActionLoading}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '6px',
                  backgroundColor: '#10b981',
                  color: '#fff',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.813rem',
                }}
              >
                <CheckCircle2 size={15} /> Phát hành toàn bộ đã duyệt
              </button>
            </Can>
          )}
        </div>
      </div>

      <AdminDataTable
        columns={[
          {
            key: 'recipient',
            title: 'Hành khách nhận thiệp',
            render: (row) => (
              <div>
                <div style={{ fontWeight: 600, color: '#1e293b' }}>{row.recipient_name}</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  Mã thiệp:{' '}
                  <code style={{ backgroundColor: '#f1f5f9', padding: '1px 4px', borderRadius: '4px' }}>
                    {row.public_code}
                  </code>
                </div>
              </div>
            ),
          },
          {
            key: 'email',
            title: 'Email nhận',
            render: (row) => {
              const emailStatus = EMAIL_STATUS_META[row.email_status] || {
                label: row.email_status,
                color: '#64748b',
              };
              return (
                <div>
                  <div style={{ fontSize: '0.813rem', color: '#1e293b' }}>
                    {row.recipient_email || 'Chưa có email'}
                  </div>
                  <span style={{ fontSize: '0.688rem', fontWeight: 600, color: emailStatus.color }}>
                    ● {emailStatus.label}
                  </span>
                </div>
              );
            },
          },
          {
            key: 'status',
            title: 'Trạng thái Thiệp',
            width: '150px',
            render: (row) => {
              const meta = CARD_STATUS_META[row.status] || { label: row.status, color: '#64748b' };
              return (
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    backgroundColor: `${meta.color}15`,
                    color: meta.color,
                    fontWeight: 600,
                    fontSize: '0.813rem',
                  }}
                >
                  {meta.label}
                </span>
              );
            },
          },
          {
            key: 'viewed',
            title: 'Khách xem',
            width: '110px',
            align: 'center',
            render: (row) => (
              <span
                style={{
                  fontSize: '0.75rem',
                  color: row.customer_viewed ? '#10b981' : '#94a3b8',
                  fontWeight: 600,
                }}
              >
                {row.customer_viewed ? '✓ Đã xem' : 'Chưa xem'}
              </span>
            ),
          },
          {
            key: 'actions',
            title: 'Thao tác',
            align: 'right',
            width: '320px',
            render: (row) => (
              <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <Can perform={[PERMISSIONS.SOUVENIR_CARD_PREVIEW, PERMISSIONS.SOUVENIR_CARD_VIEW]}>
                  <button
                    className="btn btn-outline btn-sm"
                    style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                    title="Xem trước thiệp"
                    onClick={() => onPreviewCard(row._id)}
                  >
                    <Eye size={14} /> Xem trước
                  </button>
                </Can>

                {['DRAFT', 'REVISION_REQUESTED'].includes(row.status) && (
                  <>
                    <Can perform={PERMISSIONS.SOUVENIR_CARD_UPDATE}>
                      <button
                        className="btn btn-outline btn-sm"
                        style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                        title="Sửa thiệp"
                        onClick={() => onEditCard(row)}
                      >
                        <Edit size={14} /> Sửa
                      </button>
                    </Can>
                    <Can perform={PERMISSIONS.SOUVENIR_CARD_SUBMIT_REVIEW}>
                      <button
                        className="btn btn-primary btn-sm"
                        style={{
                          padding: '4px 8px',
                          fontSize: '0.75rem',
                          backgroundColor: '#2563eb',
                          color: '#fff',
                          border: 'none',
                        }}
                        title="Gửi duyệt"
                        onClick={() => onSubmitSingleCard(row._id)}
                      >
                        <Send size={14} /> Gửi duyệt
                      </button>
                    </Can>
                  </>
                )}

                {row.status === 'APPROVED' && (
                  <Can perform={PERMISSIONS.SOUVENIR_CARD_PUBLISH}>
                    <button
                      className="btn btn-sm"
                      style={{
                        padding: '4px 8px',
                        fontSize: '0.75rem',
                        backgroundColor: '#10b981',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '6px',
                      }}
                      title="Phát hành thiệp"
                      onClick={() => onPublishSingleCard(row._id)}
                    >
                      <CheckCircle2 size={14} /> Phát hành
                    </button>
                  </Can>
                )}

                {row.status === 'PUBLISHED' && (
                  <>
                    {row.email_status === 'FAILED' && (
                      <Can perform={PERMISSIONS.SOUVENIR_EMAIL_RESEND}>
                        <button
                          className="btn btn-outline btn-sm"
                          style={{
                            padding: '4px 8px',
                            fontSize: '0.75rem',
                            color: '#ef4444',
                            borderColor: '#ef4444',
                          }}
                          title="Gửi lại email"
                          onClick={() => onResendEmail(row._id)}
                        >
                          <Mail size={14} /> Gửi lại email
                        </button>
                      </Can>
                    )}
                    <Can perform={PERMISSIONS.SOUVENIR_CARD_REVOKE}>
                      <button
                        className="btn btn-outline btn-sm"
                        style={{
                          padding: '4px 8px',
                          fontSize: '0.75rem',
                          color: '#dc2626',
                          borderColor: '#fca5a5',
                        }}
                        title="Thu hồi thiệp"
                        onClick={() => onRevokeCard(row._id)}
                      >
                        <Ban size={14} /> Thu hồi
                      </button>
                    </Can>
                  </>
                )}
              </div>
            ),
          },
        ]}
        data={cards}
        loading={loading}
        emptyText="Chưa có thiệp nào. Nhấn nút 'Tạo thiệp hàng loạt' để bắt đầu."
        rowKey="_id"
      />
    </div>
  );
}

export default CardListManager;
