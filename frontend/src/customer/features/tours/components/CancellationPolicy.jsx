import ChildPolicy from './ChildPolicy';

/**
 * CancellationPolicy — Hiển thị lưu ý của tour, điều kiện đặc biệt, chính sách trẻ em và quy định hoàn hủy.
 */
const CancellationPolicy = ({ notes, specialConditions }) => (
  <div className="tour-tab-content-card">
    <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b', marginBottom: '14px' }}>
      Lưu ý &amp; Chính sách cho khách hàng
    </h3>

    {notes ? (
      <div className="tour-rich-content mb-4" dangerouslySetInnerHTML={{ __html: notes }} />
    ) : null}

    {specialConditions ? (
      <div className="mb-4">
        <h4 style={{ fontSize: '15px', fontWeight: 600, color: '#1e293b', marginBottom: '8px' }}>
          Điều kiện đặc biệt
        </h4>
        <p style={{ margin: 0, color: '#334155', fontSize: '14.5px', lineHeight: 1.8 }}>
          {specialConditions}
        </p>
      </div>
    ) : null}

    <ChildPolicy />

    <div>
      <h4 style={{ fontSize: '15px', fontWeight: 600, color: '#1e293b', marginBottom: '8px' }}>
        Quy định chung &amp; Chính sách hoàn hủy
      </h4>
      <ul style={{ margin: 0, paddingLeft: '22px', color: '#334155', fontSize: '14.5px', lineHeight: 1.8 }}>
        <li style={{ marginBottom: '8px' }}>
          <strong>Giấy tờ tùy thân:</strong> Quý khách vui lòng mang theo Căn cước công dân hoặc Hộ chiếu gốc còn hạn trên 6 tháng. Trẻ em mang theo bản sao Giấy khai sinh.
        </li>
        <li style={{ marginBottom: '8px' }}>
          <strong>Thời gian tập trung:</strong> Quý khách có mặt tại điểm đón trước giờ khởi hành tối thiểu 20–30 phút để chuẩn bị thủ tục xuất phát.
        </li>
        <li style={{ marginBottom: '8px' }}>
          <strong>Chính sách hoàn hủy:</strong> Áp dụng theo quy chế đặt và hủy tour của công ty. Vui lòng liên hệ trung tâm hỗ trợ để nắm chi tiết từng mốc thời gian.
        </li>
      </ul>
    </div>
  </div>
);

export default CancellationPolicy;
