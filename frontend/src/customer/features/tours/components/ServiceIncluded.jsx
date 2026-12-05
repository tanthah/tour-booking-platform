import PriceTable from './PriceTable';

const DEFAULT_INCLUDED = [
  'Xe du lịch đưa đón theo chương trình',
  'Vé tham quan các điểm có trong lộ trình',
  'Hướng dẫn viên nhiệt tình, tận tâm suốt tuyến',
  'Bảo hiểm du lịch theo quy định',
  'Nước suối và khăn lạnh trên xe',
];

const DEFAULT_EXCLUDED = [
  'Thuế VAT (nếu quý khách có nhu cầu xuất hóa đơn)',
  'Chi phí ăn uống và phát sinh cá nhân ngoài chương trình',
  'Tiền tip (bồi dưỡng) cho lái xe và hướng dẫn viên',
  'Phụ thu phòng đơn (nếu có yêu cầu)',
];

/**
 * ServiceIncluded — Hiển thị bảng giá, danh sách dịch vụ bao gồm & không bao gồm.
 */
const ServiceIncluded = ({
  servicesIncluded = [],
  servicesExcluded = [],
  unitPrice,
  originalPrice,
  discountPercent,
  childPrice,
  babyPrice,
}) => {
  const includedList = servicesIncluded?.length > 0 ? servicesIncluded : DEFAULT_INCLUDED;
  const excludedList = servicesExcluded?.length > 0 ? servicesExcluded : DEFAULT_EXCLUDED;

  return (
    <div className="tour-tab-content-card">
      <PriceTable
        unitPrice={unitPrice}
        originalPrice={originalPrice}
        discountPercent={discountPercent}
        childPrice={childPrice}
        babyPrice={babyPrice}
      />

      <hr style={{ borderColor: '#f1f5f9', margin: '24px 0' }} />

      <div className="mb-4">
        <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b', marginBottom: '12px' }}>
          Dịch vụ bao gồm
        </h3>
        <ul style={{ margin: 0, paddingLeft: '22px', color: '#334155', fontSize: '14.5px', lineHeight: 1.8 }}>
          {includedList.map((item, idx) => (
            <li key={idx} style={{ marginBottom: '6px' }}>{item}</li>
          ))}
        </ul>
      </div>

      <hr style={{ borderColor: '#f1f5f9', margin: '24px 0' }} />

      <div>
        <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b', marginBottom: '12px' }}>
          Dịch vụ không bao gồm
        </h3>
        <ul style={{ margin: 0, paddingLeft: '22px', color: '#334155', fontSize: '14.5px', lineHeight: 1.8 }}>
          {excludedList.map((item, idx) => (
            <li key={idx} style={{ marginBottom: '6px' }}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default ServiceIncluded;
