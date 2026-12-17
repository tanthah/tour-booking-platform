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
          <strong>Giấy tờ tùy thân:</strong> Bạn vui lòng mang theo Căn cước công dân hoặc Hộ chiếu gốc còn hạn trên 6 tháng. Trẻ em mang theo bản sao Giấy khai sinh.
        </li>
        <li style={{ marginBottom: '8px' }}>
          <strong>Thời gian tập trung:</strong> Bạn vui lòng có mặt tại điểm đón trước giờ khởi hành tối thiểu 20–30 phút để chuẩn bị thủ tục xuất phát.
        </li>
        <li style={{ marginBottom: '8px' }}>
          <strong>Chính sách đặt cọc &amp; giữ chỗ:</strong> Đặt trước <strong>≥ 19 ngày</strong> được chọn đặt cọc <strong>30%</strong> (hạn thanh toán 70% còn lại là cuối ngày <strong>D-16</strong>); đặt trước <strong>6–18 ngày</strong> bắt buộc thanh toán <strong>100%</strong>; đóng nhận khách trong vòng <strong>≤ 5 ngày</strong> trước khởi hành. Đơn chưa thanh toán được giữ chỗ tối đa <strong>30 phút</strong> (mã QR ZaloPay hiệu lực <strong>15 phút</strong>).
        </li>
        <li style={{ marginBottom: '8px' }}>
          <strong>Chính sách hoàn hủy:</strong> Phí hủy tính trên tổng giá trị đơn hàng theo thời điểm hủy (<code>&gt; 20 ngày: 3%</code>; <code>16–20 ngày: 25%</code>; <code>11–15 ngày: 50%</code>; <code>6–10 ngày: 75%</code>; <code>≤ 5 ngày: 100%</code>), tiền hoàn bằng <code>max(0, đã thanh toán - phí hủy)</code>. Nếu đơn đặt cọc 30% bị hủy do quá hạn thanh toán 70% sau mốc <strong>D-16</strong>, phí hủy áp dụng từ <strong>50%</strong> tổng đơn (cao hơn khoản cọc 30%) nên số tiền hoàn lại là <strong>0 đ</strong>.
        </li>
      </ul>
    </div>
  </div>
);

export default CancellationPolicy;
