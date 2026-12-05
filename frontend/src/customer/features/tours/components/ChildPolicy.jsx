/**
 * ChildPolicy — Quy định áp dụng đối với hành khách là trẻ em và em bé.
 */
const ChildPolicy = () => (
  <div className="mb-4">
    <h4 style={{ fontSize: '15px', fontWeight: 600, color: '#1e293b', marginBottom: '8px' }}>
      Chính sách trẻ em &amp; em bé
    </h4>
    <ul style={{ margin: 0, paddingLeft: '22px', color: '#334155', fontSize: '14.5px', lineHeight: 1.8 }}>
      <li style={{ marginBottom: '6px' }}>
        <strong>Trẻ em (5 – dưới 12 tuổi):</strong> Có suất ăn và chỗ ngồi riêng trên xe, ngủ chung giường cùng bố mẹ.
      </li>
      <li style={{ marginBottom: '6px' }}>
        <strong>Em bé (dưới 5 tuổi):</strong> Ngồi cùng bố mẹ, gia đình tự túc các chi phí phát sinh (vé tham quan theo chiều cao nếu có).
      </li>
      <li style={{ marginBottom: '6px' }}>
        Vui lòng mang theo bản sao Giấy khai sinh hoặc Hộ chiếu đối với trẻ em dưới 14 tuổi.
      </li>
    </ul>
  </div>
);

export default ChildPolicy;
