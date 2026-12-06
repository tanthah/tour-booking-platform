import { Sparkles, Send, Eye, Edit, Mail, CheckCircle2, Ban } from 'lucide-react';
import { AdminDataTable, StatusBadge } from '../../../shared/components';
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
      <div className="admin-panel-header">
        <div className="admin-cell-sub">
          Tổng cộng <strong>{cards.length}</strong> thiệp trong đợt khởi hành này
        </div>

        <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
          <Can perform={PERMISSIONS.SOUVENIR_CARD_CREATE}>
            <button
              type="button"
              className="btn btn-outline-primary btn-sm"
              onClick={onBatchCreateCards}
              disabled={batchActionLoading}
            >
              <Sparkles size={15} /> Tạo thiệp hàng loạt
            </button>
          </Can>

          <Can perform={PERMISSIONS.SOUVENIR_CARD_SUBMIT_REVIEW}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onBatchSubmitCards}
              disabled={batchActionLoading}
            >
              <Send size={15} /> Gửi duyệt toàn bộ bản nháp
            </button>
          </Can>

          {hasApprovedCards && (
            <Can perform={PERMISSIONS.SOUVENIR_CARD_PUBLISH}>
              <button
                type="button"
                className="btn btn-success btn-sm"
                onClick={onBatchPublishCards}
                disabled={batchActionLoading}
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
                <div className="admin-cell-strong">{row.recipient_name}</div>
                <div className="admin-cell-sub">
                  Mã thiệp:{' '}
                  <span
                    className="admin-code-pill admin-code-pill--neutral"
                    style={{ fontSize: '0.72rem', padding: '1px 6px' }}
                  >
                    {row.public_code}
                  </span>
                </div>
              </div>
            ),
          },
          {
            key: 'email',
            title: 'Email nhận',
            render: (row) => (
              <div>
                <div style={{ fontSize: '0.8125rem' }}>
                  {row.recipient_email || 'Chưa có email'}
                </div>
                <div style={{ marginTop: '3px' }}>
                  <StatusBadge status={row.email_status} statusMap={EMAIL_STATUS_META} />
                </div>
              </div>
            ),
          },
          {
            key: 'status',
            title: 'Trạng thái Thiệp',
            width: '150px',
            render: (row) => <StatusBadge status={row.status} statusMap={CARD_STATUS_META} />,
          },
          {
            key: 'viewed',
            title: 'Khách xem',
            width: '120px',
            align: 'center',
            render: (row) => (
              <StatusBadge
                tone={row.customer_viewed ? 'success' : 'neutral'}
                label={row.customer_viewed ? 'Đã xem' : 'Chưa xem'}
              />
            ),
          },
          {
            key: 'actions',
            title: 'Thao tác',
            align: 'right',
            width: '320px',
            render: (row) => (
              <div
                className="admin-row-gap-sm"
                style={{ justifyContent: 'flex-end', flexWrap: 'wrap', gap: '6px' }}
              >
                <Can perform={[PERMISSIONS.SOUVENIR_CARD_PREVIEW, PERMISSIONS.SOUVENIR_CARD_VIEW]}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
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
                        type="button"
                        className="btn btn-secondary btn-sm"
                        title="Sửa thiệp"
                        onClick={() => onEditCard(row)}
                      >
                        <Edit size={14} /> Sửa
                      </button>
                    </Can>
                    <Can perform={PERMISSIONS.SOUVENIR_CARD_SUBMIT_REVIEW}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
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
                      type="button"
                      className="btn btn-success btn-sm"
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
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          title="Gửi lại email"
                          onClick={() => onResendEmail(row._id)}
                        >
                          <Mail size={14} /> Gửi lại email
                        </button>
                      </Can>
                    )}
                    <Can perform={PERMISSIONS.SOUVENIR_CARD_REVOKE}>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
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
