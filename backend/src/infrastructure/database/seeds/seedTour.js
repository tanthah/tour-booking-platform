const mongoose = require('mongoose');
const { MONGO_URI } = require('../../../config/database.config');

const Tour = require('../../../modules/tours/models/tour.model');
const Category = require('../../../modules/tours/models/category.model');

/**
 * QUY ĐỊNH NGHIỆP VỤ HỆ THỐNG (Tham chiếu cho TourDeparture & Booking Policy)
 * - Cách tính daysLeft: 00:00:00 ngày khởi hành - 00:00:00 ngày hiện tại (ngày tròn)
 * - <= 5 ngày (D-5 -> D-1): Đóng nhận khách mới (canBook: false)
 * - 6 - 15 ngày (D-15 -> D-6): Bắt buộc thanh toán 100% ngay khi đặt
 * - >= 16 ngày: Cho phép đặt cọc 30% (Math.ceil(total_amount * 0.3)) hoặc thanh toán 100%, hạn thanh toán đủ là 23:59:59.999 ngày D-16
 * - Phí hủy tour: >20 ngày (3%), 16-20 ngày (25%), 11-15 ngày (50%), 6-10 ngày (75%), <=5 ngày (100%)
 */
const BOOKING_POLICY_NOTE =
  'Quy định thanh toán & hủy tour: Đặt trước >= 16 ngày được chọn cọc 30% hoặc thanh toán 100% (hạn tất toán cuối ngày D-16); ' +
  'đặt trước từ 6–15 ngày bắt buộc thanh toán 100% ngay; hệ thống đóng nhận khách trước khởi hành 5 ngày (D-5). ' +
  'Phí hủy tour: trước >20 ngày phí 3%, từ 16–20 ngày phí 25%, từ 11–15 ngày phí 50%, từ 6–10 ngày phí 75%, từ <=5 ngày phí 100%.';

const rawTours = [
  // =========================================================================
  // I. TOUR TRONG NƯỚC (15 TOUR — MỖI TOUR CHỈ THAM QUAN TRỌN VẸN TRONG 1 TỈNH/TP MỚI)
  // =========================================================================

  // --- MIỀN BẮC (5 Tour) ---
  {
    code: 'VN-MB-001',
    title: 'Khám Phá Di Sản Tràng An – Tam Cốc – Hang Múa – Chùa Bái Đính',
    categoryName: 'Miền Bắc',
    category: 'DOMESTIC',
    region: 'Miền Bắc',
    destination_location: 'Ninh Bình',
    duration: '2 Ngày 1 Đêm',
    original_price: 2890000,
    discount_percent: 10,
    price_child: 1990000,
    price_baby: 300000,
    is_flash_sale: true,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Hành trình trọn vẹn khám phá vùng đất cố đô Hoa Lư tại tỉnh <strong>Ninh Bình</strong> (đơn vị hành chính mới hợp nhất từ Hà Nam, Nam Định và Ninh Bình). Du khách ngồi thuyền nan xuyên qua hệ thống hang động xuyên thủy kỳ vĩ tại Tràng An, chinh phục đỉnh Ngọa Long trên núi Hang Múa và chiêm bái quần thể chùa Bái Đính thanh tịnh.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Quần thể Danh thắng Tràng An – Hang Múa – Phố cổ Hoa Lư',
        description:
          'Đón khách tại điểm hẹn, di chuyển đến khu du lịch sinh thái Tràng An ngồi thuyền tham quan Hang Sáng, Hang Tối, Hang Nấu Rượu. Buổi chiều leo 486 bậc đá chinh phục đỉnh Hang Múa ngắm toàn cảnh cánh đồng Tam Cốc. Tối dạo bộ Phố cổ Hoa Lư thưởng thức đặc sản dê núi cơm cháy.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Chùa Bái Đính – Cố đô Hoa Lư',
        description:
          'Tham quan chùa Bái Đính với hành lang La Hán dài nhất châu Á, tháp Bảo Thiên và tượng Phật Di Lặc bằng đồng. Buổi chiều viếng đền thờ vua Đinh Tiên Hoàng và vua Lê Đại Hành tại Cố đô Hoa Lư trước khi kết thúc hành trình.',
        image: '',
        images: [],
        order: 2,
      },
    ],
    services_included: [
      'Xe du lịch đời mới máy lạnh đưa đón suốt tuyến',
      '01 đêm khách sạn tiêu chuẩn 4 sao tại trung tâm Ninh Bình',
      '03 bữa ăn chính thực đơn đặc sản địa phương + 01 bữa sáng buffet',
      'Vé tham quan Tràng An, Hang Múa, Cố đô Hoa Lư và xe điện Bái Đính',
      'Hướng dẫn viên tiếng Việt suốt tuyến & bảo hiểm du lịch tối đa 50.000.000đ/vụ',
    ],
    services_excluded: [
      'Thuế VAT 8% theo quy định hiện hành',
      'Chi phí đồ uống trong bữa ăn và phụ thu phòng đơn',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Trải nghiệm ngồi thuyền nan qua 9 hang động tự nhiên tại Di sản kép Tràng An',
      'Check-in đỉnh Hang Múa ôm trọn tầm nhìn thung lũng Tam Cốc',
      'Thưởng thức ẩm thực dê núi Ninh Bình chuẩn vị',
    ],
    notes: 'Địa bàn thuộc tỉnh Ninh Bình mới (sau sáp nhập Hà Nam, Nam Định, Ninh Bình). Nên mang giày thể thao đế bám tốt khi leo Hang Múa.',
    status: 'ACTIVE',
  },
  {
    code: 'VN-MB-002',
    title: 'Du Thuyền Vịnh Hạ Long – Hang Sửng Sốt – Đảo Ti Tốp Đẳng Cấp 5 Sao',
    categoryName: 'Miền Bắc',
    category: 'DOMESTIC',
    region: 'Miền Bắc',
    destination_location: 'Quảng Ninh',
    duration: '2 Ngày 1 Đêm',
    original_price: 4590000,
    discount_percent: 12,
    price_child: 3200000,
    price_baby: 500000,
    is_flash_sale: false,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Tận hưởng kỳ nghỉ dưỡng sang trọng giữa lòng Di sản Thiên nhiên Thế giới Vịnh Hạ Long thuộc tỉnh <strong>Quảng Ninh</strong>. Du khách nghỉ đêm trên du thuyền 5 sao có ban công riêng, chèo kayak tại Hang Luồn, khám phá Hang Sửng Sốt và ngắm bình minh trên boong tàu.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Cảng Tuần Châu – Hang Sửng Sốt – Đảo Ti Tốp',
        description:
          'Làm thủ tục lên du thuyền 5 sao tại cảng tàu khách quốc tế Tuần Châu, thưởng thức bữa trưa hải sản khi tàu lướt qua hòn Chó Đá, hòn Đỉnh Hương, hòn Gà Chọi. Chiều thăm Hang Sửng Sốt và tắm biển, leo đỉnh núi đảo Ti Tốp ngắm toàn cảnh vịnh. Tối tham gia lớp học làm nem cuốn và câu mực đêm.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Chèo Kayak Hang Luồn – Lớp Thái Cực Quyền – Tuần Châu',
        description:
          'Tập Thái Cực Quyền đón bình minh trên sundeck. Sau bữa sáng nhẹ, du khách tự tay chèo kayak xuyên qua Hang Luồn khám phá hồ nước tĩnh lặng giữa núi đá vôi. Trả phòng, dùng bữa trưa sớm trước khi tàu cập bến Tuần Châu.',
        image: '',
        images: [],
        order: 2,
      },
    ],
    services_included: [
      '01 đêm nghỉ dưỡng cabin ban công riêng trên du thuyền 5 sao Hạ Long',
      '04 bữa ăn tiêu chuẩn cao cấp trên du thuyền (02 trưa, 01 tối, 01 sáng)',
      'Vé tham quan vịnh, hoạt động chèo kayak hoặc thuyền nan tại Hang Luồn',
      'Hướng dẫn viên song ngữ trên tàu và bảo hiểm du lịch trọn gói',
    ],
    services_excluded: [
      'Xe đưa đón khứ hồi từ Hà Nội (có hỗ trợ đặt xe Limousine phụ thu)',
      'Dịch vụ spa, massage và đồ uống quầy bar trên du thuyền',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Nghỉ đêm trên du thuyền 5 sao giữa vịnh di sản Quảng Ninh',
      'Chèo kayak xuyên Hang Luồn và chinh phục đỉnh đảo Ti Tốp',
      'Trải nghiệm tiệc hoàng hôn Sunset Party và câu mực đêm trên vịnh',
    ],
    notes: 'Tỉnh Quảng Ninh giữ nguyên địa giới hành chính. Du khách vui lòng mang theo CCCD/Hộ chiếu bản gốc để làm thủ tục lưu trú cảng vụ.',
    status: 'ACTIVE',
  },
  {
    code: 'VN-MB-003',
    title: 'Săn Mây Sa Pa – Chinh Phục Đỉnh Fansipan – Bản Cát Cát',
    categoryName: 'Miền Bắc',
    category: 'DOMESTIC',
    region: 'Miền Bắc',
    destination_location: 'Lào Cai',
    duration: '3 Ngày 2 Đêm',
    original_price: 3950000,
    discount_percent: 8,
    price_child: 2750000,
    price_baby: 400000,
    is_flash_sale: true,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Hành trình khám phá thị xã sương mù Sa Pa thuộc tỉnh <strong>Lào Cai</strong> (tỉnh mới hợp nhất từ Yên Bái và Lào Cai). Chinh phục Nóc nhà Đông Dương Fansipan ở độ cao 3.143m, dạo bước giữa bản Cát Cát bình yên của đồng bào H’Mông và chiêm ngưỡng ruộng bậc thang Mường Hoa hùng vĩ.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Thị xã Sa Pa – Bản Cát Cát – Thác Tiên Sa',
        description:
          'Đến trung tâm Sa Pa nhận phòng, nghỉ ngơi. Buổi chiều bách bộ tham quan bản Cát Cát, tìm hiểu nghề dệt thổ cẩm truyền thống của người H’Mông, check-in guồng nước khổng lồ và thác Tiên Sa. Tối tự do thưởng thức đồ nướng Sa Pa bên nhà thờ Đá.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Chinh phục Đỉnh Fansipan – Đỉnh đèo Ô Quy Hồ',
        description:
          'Di chuyển ra ga cáp treo Hoàng Liên, trải nghiệm tuyến cáp treo 3 dây lên đỉnh Fansipan, chiêm bái Đại Tượng Phật A Di Đà và chạm tay vào cột mốc 3.143m. Buổi chiều tham quan khu du lịch Cổng Trời Ô Quy Hồ săn hoàng hôn trên dãy Hoàng Liên Sơn.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Núi Hàm Rồng – Vườn Lan Đông Dương – Chợ Sa Pa',
        description:
          'Khám phá khu du lịch Núi Hàm Rồng, Sân Mây, Cổng Trời 1 & 2 ngắm toàn cảnh thị xã Sa Pa trong sương sớm. Mua sắm đặc sản nấm hương rừng, thịt trâu gác bếp tại chợ Sa Pa trước khi kết thúc tour.',
        image: '',
        images: [],
        order: 3,
      },
    ],
    services_included: [
      '02 đêm khách sạn 4 sao view núi tại trung tâm Sa Pa',
      '05 bữa ăn chính đặc sản Tây Bắc (lẩu cá hồi, thắng cố, lợn bản) + 02 bữa sáng',
      'Vé tham quan bản Cát Cát, Núi Hàm Rồng và xe đưa đón điểm tham quan',
      'Hướng dẫn viên bản địa am hiểu văn hóa vùng cao & bảo hiểm du lịch',
    ],
    services_excluded: [
      'Vé cáp treo Fansipan khứ hồi và tàu hỏa leo núi Mường Hoa',
      'Chi phí cá nhân, giặt ủi và thuế VAT',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Chạm tay vào cột mốc Nóc nhà Đông Dương Fansipan 3.143m',
      'Tìm hiểu văn hóa bản địa người H’Mông tại bản Cát Cát',
      'Thưởng thức lẩu cá tầm, cá hồi tươi sống đặc trưng vùng cao Lào Cai',
    ],
    notes: 'Tỉnh Lào Cai mới bao gồm địa bàn Lào Cai và Yên Bái cũ. Nhiệt độ trên đỉnh Fansipan thấp hơn thị trấn 8–10°C, quý khách cần mang áo ấm.',
    status: 'ACTIVE',
  },
  {
    code: 'VN-MB-004',
    title: 'Hành Trình Cao Nguyên Đá Đồng Văn – Sông Nho Quế – Cột Cờ Lũng Cú',
    categoryName: 'Miền Bắc',
    category: 'DOMESTIC',
    region: 'Miền Bắc',
    destination_location: 'Tuyên Quang',
    duration: '3 Ngày 2 Đêm',
    original_price: 4290000,
    discount_percent: 5,
    price_child: 3000000,
    price_baby: 450000,
    is_flash_sale: false,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Khám phá vùng địa đầu Tổ quốc tại Công viên Địa chất Toàn cầu Cao nguyên đá Đồng Văn, hiện thuộc địa bàn tỉnh <strong>Tuyên Quang</strong> (tỉnh mới hợp nhất từ Hà Giang và Tuyên Quang). Hành trình đưa du khách qua Cổng Trời Quản Bạ, Dinh thự Vua Mèo, Cột cờ Lũng Cú và đi thuyền trên dòng sông Nho Quế xanh ngọc bích qua hẻm Tu Sản.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Cổng Trời Quản Bạ – Núi Đôi Cô Tiên – Phố Cổ Đồng Văn',
        description:
          'Khởi hành theo cung đường Hạnh Phúc, dừng chân chụp ảnh tại Cổng Trời Quản Bạ, chiêm ngưỡng Núi Đôi Cô Tiên. Buổi chiều tham quan Dốc Thẩm Mã, Phố Cáo và Dinh thự họ Vương (Vua Mèo). Tối nghỉ đêm và dạo Phố cổ Đồng Văn.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Cột Cờ Lũng Cú – Đèo Mã Pí Lèng – Du Thuyền Sông Nho Quế',
        description:
          'Chinh phục Cột cờ Quốc gia Lũng Cú – điểm cực Bắc thiêng liêng của Tổ quốc. Buổi chiều vượt đèo Mã Pí Lèng – một trong tứ đại đỉnh đèo Việt Nam, xuống bến thuyền đi qua hẻm vực Tu Sản sâu nhất Đông Nam Á trên sông Nho Quế.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Làng Văn Hóa Lũng Cẩm – Nhà Của Pao – Mua Sắm Đặc Sản',
        description:
          'Ghé thăm thung lũng Sủng Là, tham quan Làng văn hóa Lũng Cẩm với ngôi nhà trình tường cổ trong phim "Chuyện của Pao". Mua sắm mật ong bạc hà, trà Shan Tuyết cổ thụ trước khi kết thúc chuyến đi.',
        image: '',
        images: [],
        order: 3,
      },
    ],
    services_included: [
      'Xe du lịch 16–29 chỗ chuyên tuyến đèo núi, tài xế giàu kinh nghiệm',
      '02 đêm khách sạn/homestay tiêu chuẩn tại Đồng Văn và Yên Minh',
      '05 bữa ăn chính đặc sản vùng cao (cháo ấu tẩu, gà đen, thắng dền) + 02 bữa sáng',
      'Vé tham quan tất cả các điểm + vé thuyền sông Nho Quế & xe trung chuyển',
    ],
    services_excluded: [
      'Đồ uống trong bữa ăn và chi phí cá nhân ngoài chương trình',
      'Thuế VAT 8%',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Chào cờ dưới lá cờ Tổ quốc 54m² tại Cột cờ Lũng Cú',
      'Du ngoạn thuyền trên sông Nho Quế xuyên hẻm vực Tu Sản hùng vĩ',
      'Chinh phục cung đèo Mã Pí Lèng huyền thoại',
    ],
    notes: 'Khu vực Đồng Văn – Hà Giang cũ nay thuộc tỉnh Tuyên Quang mới sau sáp nhập hành chính.',
    status: 'ACTIVE',
  },
  {
    code: 'VN-MB-005',
    title: 'Hành Trình Tinh Hoa Thủ Đô Hà Nội – Văn Miếu – Hoàng Thành Thăng Long',
    categoryName: 'Miền Bắc',
    category: 'DOMESTIC',
    region: 'Miền Bắc',
    destination_location: 'TP. Hà Nội',
    duration: '2 Ngày 1 Đêm',
    original_price: 2450000,
    discount_percent: 0,
    price_child: 1700000,
    price_baby: 250000,
    is_flash_sale: false,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Trải nghiệm chiều sâu văn hóa nghìn năm văn hiến tại <strong>TP. Hà Nội</strong>. Tour kết hợp tham quan các di tích lịch sử trọng điểm như Lăng Chủ tịch Hồ Chí Minh, Hoàng thành Thăng Long, Văn Miếu – Quốc Tử Giám cùng trải nghiệm ẩm thực phố cổ và show diễn thực cảnh Tinh hoa Bắc Bộ.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Lăng Bác – Chùa Một Cột – Hoàng Thành Thăng Long – Phố Cổ',
        description:
          'Buổi sáng viếng Lăng Chủ tịch Hồ Chí Minh, thăm Nhà sàn, Ao cá Bác Hồ và Chùa Một Cột. Buổi chiều khám phá khu di sản Hoàng thành Thăng Long và trải nghiệm xích lô dạo quanh 36 phố phường, hồ Hoàn Kiếm, đền Ngọc Sơn.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Văn Miếu Quốc Tử Giám – Làng Gốm Bát Tràng',
        description:
          'Tham quan Văn Miếu – Quốc Tử Giám, trường đại học đầu tiên của Việt Nam. Buổi chiều sang làng gốm cổ truyền Bát Tràng tham quan Bảo tàng Gốm và tự tay trải nghiệm chuốt gốm thủ công.',
        image: '',
        images: [],
        order: 2,
      },
    ],
    services_included: [
      '01 đêm khách sạn 4 sao khu vực Phố Cổ Hà Nội',
      'Xe đưa đón tham quan theo lịch trình + vé xích lô phố cổ',
      '03 bữa ăn đặc sản Hà Thành (bún chả, phở cuốn, chả cá Lã Vọng) + 01 buffet sáng',
      'Vé vào cửa các di tích lịch sử và hướng dẫn viên thuyết minh chuyên sâu',
    ],
    services_excluded: [
      'Chi phí tự làm gốm mang về tại Bát Tràng và thuế VAT',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Khám phá trọn vẹn các di sản văn hóa tiêu biểu của Thủ đô Hà Nội',
      'Dạo xích lô 36 phố phường và thưởng thức tinh hoa ẩm thực Hà Thành',
      'Trải nghiệm làm nghệ nhân gốm tại làng nghề Bát Tràng',
    ],
    notes: 'Quý khách ăn mặc lịch sự, trang nghiêm khi vào viếng Lăng Chủ tịch Hồ Chí Minh.',
    status: 'ACTIVE',
  },

  // --- MIỀN TRUNG (5 Tour) ---
  {
    code: 'VN-MT-001',
    title: 'Đà Nẵng – Bà Nà Hills – Phố Cổ Hội An – Rừng Dừa Bảy Mẫu',
    categoryName: 'Miền Trung',
    category: 'DOMESTIC',
    region: 'Miền Trung',
    destination_location: 'TP. Đà Nẵng',
    duration: '3 Ngày 2 Đêm',
    original_price: 4190000,
    discount_percent: 15,
    price_child: 2950000,
    price_baby: 400000,
    is_flash_sale: true,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Hành trình kết nối trọn vẹn những biểu tượng du lịch miền Trung ngay trong lòng <strong>TP. Đà Nẵng</strong> (đơn vị hành chính mới hợp nhất từ Quảng Nam và TP. Đà Nẵng). Check-in Cầu Vàng trên đỉnh Bà Nà Hills, chèo thuyền thúng tại rừng dừa Bảy Mẫu và thả hoa đăng lung linh tại Phố cổ Hội An.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Bán Đảo Sơn Trà – Chùa Linh Ứng – Biển Mỹ Khê',
        description:
          'Đón khách tại Đà Nẵng, tham quan Bán đảo Sơn Trà, viếng Chùa Linh Ứng Bãi Bụt với tượng Phật Quan Âm cao 67m. Buổi chiều tự do tắm biển Mỹ Khê. Tối du ngoạn ngắm Cầu Rồng và Cầu Tình Yêu bên sông Hàn.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Khu Du Lịch Sun World Bà Nà Hills – Cầu Vàng',
        description:
          'Khởi hành lên đỉnh Núi Chúa bằng tuyến cáp treo đạt nhiều kỷ lục thế giới. Check-in Cầu Vàng, vườn hoa Le Jardin D’Amour, hầm rượu Debay và vui chơi tại Fantasy Park. Dùng buffet trưa 5 sao trên đỉnh Bà Nà.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Ngũ Hành Sơn – Rừng Dừa Bảy Mẫu – Phố Cổ Hội An',
        description:
          'Tham quan danh thắng Ngũ Hành Sơn và làng đá mỹ nghệ Non Nước. Chiều trải nghiệm ngồi thuyền thúng xem múa thúng tại Rừng dừa Bảy Mẫu Cẩm Thanh, sau đó dạo bộ Chùa Cầu, Hội quán Phúc Kiến tại Phố cổ Hội An.',
        image: '',
        images: [],
        order: 3,
      },
    ],
    services_included: [
      '02 đêm khách sạn 4 sao gần biển Mỹ Khê, TP. Đà Nẵng',
      'Vé cáp treo Bà Nà Hills khứ hồi kèm 01 bữa trưa buffet trên Bà Nà',
      '04 bữa ăn chính đặc sản Đà Nẵng – Hội An (mì Quảng, cao lầu, bánh tráng cuốn thịt heo)',
      'Vé tham quan Ngũ Hành Sơn, Rừng dừa Bảy Mẫu, Phố cổ Hội An & xe đưa đón',
    ],
    services_excluded: [
      'Vé máy bay/tàu hỏa khứ hồi đến Đà Nẵng',
      'Vé tham quan Bảo tàng Sáp trên Bà Nà Hills và thuế VAT',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Check-in Cầu Vàng nổi tiếng thế giới tại Sun World Bà Nà Hills',
      'Trải nghiệm thuyền thúng Rừng dừa Bảy Mẫu và phố đèn lồng Hội An',
      'Tất cả điểm đến thuộc TP. Đà Nẵng mới sau khi hợp nhất Quảng Nam & Đà Nẵng',
    ],
    notes: 'Hội An và Rừng dừa Bảy Mẫu (thuộc Quảng Nam cũ) nay nằm trong địa giới TP. Đà Nẵng mới.',
    status: 'ACTIVE',
  },
  {
    code: 'VN-MT-002',
    title: 'Cố Đô Huế – Đại Nội – Chùa Thiên Mụ – Lăng Khải Định – Đầm Lập An',
    categoryName: 'Miền Trung',
    category: 'DOMESTIC',
    region: 'Miền Trung',
    destination_location: 'TP. Huế',
    duration: '3 Ngày 2 Đêm',
    original_price: 3490000,
    discount_percent: 10,
    price_child: 2450000,
    price_baby: 350000,
    is_flash_sale: false,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Lắng đọng cùng nét đẹp trầm mặc của vùng đất di sản <strong>TP. Huế</strong> (thành phố trực thuộc Trung ương). Tham quan quần thể Di tích Cố đô Huế, nghe ca Huế trên dòng sông Hương thơ mộng, khám phá kiến trúc độc đáo của Lăng Khải Định, Lăng Minh Mạng và check-in vịnh Lăng Cô – đầm Lập An.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Chùa Thiên Mụ – Đại Nội Hoàng Cung Huế – Ca Huế Sông Hương',
        description:
          'Tham quan Chùa Thiên Mụ bên bờ Bắc sông Hương với tháp Phước Duyên 7 tầng. Buổi chiều khám phá Đại Nội Huế: Ngọ Môn, Điện Thái Hòa, Tử Cấm Thành, Thế Miếu. Tối lên thuyền rồng thưởng thức Ca Huế và thả đèn hoa đăng.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Lăng Minh Mạng – Lăng Khải Định – Làng Hương Thủy Xuân',
        description:
          'Chiêm ngưỡng nghệ thuật kiến trúc cung đình triều Nguyễn tại Lăng Minh Mạng uy nghi và Lăng Khải Định tinh xảo nghệ thuật khảm sành sứ. Chiều check-in rực rỡ sắc màu tại Làng hương Thủy Xuân và đồi Vọng Cảnh.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Đầm Lập An – Biển Lăng Cô – Chợ Đông Ba',
        description:
          'Khởi hành tham quan đầm Lập An được ví như "Tuyệt tình cốc" xứ Huế và bãi biển Lăng Cô. Buổi chiều mua sắm mè xửng, tôm chua, nón lá bài thơ tại chợ Đông Ba trước khi kết thúc hành trình.',
        image: '',
        images: [],
        order: 3,
      },
    ],
    services_included: [
      '02 đêm khách sạn 4 sao trung tâm TP. Huế',
      '05 bữa ăn chính thực đơn ẩm thực cung đình & đặc sản Huế + 02 bữa sáng',
      'Vé tham quan Đại Nội, Lăng Minh Mạng, Lăng Khải Định và vé thuyền Ca Huế',
      'Xe du lịch máy lạnh đời mới & hướng dẫn viên am hiểu lịch sử triều Nguyễn',
    ],
    services_excluded: [
      'Vé xe điện trong Đại Nội và chi phí cá nhân',
      'Thuế VAT 8%',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Khám phá trọn vẹn Quần thể Di tích Cố đô Huế – Di sản Văn hóa Thế giới',
      'Nghe Ca Huế trên thuyền rồng sông Hương về đêm',
      'Check-in Làng hương Thủy Xuân và đầm Lập An thơ mộng',
    ],
    notes: 'TP. Huế là thành phố trực thuộc Trung ương, giữ nguyên tên gọi và địa giới.',
    status: 'ACTIVE',
  },
  {
    code: 'VN-MT-003',
    title: 'Kỳ Quan Vương Quốc Hang Động Phong Nha – Động Thiên Đường – Suối Moọc',
    categoryName: 'Miền Trung',
    category: 'DOMESTIC',
    region: 'Miền Trung',
    destination_location: 'Quảng Trị',
    duration: '3 Ngày 2 Đêm',
    original_price: 3890000,
    discount_percent: 8,
    price_child: 2720000,
    price_baby: 350000,
    is_flash_sale: false,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Hành trình khám phá di sản thiên nhiên thế giới Vườn Quốc gia Phong Nha – Kẻ Bàng thuộc tỉnh <strong>Quảng Trị</strong> (tỉnh mới hợp nhất từ Quảng Bình và Quảng Trị). Chiêm ngưỡng hệ thống thạch nhũ tráng lệ trong Động Thiên Đường, đi thuyền trên sông Son vào Động Phong Nha và trải nghiệm vui chơi tại Suối Nước Moọc.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Bãi Biển Nhật Lệ – Đồi Cát Quang Phú – Tượng Đài Mẹ Suốt',
        description:
          'Đón khách tại Đồng Hới, tham quan Quảng Bình Quan, Tượng đài Mẹ Suốt bên sông Nhật Lệ. Buổi chiều trải nghiệm trượt cát trên Đồi cát Quang Phú và tắm biển Nhật Lệ.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Động Thiên Đường – Khu Du Lịch Sinh Thái Suối Nước Moọc',
        description:
          'Khám phá Động Thiên Đường – "hoàng cung trong lòng đất" với hệ thống cầu gỗ dài 1km xuyên qua các khối thạch nhũ kỳ ảo. Buổi chiều chèo kayak, tắm suối mát lạnh giữa rừng nguyên sinh tại Suối Nước Moọc.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Động Phong Nha – Sông Son',
        description:
          'Lên thuyền ngược dòng sông Son xanh ngắt tiến vào Động Phong Nha, chiêm ngưỡng Hang Bi Ký, Hang Cô Tiên và dòng sông ngầm dài nhất thế giới trước khi dùng bữa trưa đặc sản cá trắm sông Son.',
        image: '',
        images: [],
        order: 3,
      },
    ],
    services_included: [
      '02 đêm khách sạn 4 sao ven biển Nhật Lệ',
      '05 bữa ăn chính đặc sản địa phương (bánh bột lọc, cá trắm sông Son, gà nướng chấm muối cheo)',
      'Vé tham quan Động Thiên Đường, Động Phong Nha, thuyền sông Son, xe điện và vé Suối Moọc',
      'Xe du lịch đời mới & hướng dẫn viên suốt tuyến',
    ],
    services_excluded: [
      'Chi phí trò chơi đu dây Zipline tại Sông Chày – Hang Tối',
      'Thuế VAT 8%',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Chiêm ngưỡng "Hoàng cung trong lòng đất" Động Thiên Đường',
      'Du thuyền trên dòng sông Son khám phá Động Phong Nha',
      'Tắm suối, chèo kayak giữa rừng nguyên sinh tại Suối Nước Moọc',
    ],
    notes: 'Khu vực Đồng Hới – Phong Nha (thuộc Quảng Bình cũ) nay thuộc tỉnh Quảng Trị mới sau sáp nhập.',
    status: 'ACTIVE',
  },
  {
    code: 'VN-MT-004',
    title: 'Thiên Đường Biển Đảo Nha Trang – VinWonders – Vịnh Vĩnh Hy – Hang Rái',
    categoryName: 'Miền Trung',
    category: 'DOMESTIC',
    region: 'Miền Trung',
    destination_location: 'Khánh Hòa',
    duration: '3 Ngày 2 Đêm',
    original_price: 4350000,
    discount_percent: 12,
    price_child: 3050000,
    price_baby: 450000,
    is_flash_sale: true,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Kỳ nghỉ biển đảo rực rỡ tại tỉnh <strong>Khánh Hòa</strong> (tỉnh mới hợp nhất từ Khánh Hòa và Ninh Thuận). Du khách vừa được vui chơi không giới hạn tại công viên giải trí VinWonders Nha Trang, vừa khám phá cung đường ven biển đẹp nhất Việt Nam qua Vịnh Vĩnh Hy, Hang Rái và vườn nho Ninh Thuận.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Tháp Bà Ponagar – Chùa Long Sơn – Tắm Bùn Khoáng Nóng',
        description:
          'Tham quan quần thể kiến trúc Chăm Pa cổ kính Tháp Bà Ponagar, viếng Chùa Long Sơn với tượng Kim Thân Phật Tổ. Buổi chiều thư giãn với dịch vụ tắm bùn khoáng nóng I-Resort.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Khám Phá Thế Giới Giải Trí VinWonders Nha Trang',
        description:
          'Vượt biển bằng cáp treo đến đảo Hòn Tre, trải nghiệm hàng trăm trò chơi cảm giác mạnh, công viên nước, thủy cung và thưởng thức siêu show thực cảnh Tata Show hoành tráng vào buổi tối.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Cung Đường Biển Vĩnh Hy – Hang Rái – Vườn Nho Thái An',
        description:
          'Di chuyển theo cung đường ven biển tuyệt đẹp tham quan Hang Rái với rạn san hô cổ hóa thạch độc đáo, đi tàu đáy kính ngắm san hô Vịnh Vĩnh Hy và hái nho tươi tại vườn nho Thái An.',
        image: '',
        images: [],
        order: 3,
      },
    ],
    services_included: [
      '02 đêm khách sạn 4 sao gần biển Trần Phú, Nha Trang',
      'Vé vui chơi trọn gói VinWonders Nha Trang + cáp treo khứ hồi',
      'Vé tham quan Tháp Bà, tắm bùn khoáng, Hang Rái, tàu đáy kính Vĩnh Hy',
      '05 bữa ăn chính hải sản tươi sống + 02 bữa sáng buffet',
    ],
    services_excluded: [
      'Vé máy bay/tàu hỏa đến Khánh Hòa và chi phí cá nhân',
      'Thuế VAT 8%',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Vui chơi trọn ngày tại VinWonders Nha Trang và xem Tata Show',
      'Khám phá Vịnh Vĩnh Hy – Hang Rái – Vườn nho trên cung đường biển',
      'Tất cả điểm đến đều nằm trọn trong tỉnh Khánh Hòa mới (Khánh Hòa + Ninh Thuận cũ)',
    ],
    notes: 'Vịnh Vĩnh Hy và Hang Rái (thuộc Ninh Thuận cũ) nay cùng thuộc tỉnh Khánh Hòa mới.',
    status: 'ACTIVE',
  },
  {
    code: 'VN-MT-005',
    title: 'Đà Lạt Ngàn Hoa – Thác Datanla – Đồi Chè Cầu Đất – Langbiang',
    categoryName: 'Miền Trung',
    category: 'DOMESTIC',
    region: 'Miền Trung',
    destination_location: 'Lâm Đồng',
    duration: '3 Ngày 2 Đêm',
    original_price: 3290000,
    discount_percent: 10,
    price_child: 2300000,
    price_baby: 300000,
    is_flash_sale: false,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Tận hưởng khí hậu se lạnh quanh năm tại thành phố ngàn hoa Đà Lạt thuộc tỉnh <strong>Lâm Đồng</strong> (tỉnh mới hợp nhất từ Đắk Nông, Lâm Đồng và Bình Thuận). Chinh phục đỉnh Langbiang huyền thoại, trải nghiệm máng trượt xuyên rừng tại thác Datanla và săn mây bình minh trên đồi chè Cầu Đất.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Quảng Trường Lâm Viên – Nhà Thờ Con Gà – Khu Du Lịch Langbiang',
        description:
          'Check-in biểu tượng hoa Dã Quỳ tại Quảng trường Lâm Viên, tham quan Nhà thờ Con Gà. Buổi chiều đi xe Jeep chinh phục đỉnh Radar núi Langbiang ngắm toàn cảnh suối Vàng, suối Bạc. Tối dạo chợ đêm Đà Lạt.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Đồi Chè Cầu Đất – Chùa Linh Phước – Thác Datanla',
        description:
          'Đón bình minh giữa những đồi chè xanh mướt tại Cầu Đất Farm. Viếng Chùa Linh Phước (Chùa Ve Chai) độc đáo. Buổi chiều trải nghiệm hệ thống máng trượt ống dài nhất Đông Nam Á tại thác Datanla và viếng Thiền viện Trúc Lâm.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Vườn Hoa Thành Phố – Mua Sắm Đặc Sản Mứt Đà Lạt',
        description:
          'Tham quan Vườn hoa Thành phố rực rỡ sắc màu bên hồ Xuân Hương, ghé cơ sở sản xuất mứt và trà Atiso thưởng thức miễn phí trước khi kết thúc tour.',
        image: '',
        images: [],
        order: 3,
      },
    ],
    services_included: [
      '02 đêm khách sạn 3–4 sao trung tâm Đà Lạt',
      '05 bữa ăn chính (buffet rau không giới hạn, lẩu gà lá é, cơm lam gà nướng)',
      'Vé tham quan các điểm theo lịch trình + vé xe Jeep Langbiang',
      'Xe du lịch đưa đón & hướng dẫn viên nhiệt tình suốt tuyến',
    ],
    services_excluded: [
      'Vé máng trượt thác Datanla và cáp treo Thiền viện Trúc Lâm',
      'Thuế VAT 8%',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Đi xe Jeep chinh phục đỉnh núi Langbiang huyền thoại',
      'Săn mây sớm tại Đồi chè Cầu Đất và check-in Chùa Ve Chai',
      'Thưởng thức buffet rau thủy canh tươi ngon đặc trưng Đà Lạt',
    ],
    notes: 'Tỉnh Lâm Đồng mới hợp nhất từ Lâm Đồng, Đắk Nông và Bình Thuận. Quý khách nên mang theo áo khoác ấm vào buổi tối.',
    status: 'ACTIVE',
  },

  // --- MIỀN NAM (5 Tour) ---
  {
    code: 'VN-MN-001',
    title: 'Thiên Đường Đảo Ngọc Phú Quốc – Grand World – Cáp Treo Hòn Thơm',
    categoryName: 'Miền Nam',
    category: 'DOMESTIC',
    region: 'Miền Nam',
    destination_location: 'An Giang',
    duration: '3 Ngày 2 Đêm',
    original_price: 5490000,
    discount_percent: 15,
    price_child: 3850000,
    price_baby: 500000,
    is_flash_sale: true,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Kỳ nghỉ biển đảo đẳng cấp tại Đặc khu Phú Quốc thuộc tỉnh <strong>An Giang</strong> (tỉnh mới hợp nhất từ Kiên Giang và An Giang). Trải nghiệm tuyến cáp treo 3 dây vượt biển dài nhất thế giới ra đảo Hòn Thơm, khám phá thành phố không ngủ Grand World và lặn ngắm san hô tại quần đảo An Thới.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Dinh Cậu – Chùa Hộ Quốc – Thành Phố Không Ngủ Grand World',
        description:
          'Đón khách tại sân bay Phú Quốc, viếng Dinh Cậu, Thiền viện Trúc Lâm Hộ Quốc hướng biển. Buổi chiều khám phá Grand World: dạo thuyền trên kênh đào Venice, check-in Huyền thoại Tre và xem nhạc nước Sắc màu Venice.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Cano Khám Phá 3 Đảo An Thới – Cáp Treo Hòn Thơm – Cầu Hôn',
        description:
          'Lên cano cao tốc tham quan Hòn Móng Tay, Hòn Gầm Ghì, lặn ngắm san hô tự nhiên. Buổi chiều vui chơi tại công viên nước Aquatopia trên đảo Hòn Thơm, đi cáp treo vượt biển về Thị trấn Hoàng Hôn ngắm Cầu Hôn (Kiss Bridge).',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Nhà Thùng Nước Mắm – Vườn Tiêu – Chợ Dương Đông',
        description:
          'Tham quan cơ sở sản xuất nước mắm truyền thống Phú Quốc, vườn tiêu Khu Tượng và mua sắm hải sản khô tại chợ Dương Đông trước khi ra sân bay.',
        image: '',
        images: [],
        order: 3,
      },
    ],
    services_included: [
      '02 đêm resort/khách sạn 4 sao gần biển tại Dương Đông, Phú Quốc',
      'Tour cano 3 đảo kèm dụng cụ lặn ngắm san hô + vé cáp treo Hòn Thơm khứ hồi',
      '05 bữa ăn chính đặc sản Phú Quốc (gỏi cá trích, bún quậy, hải sản tươi sống)',
      'Xe du lịch đưa đón suốt hành trình & hướng dẫn viên bản địa',
    ],
    services_excluded: [
      'Vé máy bay/tàu cao tốc khứ hồi đến Phú Quốc',
      'Vé xem show Kiss of the Sea và thuế VAT',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Trải nghiệm cáp treo 3 dây vượt biển dài nhất thế giới đến Hòn Thơm',
      'Đi cano cao tốc lặn ngắm san hô quần đảo An Thới',
      'Check-in Cầu Hôn và thành phố không ngủ Grand World',
    ],
    notes: 'Đặc khu Phú Quốc (thuộc Kiên Giang cũ) nay thuộc địa giới hành chính tỉnh An Giang mới.',
    status: 'ACTIVE',
  },
  {
    code: 'VN-MN-002',
    title: 'Cần Thơ Đô Thị Miền Sông Nước – Chợ Nổi Cái Răng – Cồn Sơn',
    categoryName: 'Miền Nam',
    category: 'DOMESTIC',
    region: 'Miền Nam',
    destination_location: 'TP. Cần Thơ',
    duration: '2 Ngày 1 Đêm',
    original_price: 2190000,
    discount_percent: 5,
    price_child: 1550000,
    price_baby: 200000,
    is_flash_sale: false,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Hòa mình vào nhịp sống miệt vườn sông nước Tây Đô tại <strong>TP. Cần Thơ</strong> (thành phố trực thuộc Trung ương mới hợp nhất từ Sóc Trăng, Hậu Giang và TP. Cần Thơ). Trải nghiệm đi thuyền trên Chợ nổi Cái Răng lúc bình minh, xem cá lóc bay tại Cồn Sơn và viếng Chùa Dơi kiến trúc Khmer cổ kính.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Bến Ninh Kiều – Cồn Sơn Trải Nghiệm Làm Bánh Dân Gian – Chùa Dơi',
        description:
          'Tham quan Nhà cổ Bình Thủy hơn 150 năm tuổi. Buổi chiều đi đò sang Cồn Sơn tham quan bè cá sông Hậu, xem màn trình diễn cá lóc bay độc đáo, hái trái cây tại vườn và tự tay làm bánh kẹp cuốn. Tối dạo Bến Ninh Kiều.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Chợ Nổi Cái Răng – Lò Hủ Tiếu Truyền Thống – Thiền Viện Trúc Lâm Phương Nam',
        description:
          '05h30 sáng lên thuyền khám phá Chợ nổi Cái Răng nhộn nhịp trên sông, thưởng thức hủ tiếu và cà phê ngay trên ghe. Ghé thăm lò hủ tiếu thủ công và viếng Thiền viện Trúc Lâm Phương Nam lớn nhất miền Tây.',
        image: '',
        images: [],
        order: 2,
      },
    ],
    services_included: [
      '01 đêm khách sạn 4 sao gần Bến Ninh Kiều, TP. Cần Thơ',
      'Thuyền tham quan Chợ nổi Cái Răng + đò sang Cồn Sơn',
      '03 bữa ăn chính đặc sản miền Tây (lẩu mắm, cá lóc nướng trui, bánh xèo củ hủ dừa)',
      'Vé tham quan các điểm, trải nghiệm làm bánh dân gian & hướng dẫn viên',
    ],
    services_excluded: [
      'Chi phí cá nhân, thức uống gọi thêm và thuế VAT',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Trải nghiệm ăn sáng trên ghe tại Chợ nổi Cái Răng lúc bình minh',
      'Xem cá lóc bay và làm bánh dân gian Nam Bộ tại Cồn Sơn',
      'Khám phá kiến trúc Nhà cổ Bình Thủy và Thiền viện Trúc Lâm Phương Nam',
    ],
    notes: 'TP. Cần Thơ mới hợp nhất từ TP. Cần Thơ, Sóc Trăng và Hậu Giang.',
    status: 'ACTIVE',
  },
  {
    code: 'VN-MN-003',
    title: 'Chinh Phục Nóc Nhà Nam Bộ Núi Bà Đen – Tòa Thánh Tây Ninh',
    categoryName: 'Miền Nam',
    category: 'DOMESTIC',
    region: 'Miền Nam',
    destination_location: 'Tây Ninh',
    duration: '1 Ngày',
    original_price: 990000,
    discount_percent: 10,
    price_child: 750000,
    price_baby: 0,
    is_flash_sale: true,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Hành trình hành hương và khám phá thiên nhiên trong ngày tại tỉnh <strong>Tây Ninh</strong> (tỉnh mới hợp nhất từ Long An và Tây Ninh). Chinh phục đỉnh núi Bà Đen cao 986m bằng hệ thống cáp treo hiện đại, chiêm bái tượng Phật Bà Tây Bổ Đà Sơn và tham quan Tòa Thánh Cao Đài uy nghi.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Khu Du Lịch Sun World Ba Den Mountain – Tòa Thánh Tây Ninh – Chùa Gò Kén',
        description:
          'Buổi sáng khởi hành đi Tây Ninh, đi tuyến cáp treo Vân Sơn lên đỉnh Núi Bà Đen ở độ cao 986m, chiêm bái tượng Phật Bà Tây Bổ Đà Sơn bằng đồng cao nhất châu Á và tượng Bồ Tát Di Lặc bằng đá sa thạch. Buổi chiều tham quan Tòa Thánh Tây Ninh và viếng Chùa Gò Kén cổ kính.',
        image: '',
        images: [],
        order: 1,
      },
    ],
    services_included: [
      'Xe du lịch máy lạnh đời mới đưa đón trọn gói',
      'Vé cổng khu du lịch Núi Bà Đen + vé cáp treo tuyến đỉnh Vân Sơn khứ hồi',
      '01 bữa trưa đặc sản Tây Ninh (bánh tráng phơi sương cuốn thịt luộc, bò tơ Tây Ninh)',
      'Hướng dẫn viên suốt tuyến, nước suối & bảo hiểm du lịch',
    ],
    services_excluded: [
      'Vé cáp treo tuyến Chùa Hang (nếu đi thêm) và chi phí cá nhân',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Chinh phục "Nóc nhà Nam Bộ" cao 986m bằng cáp treo hiện đại',
      'Chiêm bái Tòa Thánh Tây Ninh với kiến trúc tôn giáo độc đáo',
      'Thưởng thức đặc sản bò tơ và bánh tráng phơi sương Trảng Bàng',
    ],
    notes: 'Tỉnh Tây Ninh mới bao gồm địa bàn Long An và Tây Ninh cũ.',
    status: 'ACTIVE',
  },
  {
    code: 'VN-MN-004',
    title: 'Đất Mũi Cà Mau – Rừng Quốc Gia U Minh Hạ – Chợ Nổi Cà Mau',
    categoryName: 'Miền Nam',
    category: 'DOMESTIC',
    region: 'Miền Nam',
    destination_location: 'Cà Mau',
    duration: '2 Ngày 1 Đêm',
    original_price: 2690000,
    discount_percent: 8,
    price_child: 1880000,
    price_baby: 250000,
    is_flash_sale: false,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Hành trình về điểm cực Nam thiêng liêng của Tổ quốc tại tỉnh <strong>Cà Mau</strong> (tỉnh mới hợp nhất từ Bạc Liêu và Cà Mau). Check-in Cột mốc tọa độ Quốc gia GPS 0001 tại Đất Mũi, xuyên rừng đước Năm Căn bằng cano và trải nghiệm ăn ong gác kèo tại Vườn Quốc gia U Minh Hạ.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Khám Phá Đất Mũi Cà Mau – Cột Mốc Tọa Độ GPS 0001 – Đền Thờ Lạc Long Quân',
        description:
          'Di chuyển đến Khu du lịch Quốc gia Mũi Cà Mau, chụp ảnh lưu niệm tại Cột mốc tọa độ GPS 0001, biểu tượng con tàu hướng ra biển Đông, cột cờ Hà Nội tại Mũi Cà Mau và viếng Đền thờ Lạc Long Quân. Buổi chiều đi cano xuyên rừng ngập mặn Năm Căn.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Vườn Quốc Gia U Minh Hạ – Khu Lưu Niệm Nghệ Thuật Đờn Ca Tài Tử',
        description:
          'Tham quan Vườn Quốc gia U Minh Hạ, lên đài quan sát ngắm toàn cảnh rừng tràm bạt ngàn và thưởng thức đặc sản cá lóc nướng trui, mật ong rừng. Buổi chiều ghé khu lưu niệm nghệ thuật Đờn ca tài tử Nam Bộ và nhạc sĩ Cao Văn Lầu.',
        image: '',
        images: [],
        order: 2,
      },
    ],
    services_included: [
      '01 đêm khách sạn 4 sao tại trung tâm Cà Mau',
      '03 bữa ăn chính đặc sản Đất Mũi (cua biển Năm Căn, ba khía, vọp nướng mỡ hành)',
      'Vé tham quan Khu du lịch Đất Mũi, cano xuyên rừng đước và VQG U Minh Hạ',
      'Xe du lịch đời mới & hướng dẫn viên chuyên tuyến miền Tây',
    ],
    services_excluded: [
      'Chi phí cá nhân, thức uống gọi thêm và thuế VAT',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Chạm tay vào Cột mốc tọa độ Quốc gia GPS 0001 nơi cực Nam Tổ quốc',
      'Đi cano xuyên hệ sinh thái rừng ngập mặn Năm Căn',
      'Thưởng thức cua biển Cà Mau chính hiệu',
    ],
    notes: 'Tỉnh Cà Mau mới hợp nhất từ Bạc Liêu và Cà Mau cũ.',
    status: 'ACTIVE',
  },
  {
    code: 'VN-MN-005',
    title: 'Sài Gòn Ký Ức & Hiện Đại – Địa Đạo Củ Chi – Cần Giờ Đảo Khỉ',
    categoryName: 'Miền Nam',
    category: 'DOMESTIC',
    region: 'Miền Nam',
    destination_location: 'TP. Hồ Chí Minh',
    duration: '2 Ngày 1 Đêm',
    original_price: 2250000,
    discount_percent: 10,
    price_child: 1580000,
    price_baby: 200000,
    is_flash_sale: false,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Khám phá hai sắc thái đối lập đầy cuốn hút của <strong>TP. Hồ Chí Minh</strong> (đô thị đặc biệt mới hợp nhất từ Bình Dương, Bà Rịa - Vũng Tàu và TP. Hồ Chí Minh). Một ngày ngược dòng lịch sử dưới lòng đất thép Địa đạo Củ Chi, một ngày hòa mình vào Khu dự trữ sinh quyển rừng ngập mặn Cần Giờ xanh mát.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Địa Đạo Củ Chi – Dinh Độc Lập – Bưu Điện Trung Tâm Thành Phố',
        description:
          'Buổi sáng tham quan khu di tích lịch sử Địa đạo Củ Chi, khám phá hệ thống đường hầm bí mật dài hơn 200km, thưởng thức khoai mì chấm muối vừng. Buổi chiều tham quan Dinh Độc Lập, Bưu điện Trung tâm Sài Gòn và dạo phố đi bộ Nguyễn Huệ.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Khu Dự Trữ Sinh Quyển Cần Giờ – Đảo Khỉ – Chiến Khu Rừng Sác',
        description:
          'Khởi hành đi Cần Giờ, tham quan Lâm viên Cần Giờ (Đảo Khỉ) với hơn 2.000 cá thể khỉ đuôi dài tự nhiên, đi cano xuyên rừng ngập mặn vào Chiến khu Rừng Sác. Buổi chiều mua sắm hải sản tươi sống tại chợ Hàng Dương.',
        image: '',
        images: [],
        order: 2,
      },
    ],
    services_included: [
      '01 đêm khách sạn 4 sao trung tâm Quận 1, TP. Hồ Chí Minh',
      '03 bữa ăn chính (đặc sản tơ hồng Củ Chi, hải sản Cần Giờ) + 01 buffet sáng',
      'Vé tham quan Địa đạo Củ Chi, Dinh Độc Lập, Đảo Khỉ Cần Giờ và cano Rừng Sác',
      'Xe du lịch đưa đón & hướng dẫn viên thuyết minh suốt tuyến',
    ],
    services_excluded: [
      'Chi phí bắn súng thể thao quốc phòng tại Củ Chi và thuế VAT',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Trải nghiệm chui hầm địa đạo tại "Đất thép thành đồng" Củ Chi',
      'Đi cano xuyên rừng ngập mặn Cần Giờ – Khu dự trữ sinh quyển thế giới',
      'Khám phá kiến trúc biểu tượng ngay trung tâm TP. Hồ Chí Minh',
    ],
    notes: 'TP. Hồ Chí Minh mới hợp nhất từ Bình Dương, Bà Rịa - Vũng Tàu và TP.HCM cũ.',
    status: 'ACTIVE',
  },

  // =========================================================================
  // II. TOUR NƯỚC NGOÀI (25 TOUR — TRONG 1 QUỐC GIA, TỐI ĐA 2 TỈNH/BANG LIỀN KỀ)
  // =========================================================================

  // --- CHÂU Á (9 Tour) ---
  {
    code: 'INT-AS-001',
    title: 'Nhật Bản Cung Đường Vàng: Tokyo – Yamanashi (Núi Phú Sĩ)',
    categoryName: 'Châu Á',
    category: 'INTERNATIONAL',
    region: 'Châu Á',
    destination_location: 'Tokyo – Yamanashi (Nhật Bản)',
    duration: '5 Ngày 4 Đêm',
    original_price: 27990000,
    discount_percent: 8,
    price_child: 22390000,
    price_baby: 5500000,
    is_flash_sale: true,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Hành trình khám phá trái tim xứ Phù Tang tại thủ đô <strong>Tokyo</strong> và tỉnh <strong>Yamanashi</strong> liền kề. Chiêm ngưỡng biểu tượng núi Phú Sĩ hùng vĩ từ trạm 5, dạo bước ngôi làng cổ Oshino Hakkai, mặc Yukata tắm khoáng nóng Onsen truyền thống và mua sắm sầm uất tại Shinjuku, Ginza.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Narita (Tokyo)',
        description:
          'Đáp chuyến bay đến sân bay Narita, xe đón đoàn về nhận phòng khách sạn tại Tokyo nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Tokyo – Chùa Cổ Asakusa Kannon – Tháp Tokyo Skytree – Odaiba',
        description:
          'Viếng chùa cổ Sensoji (Asakusa Kannon) với chiếc đèn lồng đỏ khổng lồ Kaminarimon, chụp ảnh tháp truyền hình Tokyo Skytree từ bờ sông Sumida. Chiều tham quan vịnh nhân tạo Odaiba và tượng Nữ thần Tự do phiên bản Tokyo.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Tokyo – Yamanashi – Núi Phú Sĩ – Làng Cổ Oshino Hakkai',
        description:
          'Di chuyển sang tỉnh Yamanashi liền kề, lên trạm 5 Núi Phú Sĩ (tùy điều kiện thời tiết). Tham quan làng cổ Oshino Hakkai với 8 hồ nước ngầm trong vắt dưới chân núi. Tối trải nghiệm tắm Onsen và thưởng thức bữa tối chân cua tuyết.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Yamanashi – Hồ Kawaguchiko – Mua Sắm Shinjuku (Tokyo)',
        description:
          'Ngắm cảnh hồ Kawaguchiko soi bóng núi Phú Sĩ, trải nghiệm hái trái cây theo mùa tại vườn nông sản Yamanashi. Trở lại Tokyo tự do mua sắm tại thiên đường điện tử Akihabara và khu phố Shinjuku.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Hoàng Cung Tokyo – Sân Bay Narita – Việt Nam',
        description:
          'Chụp ảnh bên ngoài Hoàng cung Tokyo và cầu Nijubashi trước khi ra sân bay Narita đáp chuyến bay về Việt Nam.',
        image: '',
        images: [],
        order: 5,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Tokyo (bao gồm 23kg hành lý ký gửi)',
      '04 đêm khách sạn 3–4 sao tại Tokyo và khu vực Phú Sĩ (Yamanashi)',
      'Lệ phí visa nhập cảnh Nhật Bản và bảo hiểm du lịch quốc tế mức 1 tỷ VNĐ',
      'Các bữa ăn theo chương trình (bò Kobe nướng, cua tuyết) & vé tham quan',
    ],
    services_excluded: [
      'Tiền bồi dưỡng (tip) cho hướng dẫn viên và tài xế địa phương (7 USD/ngày)',
      'Chi phí cá nhân và phụ thu phòng đơn',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Chinh phục trạm 5 Núi Phú Sĩ và tham quan làng cổ Oshino Hakkai tại Yamanashi',
      'Trải nghiệm tắm khoáng nóng Onsen truyền thống Nhật Bản',
      'Khám phá trọn vẹn văn hóa truyền thống và hiện đại của thủ đô Tokyo',
    ],
    notes: 'Hành trình gói gọn trong 2 địa phương liền kề là Tokyo và tỉnh Yamanashi.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-AS-002',
    title: 'Cố Đô Nhật Bản: Osaka – Kyoto – Rừng Trúc Arashiyama',
    categoryName: 'Châu Á',
    category: 'INTERNATIONAL',
    region: 'Châu Á',
    destination_location: 'Osaka – Kyoto (Nhật Bản)',
    duration: '5 Ngày 4 Đêm',
    original_price: 26900000,
    discount_percent: 10,
    price_child: 21520000,
    price_baby: 5000000,
    is_flash_sale: false,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Đắm chìm trong không gian văn hóa truyền thống vùng Kansai qua hai tỉnh liền kề <strong>Osaka</strong> và <strong>Kyoto</strong> (Nhật Bản). Chiêm ngưỡng Chùa Vàng Kinkaku-ji, đền ngàn cổng đỏ Fushimi Inari, rừng trúc Arashiyama thơ mộng và thưởng thức thiên đường ẩm thực đường phố Dotonbori.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Kansai (Osaka)',
        description:
          'Bay đến sân bay quốc tế Kansai (Osaka), xe đón đoàn về khách sạn nhận phòng nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Khám Phá Kyoto – Chùa Vàng Kinkaku-ji – Rừng Trúc Arashiyama',
        description:
          'Di chuyển sang cố đô Kyoto liền kề, tham quan Chùa Vàng Kinkaku-ji dát vàng rực rỡ soi bóng xuống hồ Gương. Buổi chiều dạo bước dưới hàng trúc xanh ngắt tại Arashiyama và cầu Togetsukyo.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Đền Fushimi Inari Taisha – Chùa Thanh Thủy Kiyomizu-dera – Phố Cổ Gion',
        description:
          'Check-in đường hầm hàng nghìn cổng Torii đỏ rực tại đền Fushimi Inari Taisha, viếng chùa Thanh Thủy Kiyomizu-dera bằng gỗ cổ kính và dạo phố cổ Gion tìm hiểu văn hóa Geisha.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Lâu Đài Osaka – Khu Phố Ẩm Thực Shinsaibashi & Dotonbori',
        description:
          'Trở lại Osaka tham quan Lâu đài Osaka uy nghi giữa công viên thành cổ. Buổi chiều tự do mua sắm tại phố Shinsaibashi và thưởng thức bạch tuộc nướng Takoyaki tại Dotonbori.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Mua Sắm Rinku Premium Outlets – Sân Bay Kansai – Việt Nam',
        description:
          'Tự do mua sắm hàng hiệu giảm giá tại Rinku Premium Outlets gần sân bay trước khi đáp chuyến bay về nước.',
        image: '',
        images: [],
        order: 5,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi đến Osaka (Kansai) kèm hành lý ký gửi',
      '04 đêm khách sạn 3–4 sao tại Osaka và Kyoto',
      'Visa Nhật Bản, vé tham quan các đền chùa, bữa ăn theo chương trình và bảo hiểm',
    ],
    services_excluded: [
      'Tiền tip cho HDV & tài xế (7 USD/ngày) và chi phí cá nhân',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Chiêm ngưỡng Chùa Vàng Kinkaku-ji và ngàn cổng Torii tại cố đô Kyoto',
      'Khám phá Lâu đài Osaka và thiên đường ẩm thực Dotonbori',
      'Di chuyển cực ngắn giữa hai tỉnh giáp ranh Osaka và Kyoto',
    ],
    notes: 'Hành trình tập trung chuyên sâu tại vùng Kansai (Osaka và Kyoto).',
    status: 'ACTIVE',
  },
  {
    code: 'INT-AS-003',
    title: 'Hàn Quốc Năng Động: Seoul – Công Viên Everland – Đảo Nami (Gangwon)',
    categoryName: 'Châu Á',
    category: 'INTERNATIONAL',
    region: 'Châu Á',
    destination_location: 'Seoul – Gangwon (Hàn Quốc)',
    duration: '5 Ngày 4 Đêm',
    original_price: 15990000,
    discount_percent: 12,
    price_child: 12790000,
    price_baby: 3500000,
    is_flash_sale: true,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Khám phá xứ sở Kim Chi qua thủ đô <strong>Seoul</strong> và tỉnh <strong>Gangwon</strong> liền kề. Dạo bước dưới hàng cây ngân hạnh lãng mạn trên đảo Nami, mặc Hanbok chụp ảnh tại Cung điện Gyeongbokgung và thỏa sức vui chơi tại công viên giải trí hàng đầu châu Á Everland.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Incheon (Seoul)',
        description:
          'Bay đến sân bay quốc tế Incheon, đoàn ăn sáng món mì Udon truyền thống, tham quan Quảng trường Gwanghwamun và suối nhân tạo Cheonggyecheon.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Đảo Nami (Tỉnh Gangwon) – Tháp Truyền Hình Namsan Seoul',
        description:
          'Di chuyển sang thành phố Chuncheon thuộc tỉnh Gangwon liền kề, đi phà sang Đảo Nami thơ mộng. Chiều quay về Seoul tham quan Tháp Namsan và hàng rào khóa tình yêu.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Cung Điện Gyeongbokgung – Làng Cổ Bukchon Hanok – Lớp Học Kim Chi',
        description:
          'Mặc trang phục truyền thống Hanbok tham quan Cung điện Hoàng gia Gyeongbokgung, Bảo tàng Dân gian Quốc gia và Làng cổ Bukchon Hanok. Trải nghiệm tự tay muối kim chi và mặc Hanbok chụp ảnh.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Công Viên Giải Trí Everland – Khu Mua Sắm Myeongdong',
        description:
          'Vui chơi trọn ngày tại công viên chủ đề Everland với vườn hoa bốn mùa, tàu lượn siêu tốc T-Express và Safari thế giới động vật hoang dã. Tối tự do mua sắm mỹ phẩm tại phố Myeongdong.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Thư Viện Starfield COEX – Sân Bay Incheon – Việt Nam',
        description:
          'Check-in thư viện khổng lồ Starfield trong trung tâm COEX Mall và mua sắm đặc sản nhân sâm, nấm linh chi trước khi ra sân bay về Việt Nam.',
        image: '',
        images: [],
        order: 5,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Seoul (Incheon) kèm 20kg hành lý ký gửi',
      '04 đêm khách sạn 3–4 sao tại Seoul',
      'Visa Hàn Quốc, vé phà Đảo Nami, vé vào cửa Everland và Cung điện Gyeongbokgung',
      'Các bữa ăn đặc sản Hàn Quốc (gà hầm sâm, thịt nướng BBQ, cá nướng) & bảo hiểm',
    ],
    services_excluded: [
      'Tiền tip cho HDV & tài xế (6 USD/ngày) và chi phí cá nhân',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Dạo bước Đảo Nami lãng mạn tại tỉnh Gangwon',
      'Trải nghiệm mặc Hanbok tại Cung điện Gyeongbokgung và học làm Kim Chi',
      'Vui chơi không giới hạn tại công viên giải trí Everland',
    ],
    notes: 'Hành trình kết nối thủ đô Seoul và tỉnh Gangwon liền kề.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-AS-004',
    title: 'Thái Lan Xứ Sở Chùa Vàng: Bangkok – Pattaya (Chonburi)',
    categoryName: 'Châu Á',
    category: 'INTERNATIONAL',
    region: 'Châu Á',
    destination_location: 'Bangkok – Chonburi (Thái Lan)',
    duration: '5 Ngày 4 Đêm',
    original_price: 7990000,
    discount_percent: 15,
    price_child: 6390000,
    price_baby: 2000000,
    is_flash_sale: true,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Hành trình kinh điển khám phá thủ đô <strong>Bangkok</strong> và thành phố biển Pattaya thuộc tỉnh <strong>Chonburi</strong> liền kề (Thái Lan). Tắm biển đảo san hô Koh Larn, chiêm bái Chùa Phật Vàng Wat Traimit, dạo thuyền sông Chao Phraya và thưởng thức buffet tối trên tòa nhà Baiyoke Sky 86 tầng.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Bangkok – Thành Phố Biển Pattaya (Chonburi)',
        description:
          'Bay đến Bangkok, xe đón đoàn khởi hành đi Pattaya thuộc tỉnh Chonburi. Tham quan Chợ nổi Bốn Miền Pattaya thưởng thức ẩm thực đường phố Thái Lan.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Đảo San Hô Koh Larn – Trân Bảo Phật Sơn – Alcazar Show',
        description:
          'Đi cano cao tốc ra đảo Koh Larn tự do tắm biển, tham gia dù lượn, lặn biển. Buổi chiều chiêm ngưỡng núi Phật Vàng Khao Chee Chan (Trân Bảo Phật Sơn) và thưởng thức chương trình nghệ thuật chuyển giới Alcazar Show.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Pattaya – Thành Phố Cổ Muang Boran – Về Lại Bangkok',
        description:
          'Trở về Bangkok, tham quan quần thể kiến trúc Muang Boran tái hiện thu nhỏ các cung điện, đền đài cổ kính của Thái Lan. Tối dạo chợ đêm Jodd Fairs.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Dạo Thuyền Sông Chao Phraya – Chùa Thuyền Wat Yannawa – Baiyoke Sky',
        description:
          'Du thuyền trên dòng sông huyền thoại Chao Phraya ngắm Chùa Bình Minh Wat Arun, viếng Chùa Thuyền Wat Yannawa. Dùng bữa trưa buffet quốc tế tại tòa nhà 86 tầng Baiyoke Sky, chiều tự do mua sắm tại Central World, Big C.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Chùa Phật Vàng Wat Traimit – Sân Bay Bangkok – Việt Nam',
        description:
          'Viếng Chùa Phật Vàng Wat Traimit với pho tượng Phật bằng vàng khối nặng 5,5 tấn trước khi ra sân bay về Việt Nam.',
        image: '',
        images: [],
        order: 5,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Bangkok (20kg hành lý ký gửi)',
      '02 đêm khách sạn 4 sao tại Pattaya + 02 đêm khách sạn 4 sao tại Bangkok',
      'Buffet tòa nhà Baiyoke Sky, vé Alcazar Show, cano đảo Koh Larn và các bữa ăn',
      'Hướng dẫn viên tiếng Việt suốt tuyến & bảo hiểm du lịch quốc tế',
    ],
    services_excluded: [
      'Tiền tip cho HDV & tài xế địa phương (5 USD/ngày) và chi phí cá nhân',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Thưởng thức buffet quốc tế ngắm toàn cảnh Bangkok từ tầng 86 Baiyoke Sky',
      'Tắm biển đảo san hô Koh Larn và xem Alcazar Show tại Pattaya (Chonburi)',
      'Miễn visa cho công dân Việt Nam mang hộ chiếu còn hạn trên 6 tháng',
    ],
    notes: 'Pattaya là thành phố thuộc tỉnh Chonburi, giáp ranh vùng đô thị Bangkok.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-AS-005',
    title: 'Trung Quốc Huyền Ảo: Trương Gia Giới – Phượng Hoàng Cổ Trấn (Hồ Nam)',
    categoryName: 'Châu Á',
    category: 'INTERNATIONAL',
    region: 'Châu Á',
    destination_location: 'Hồ Nam (Trung Quốc)',
    duration: '5 Ngày 4 Đêm',
    original_price: 14990000,
    discount_percent: 10,
    price_child: 11990000,
    price_baby: 3000000,
    is_flash_sale: false,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Hành trình khám phá chốn bồng lai tiên cảnh trọn vẹn trong tỉnh <strong>Hồ Nam</strong> (Trung Quốc). Chinh phục đỉnh Thiên Môn Sơn với cổng trời kỳ vĩ, trải nghiệm cầu kính Đại Hiệp Cốc treo lơ lửng giữa hẻm núi và dạo thuyền ngắm phố cổ ngàn năm Phượng Hoàng Cổ Trấn lung linh bên dòng Đà Giang.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Trương Gia Giới (Tỉnh Hồ Nam)',
        description:
          'Đáp chuyến bay đến Trương Gia Giới thuộc tỉnh Hồ Nam, xe đón đoàn về khách sạn nhận phòng, tự do khám phá ẩm thực địa phương về đêm.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Công Viên Rừng Quốc Gia Thiên Môn Sơn – Sạn Đạo Kính',
        description:
          'Trải nghiệm tuyến cáp treo dài nhất thế giới lên đỉnh Thiên Môn Sơn, đi bộ trên con đường kính Sạn Đạo Kính bám sát vách đá dựng đứng, vượt 999 bậc thang lên Cổng Trời Thiên Môn và chiêm ngưỡng cung đường 99 khúc cua.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Cầu Kính Đại Hiệp Cốc – Phượng Hoàng Cổ Trấn',
        description:
          'Thử thách lòng can đảm trên Cầu Kính Trương Gia Giới bắc qua hẻm núi sâu 300m. Buổi chiều di chuyển đến Phượng Hoàng Cổ Trấn (cùng tỉnh Hồ Nam), ngắm cảnh cổ trấn lên đèn rực rỡ bên cầu Hồng Kiều.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Dạo Thuyền Sông Đà Giang – Lầu Phong Thúy Hồng Kiều – Vũ Lăng Nguyên',
        description:
          'Ngồi thuyền xuôi dòng Đà Giang ngắm dãy nhà sàn cổ Điếu Cước Lầu, tháp Vạn Danh và Bắc Môn Thành Cổ. Chiều quay về khu Vũ Lăng Nguyên tham quan phố Khê Bố.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Hồ Bảo Phong – Sân Bay Trương Gia Giới – Việt Nam',
        description:
          'Du thuyền trên hồ Bảo Phong giữa non xanh nước biếc trước khi ra sân bay đáp chuyến bay về Việt Nam.',
        image: '',
        images: [],
        order: 5,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi đến Trương Gia Giới kèm hành lý ký gửi',
      '04 đêm khách sạn 4 sao tiêu chuẩn địa phương tại Trương Gia Giới và Phượng Hoàng Cổ Trấn',
      'Visa đoàn Trung Quốc, vé cáp treo Thiên Môn Sơn, vé Cầu Kính và thuyền sông Đà Giang',
      'Các bữa ăn đặc sản Hồ Nam & bảo hiểm du lịch quốc tế',
    ],
    services_excluded: [
      'Tiền tip cho HDV & tài xế (5 USD/ngày) và show diễn Thiên Cổ Tình',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Chinh phục Cổng Trời Thiên Môn Sơn và Cầu Kính Đại Hiệp Cốc',
      'Ngắm trọn vẻ đẹp cổ kính hơn 1.300 năm tuổi của Phượng Hoàng Cổ Trấn',
      'Toàn bộ hành trình gói gọn trong tỉnh Hồ Nam giúp tối ưu thời gian di chuyển',
    ],
    notes: 'Cả Trương Gia Giới và Phượng Hoàng Cổ Trấn (châu tự trị Tương Tây) đều trực thuộc tỉnh Hồ Nam.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-AS-006',
    title: 'Trung Quốc Phồn Hoa: Thượng Hải – Hàng Châu (Chiết Giang)',
    categoryName: 'Châu Á',
    category: 'INTERNATIONAL',
    region: 'Châu Á',
    destination_location: 'Thượng Hải – Chiết Giang (Trung Quốc)',
    duration: '5 Ngày 4 Đêm',
    original_price: 16900000,
    discount_percent: 8,
    price_child: 13520000,
    price_baby: 3500000,
    is_flash_sale: false,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Hành trình kết nối siêu đô thị hiện đại <strong>Thượng Hải</strong> và thủ phủ thơ mộng Hàng Châu thuộc tỉnh <strong>Chiết Giang</strong> liền kề (Trung Quốc). Du ngoạn Tây Hồ Tam Đàn Ấn Nguyệt, khám phá cổ trấn nước Ô Trấn, check-in Bến Thượng Hải và tháp truyền hình Minh Châu Phương Đông.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Thượng Hải – Phố Đi Bộ Nam Kinh',
        description:
          'Bay đến Thượng Hải, tham quan Miếu Thành Hoàng cổ kính và tự do dạo phố thương mại sầm uất Nam Kinh Lộ.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Bến Thượng Hải – Tháp Minh Châu Phương Đông – Khu Phố Tân Thiên Địa',
        description:
          'Chiêm ngưỡng quần thể kiến trúc châu Âu tại Bến Thượng Hải đối diện khu tài chính Phố Đông hiện đại với tháp Minh Châu Phương Đông, tháp Kim Mậu. Chiều dạo khu phố nghệ thuật Tân Thiên Địa.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Thượng Hải – Cổ Trấn Nước Ô Trấn (Tỉnh Chiết Giang)',
        description:
          'Di chuyển sang tỉnh Chiết Giang liền kề, khám phá thủy trấn Ô Trấn – "Venice phương Đông" với những cây cầu đá cổ, kênh đào uốn lượn và xưởng nhuộm vải chàm truyền thống.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Hàng Châu – Du Thuyền Tây Hồ – Miếu Nhạc Phi – Đồi Trà Long Tỉnh',
        description:
          'Ngồi thuyền thưởng ngoạn Tây Hồ Hàng Châu với Tô Đê, Đoạn Kiều, Tam Đàn Ấn Nguyệt. Viếng Miếu Nhạc Phi và thưởng thức trà xanh Long Tỉnh trứ danh.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Hàng Châu – Sân Bay Quốc Tế – Việt Nam',
        description:
          'Dạo phố cổ Thanh Hà Phường mua sắm tơ lụa Hàng Châu trước khi ra sân bay đáp chuyến bay về Việt Nam.',
        image: '',
        images: [],
        order: 5,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi kèm hành lý ký gửi',
      '04 đêm khách sạn 4 sao tại Thượng Hải, Ô Trấn và Hàng Châu',
      'Visa Trung Quốc, vé tham quan Ô Trấn, du thuyền Tây Hồ và các bữa ăn',
      'Hướng dẫn viên tiếng Việt suốt tuyến & bảo hiểm du lịch quốc tế',
    ],
    services_excluded: [
      'Tiền tip cho HDV & tài xế (5 USD/ngày) và show diễn Tống Thành Thiên Cổ Tình',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Du ngoạn Tây Hồ Hàng Châu và thủy trấn ngàn năm Ô Trấn (tỉnh Chiết Giang)',
      'Check-in Bến Thượng Hải hoa lệ bậc nhất châu Á',
      'Thưởng thức trà Long Tỉnh và khám phá văn hóa tơ lụa Giang Nam',
    ],
    notes: 'Ô Trấn (Gia Hưng) và Hàng Châu đều thuộc tỉnh Chiết Giang, giáp ranh TP. Thượng Hải.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-AS-007',
    title: 'Đài Loan Trọn Vẹn: Đài Bắc – Đào Viên – Phố Cổ Thập Phần',
    categoryName: 'Châu Á',
    category: 'INTERNATIONAL',
    region: 'Châu Á',
    destination_location: 'Đài Bắc – Đào Viên (Đài Loan)',
    duration: '4 Ngày 3 Đêm',
    original_price: 12990000,
    discount_percent: 12,
    price_child: 10390000,
    price_baby: 2800000,
    is_flash_sale: true,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Khám phá nét giao thoa văn hóa đặc sắc tại miền Bắc Đài Loan qua hai thành phố liền kề <strong>Đài Bắc</strong> và <strong>Đào Viên</strong>. Thả đèn trời cầu phúc trên đường ray phố cổ Thập Phần, check-in tòa tháp biểu tượng Taipei 101, công viên địa chất Dã Liễu và oanh tạc chợ đêm Sĩ Lâm.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Đào Viên – Phố Cổ Đại Khê',
        description:
          'Đáp chuyến bay xuống sân bay quốc tế Đào Viên, tham quan phố cổ Đại Khê với kiến trúc Baroque độc đáo và thưởng thức đậu hũ khô trứ danh.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Phố Cổ Thập Phần – Thác Nước Thập Phần – Công Viên Địa Chất Dã Liễu',
        description:
          'Di chuyển sang vùng Đài Bắc, tự tay viết điều ước và thả đèn trời tại phố cổ Thập Phần (Shifen). Tham quan thác nước Thập Phần và chiêm ngưỡng khối đá Đầu Nữ Hoàng kỳ thú tại Công viên địa chất Dã Liễu (Yehliu).',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Đài Tưởng Niệm Tưởng Giới Thạch – Tháp Taipei 101 – Chợ Đêm Sĩ Lâm',
        description:
          'Tham quan Đài tưởng niệm Tưởng Giới Thạch uy nghi, check-in tòa tháp Taipei 101 từng cao nhất thế giới và thưởng thức trà sữa trân châu Đài Loan chính gốc. Tối khám phá ẩm thực chợ đêm Sĩ Lâm.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Bảo Tàng Cố Cung – Sân Bay Đào Viên – Việt Nam',
        description:
          'Tham quan Bảo tàng Cố Cung Đài Bắc lưu giữ hàng trăm nghìn báu vật hoàng gia, mua sắm bánh dứa đặc sản trước khi ra sân bay Đào Viên về nước.',
        image: '',
        images: [],
        order: 4,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Đài Bắc (Đào Viên) kèm 20kg hành lý ký gửi',
      '03 đêm khách sạn 3–4 sao tại trung tâm Đài Bắc',
      'Hỗ trợ visa Quan Hồng/E-visa Đài Loan, vé tham quan và đèn trời Thập Phần',
      'Các bữa ăn đặc sản (mì bò Đài Loan, tiểu long bao) & bảo hiểm du lịch',
    ],
    services_excluded: [
      'Vé lên đài quan sát tầng 89 tháp Taipei 101 và tiền tip HDV (5 USD/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Thả đèn trời cầu bình an trên đường ray cổ tại Thập Phần',
      'Khám phá kỳ quan đá tự nhiên tại Công viên địa chất Dã Liễu',
      'Thưởng thức thiên đường ẩm thực đêm Sĩ Lâm và Tây Môn Đinh',
    ],
    notes: 'Hành trình tập trung tại TP. Đào Viên và vùng thủ đô Đài Bắc liền kề.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-AS-008',
    title: 'Đảo Quốc Sư Tử Singapore – Gardens By The Bay – Đảo Sentosa',
    categoryName: 'Châu Á',
    category: 'INTERNATIONAL',
    region: 'Châu Á',
    destination_location: 'Singapore (Singapore)',
    duration: '4 Ngày 3 Đêm',
    original_price: 13900000,
    discount_percent: 10,
    price_child: 11120000,
    price_baby: 3000000,
    is_flash_sale: false,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Trải nghiệm đô thị xanh thông minh bậc nhất thế giới tại <strong>Singapore</strong>. Check-in thác nước trong nhà Jewel Changi, chiêm ngưỡng siêu cây năng lượng tại Gardens by the Bay, dạo công viên Sư tử biển Merlion Park và vui chơi sôi động trên đảo nghỉ dưỡng Sentosa.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Thác Nước Jewel Changi – Công Viên Merlion Park',
        description:
          'Bay đến sân bay Changi, chiêm ngưỡng thác nước Rain Vortex cao 40m tại Jewel Changi. Chiều tham quan Công viên Sư tử biển Merlion Park, Nhà hát Esplanade hình trái sầu riêng và Marina Bay Sands.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Gardens By The Bay – Đảo Sentosa – Bảo Tàng Sáp Madame Tussauds',
        description:
          'Tham quan khu vườn thực vật khổng lồ Gardens by the Bay với nhà kính Flower Dome và Cloud Forest. Buổi chiều sang đảo Sentosa chụp ảnh quả cầu Universal Studios và tham quan Bảo tàng Sáp Madame Tussauds.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Chùa Răng Phật Chinatown – Khu Tiểu Ấn – Mua Sắm Orchard Road',
        description:
          'Khám phá nét văn hóa đa sắc tộc tại Chùa Răng Phật ở khu phố Tàu Chinatown, khu Tiểu Ấn Little India và tự do mua sắm tại đại lộ sầm uất Orchard Road.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Đập Nước Marina Barrage – Sân Bay Changi – Việt Nam',
        description:
          'Tham quan đập nước ngọt Marina Barrage ngắm đường chân trời Singapore trước khi ra sân bay Changi làm thủ tục về Việt Nam.',
        image: '',
        images: [],
        order: 4,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Singapore kèm 20kg hành lý ký gửi',
      '03 đêm khách sạn 4 sao tiêu chuẩn Singapore',
      'Vé tham quan Cloud Forest, Flower Dome và Bảo tàng Sáp trên đảo Sentosa',
      'Các bữa ăn đặc sản (cơm gà Hải Nam, cháo ếch Singapore, lẩu nướng) & bảo hiểm',
    ],
    services_excluded: [
      'Tiền tip cho HDV & tài xế (5 USD/ngày) và vé công viên Universal Studios',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Khám phá siêu công viên sinh thái Gardens by the Bay và Jewel Changi',
      'Vui chơi trọn vẹn trên đảo giải trí Sentosa',
      'Miễn visa cho công dân Việt Nam',
    ],
    notes: 'Du khách cần khai báo tờ khai nhập cảnh điện tử SG Arrival Card trong vòng 3 ngày trước chuyến bay.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-AS-009',
    title: 'Dubai – Abu Dhabi: Hành Trình Xa Hoa Trên Sa Mạc (UAE)',
    categoryName: 'Châu Á',
    category: 'INTERNATIONAL',
    region: 'Châu Á',
    destination_location: 'Dubai – Abu Dhabi (UAE)',
    duration: '5 Ngày 4 Đêm',
    original_price: 28900000,
    discount_percent: 5,
    price_child: 23120000,
    price_baby: 6000000,
    is_flash_sale: false,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Khám phá kỳ tích kiến trúc giữa lòng sa mạc tại hai tiểu vương quốc liền kề <strong>Dubai</strong> và <strong>Abu Dhabi</strong> (Các Tiểu vương quốc Ả Rập Thống nhất – UAE). Chinh phục tòa tháp cao nhất thế giới Burj Khalifa, trải nghiệm xe Land Cruiser vượt cồn cát Desert Safari và chiêm ngưỡng Thánh đường Hồi giáo Sheikh Zayed dát vàng trắng lộng lẫy.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Dubai',
        description:
          'Đáp chuyến bay đến Dubai, xe đón đoàn về khách sạn 4–5 sao nhận phòng nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Đảo Cọ Palm Jumeirah – Khách Sạn Cánh Buồm – Desert Safari',
        description:
          'Đi tàu điện trên không ngắm toàn cảnh Đảo Cọ nhân tạo Palm Jumeirah, chụp ảnh khách sạn 7 sao Burj Al Arab. Buổi chiều tham gia tour Desert Safari vượt cồn cát đỏ bằng xe 4x4, cưỡi lạc đà, thưởng thức BBQ và múa bụng Belly Dance.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Thủ Đô Abu Dhabi – Thánh Đường Sheikh Zayed – Khách Sạn Emirates Palace',
        description:
          'Di chuyển sang tiểu vương quốc Abu Dhabi liền kề, chiêm ngưỡng Đại Thánh đường Hồi giáo Sheikh Zayed bằng đá cẩm thạch trắng tinh khôi, chụp ảnh bên ngoài cung điện Emirates Palace và thăm làng di sản Heritage Village.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Phố Cổ Bastakiya – Chợ Vàng Gold Souk – Tháp Burj Khalifa – Dubai Mall',
        description:
          'Trở về Dubai, đi thuyền gỗ Abra qua vịnh Dubai Creek thăm khu phố cổ Bastakiya và chợ vàng Gold Souk. Chiều lên đài quan sát tầng 124 tháp Burj Khalifa và xem nhạc nước Dubai Fountain.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Bảo Tàng Tương Lai – Sân Bay Dubai – Việt Nam',
        description:
          'Chụp ảnh biểu tượng kiến trúc Bảo tàng Tương Lai (Museum of the Future) trước khi ra sân bay đáp chuyến bay về Việt Nam.',
        image: '',
        images: [],
        order: 5,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Emirates/hàng không 5 sao kèm 30kg hành lý ký gửi',
      '04 đêm khách sạn 4–5 sao tại Dubai',
      'Visa nhập cảnh UAE, vé lên tháp Burj Khalifa tầng 124, tour Desert Safari và bữa ăn',
      'Hướng dẫn viên tiếng Việt suốt tuyến & bảo hiểm du lịch quốc tế',
    ],
    services_excluded: [
      'Tiền tip cho HDV & tài xế (8 USD/ngày) và chi phí cá nhân',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Lên đài quan sát tầng 124 tòa tháp cao nhất thế giới Burj Khalifa',
      'Trải nghiệm xe chuyên dụng vượt sa mạc Desert Safari và tiệc BBQ Ả Rập',
      'Chiêm ngưỡng Đại Thánh đường Sheikh Zayed lộng lẫy tại Abu Dhabi',
    ],
    notes: 'Dubai và Abu Dhabi là hai tiểu vương quốc giáp ranh thuộc UAE.',
    status: 'ACTIVE',
  },

  // --- CHÂU ÂU (6 Tour) ---
  {
    code: 'INT-EU-001',
    title: 'Nước Pháp Lãng Mạn: Paris – Tháp Eiffel – Cung Điện Versailles (Île-de-France)',
    categoryName: 'Châu Âu',
    category: 'INTERNATIONAL',
    region: 'Châu Âu',
    destination_location: 'Île-de-France (Pháp)',
    duration: '6 Ngày 5 Đêm',
    original_price: 52900000,
    discount_percent: 6,
    price_child: 42320000,
    price_baby: 12000000,
    is_flash_sale: false,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Đắm chìm trong vẻ đẹp nghệ thuật và kiến trúc kinh điển của vùng thủ đô <strong>Île-de-France</strong> (Pháp). Du thuyền trên dòng sông Seine ngắm Tháp Eiffel rực sáng, chiêm ngưỡng kiệt tác tại Bảo tàng Louvre, khám phá Cung điện Hoàng gia Versailles tráng lệ và dạo bước đồi nghệ sĩ Montmartre.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Charles de Gaulle (Paris)',
        description:
          'Đáp chuyến bay đến Paris, xe đón đoàn tham quan Khải Hoàn Môn (Arc de Triomphe) và đại lộ ánh sáng Champs-Élysées.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Tháp Eiffel – Du Thuyền Sông Seine – Quảng Trường Concorde',
        description:
          'Chụp ảnh tại quảng trường Trocadéro đối diện Tháp Eiffel, trải nghiệm du thuyền 1 giờ trên sông Seine chiêm ngưỡng Nhà thờ Đức Bà Paris và các cây cầu cổ kính.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Cung Điện Hoàng Gia Versailles – Vườn Thượng Uyển',
        description:
          'Khởi hành đến ngoại ô Versailles (thuộc vùng Île-de-France), tham quan Cung điện Versailles biểu tượng quyền lực của vua Louis XIV với Phòng Gương (Galerie des Glaces) lộng lẫy.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Bảo Tàng Louvre – Đồi Montmartre – Vương Cung Thánh Đường Sacré-Cœur',
        description:
          'Tham quan Bảo tàng Louvre – nơi lưu giữ kiệt tác nàng Mona Lisa. Buổi chiều lên đồi Montmartre viếng Vương cung thánh đường Sacré-Cœur và ngắm toàn cảnh Paris từ trên cao.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Tự Do Mua Sắm Tại Galeries Lafayette – Khu Phố Latin',
        description:
          'Tự do mua sắm nước hoa, thời trang cao cấp tại trung tâm thương mại Galeries Lafayette Haussmann và dạo khu phố tri thức Latin.',
        image: '',
        images: [],
        order: 5,
      },
      {
        day_title: 'Ngày 6: Paris – Sân Bay Charles de Gaulle – Việt Nam',
        description:
          'Làm thủ tục hoàn thuế VAT tại sân bay Charles de Gaulle trước khi đáp chuyến bay về Việt Nam.',
        image: '',
        images: [],
        order: 6,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Paris kèm 23kg hành lý ký gửi',
      '05 đêm khách sạn 4 sao tiêu chuẩn châu Âu tại Paris',
      'Vé du thuyền sông Seine, vé Cung điện Versailles và vé Bảo tàng Louvre',
      'Các bữa ăn kết hợp ẩm thực Pháp & châu Á, bảo hiểm du lịch Schengen mức 50.000 EUR',
    ],
    services_excluded: [
      'Lệ phí nộp hồ sơ visa Schengen tại VFS Global và tiền tip HDV (8 EUR/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Khám phá trọn vẹn kinh đô ánh sáng Paris và Cung điện Versailles',
      'Du thuyền trên sông Seine và chiêm ngưỡng kiệt tác tại Bảo tàng Louvre',
      'Hành trình tập trung chuyên sâu tại vùng Île-de-France không di chuyển đường dài mệt mỏi',
    ],
    notes: 'Cả Paris và Cung điện Versailles đều nằm trong vùng hành chính Île-de-France của Pháp.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-EU-002',
    title: 'Thụy Sĩ Cổ Tích: Zurich – Lucerne – Đỉnh Núi Tuyết Titlis',
    categoryName: 'Châu Âu',
    category: 'INTERNATIONAL',
    region: 'Châu Âu',
    destination_location: 'Zurich – Lucerne (Thụy Sĩ)',
    duration: '6 Ngày 5 Đêm',
    original_price: 68900000,
    discount_percent: 5,
    price_child: 55120000,
    price_baby: 15000000,
    is_flash_sale: false,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Chiêm ngưỡng bức tranh thiên nhiên hoàn mỹ của Thụy Sĩ qua hai bang liền kề <strong>Zurich</strong> và <strong>Lucerne</strong>. Dạo bước trên cầu gỗ cổ Kapellbrücke bên hồ Lucerne trong xanh, chinh phục đỉnh núi tuyết vĩnh cửu Titlis bằng cáp treo xoay 360 độ đầu tiên trên thế giới.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Zurich',
        description:
          'Bay đến thành phố Zurich – trung tâm tài chính thanh bình của Thụy Sĩ, nhận phòng khách sạn nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Phố Cổ Zurich – Hồ Zurich – Đại Lộ Bahnhofstrasse',
        description:
          'Tham quan nhà thờ Grossmünster, khu phố cổ Niederdorf yên bình, dạo bộ ven hồ Zurich và tham quan đại lộ đồng hồ danh tiếng Bahnhofstrasse.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Zurich – Thành Phố Cổ Lucerne – Cầu Gỗ Kapellbrücke',
        description:
          'Di chuyển sang bang Lucerne liền kề, tham quan Tượng đài Sư tử đá (Lion Monument), dạo bước trên cây cầu gỗ cổ nhất châu Âu Kapellbrücke bắc qua sông Reuss.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Chinh Phục Đỉnh Núi Tuyết Titlis – Cầu Treo Cliff Walk',
        description:
          'Trải nghiệm cáp treo xoay 360 độ Rotair lên đỉnh núi tuyết Titlis cao 3.020m, khám phá động băng Glacier Cave và thử thách bước đi trên cầu treo cao nhất châu Âu Titlis Cliff Walk.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Du Thuyền Hồ Lucerne – Thưởng Thức Lẩu Phô Mai Fondue',
        description:
          'Du ngoạn bằng tàu hơi nước trên hồ Lucerne ngắm những ngôi làng Thụy Sĩ dưới chân dãy Alps, tối thưởng thức lẩu phô mai truyền thống Swiss Fondue.',
        image: '',
        images: [],
        order: 5,
      },
      {
        day_title: 'Ngày 6: Lucerne – Sân Bay Zurich – Việt Nam',
        description:
          'Mua sắm sô-cô-la Thụy Sĩ và đồng hồ lưu niệm trước khi ra sân bay Zurich bay về Việt Nam.',
        image: '',
        images: [],
        order: 6,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Zurich kèm hành lý ký gửi',
      '05 đêm khách sạn 4 sao tiêu chuẩn Thụy Sĩ tại Zurich và Lucerne',
      'Vé cáp treo xoay 360 độ lên đỉnh Titlis, vé du thuyền hồ Lucerne và các bữa ăn',
      'Bảo hiểm du lịch quốc tế Schengen mức 50.000 EUR & hướng dẫn viên suốt tuyến',
    ],
    services_excluded: [
      'Lệ phí visa Schengen và tiền tip HDV (8 EUR/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Chinh phục đỉnh núi tuyết Titlis bằng cáp treo xoay 360 độ Rotair',
      'Du thuyền trên hồ Lucerne thơ mộng giữa dãy núi Alps',
      'Tận hưởng không khí trong lành tại hai bang giáp ranh Zurich và Lucerne',
    ],
    notes: 'Hành trình tập trung tại hai bang liền kề Zurich và Lucerne (Thụy Sĩ).',
    status: 'ACTIVE',
  },
  {
    code: 'INT-EU-003',
    title: 'Nước Ý Di Sản: Rome (Lazio) – Florence (Tuscany)',
    categoryName: 'Châu Âu',
    category: 'INTERNATIONAL',
    region: 'Châu Âu',
    destination_location: 'Lazio – Tuscany (Ý)',
    duration: '6 Ngày 5 Đêm',
    original_price: 55900000,
    discount_percent: 8,
    price_child: 44720000,
    price_baby: 12000000,
    is_flash_sale: true,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Hành trình về cái nôi của nền văn minh La Mã và thời kỳ Phục Hưng qua hai vùng liền kề <strong>Lazio</strong> (thủ đô Rome) và <strong>Tuscany</strong> (thành phố Florence) của nước Ý. Chiêm ngưỡng Đấu trường La Mã Colosseum, Đài phun nước Trevi, Nhà thờ Chính tòa Florence và thưởng thức ẩm thực Ý trứ danh.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Fiumicino (Rome)',
        description:
          'Bay đến thủ đô Rome thuộc vùng Lazio, nhận phòng khách sạn nghỉ ngơi sau chuyến bay dài.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Đấu Trường La Mã Colosseum – Quảng Trường La Mã – Đài Phun Nước Trevi',
        description:
          'Tham quan kỳ quan Đấu trường La Mã Colosseum, đồi Palatine, tung đồng xu ước nguyện tại Đài phun nước Trevi và thưởng thức kem Ý Gelato tại bậc thang Tây Ban Nha.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Quảng Trường Thánh Peter – Bảo Tàng Vatican – Đền Pantheon',
        description:
          'Tham quan Quảng trường Thánh Peter, Vương cung thánh đường Thánh Peter và đền cổ Pantheon với mái vòm bê tông không cốt thép lớn nhất thế giới.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Rome – Cái Nôi Phục Hưng Florence (Vùng Tuscany)',
        description:
          'Di chuyển sang thành phố Florence thuộc vùng Tuscany liền kề, chiêm ngưỡng Nhà thờ Chính tòa Duomo Santa Maria del Fiore với mái vòm Brunelleschi vĩ đại và cầu cổ Ponte Vecchio.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Quảng Trường Michelangelo – Thưởng Thức Bít Tết Florentine',
        description:
          'Ngắm toàn cảnh thành phố nghệ thuật Florence từ Quảng trường Michelangelo, tham quan Quảng trường Piazza della Signoria và thưởng thức ẩm thực vùng Tuscany.',
        image: '',
        images: [],
        order: 5,
      },
      {
        day_title: 'Ngày 6: Florence – Sân Bay Quốc Tế – Việt Nam',
        description:
          'Mua sắm đồ da thủ công nổi tiếng của Florence trước khi ra sân bay về Việt Nam.',
        image: '',
        images: [],
        order: 6,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Ý kèm hành lý ký gửi',
      '05 đêm khách sạn 4 sao tại Rome và Florence',
      'Vé vào cửa Đấu trường Colosseum, vé tàu/xe di chuyển giữa Rome và Florence',
      'Các bữa ăn chuẩn vị Ý (pizza nướng củi, mì pasta, bít tết) & bảo hiểm Schengen',
    ],
    services_excluded: [
      'Lệ phí visa Schengen và tiền tip HDV (8 EUR/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Khám phá Đấu trường La Mã Colosseum tại thủ đô Rome (vùng Lazio)',
      'Chiêm ngưỡng kiệt tác kiến trúc Phục Hưng tại Florence (vùng Tuscany)',
      'Thưởng thức kem Gelato, Pizza và rượu vang vùng Tuscany chính hiệu',
    ],
    notes: 'Vùng Lazio (Rome) và vùng Tuscany (Florence) giáp ranh nhau tại miền Trung nước Ý.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-EU-004',
    title: 'Đức Cổ Kính: Munich – Lâu Đài Neuschwanstein (Bavaria)',
    categoryName: 'Châu Âu',
    category: 'INTERNATIONAL',
    region: 'Châu Âu',
    destination_location: 'Bavaria (Đức)',
    duration: '6 Ngày 5 Đêm',
    original_price: 51900000,
    discount_percent: 5,
    price_child: 41520000,
    price_baby: 12000000,
    is_flash_sale: false,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Khám phá bang <strong>Bavaria</strong> xinh đẹp bậc nhất miền Nam nước Đức. Dạo bước Quảng trường Đức Mẹ Marienplatz tại Munich, chiêm ngưỡng Lâu đài cổ tích Neuschwanstein ẩn mình giữa rừng thông dãy Alps – nguyên mẫu cho lâu đài trong phim hoạt hình Walt Disney.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Munich (Bang Bavaria)',
        description:
          'Bay đến Munich – thủ phủ bang Bavaria, nhận phòng khách sạn nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Quảng Trường Marienplatz – Cung Điện Residenz – Vườn Anh',
        description:
          'Tham quan Tòa thị chính mới với màn trình diễn đồng hồ chuông Glockenspiel tại quảng trường Marienplatz, dạo khu vườn English Garden và thưởng thức xúc xích Đức cùng bia tươi Hofbräuhaus.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Lâu Đài Cổ Tích Neuschwanstein – Làng Füssen',
        description:
          'Khởi hành đến thị trấn Füssen (cùng bang Bavaria), tham quan Lâu đài Neuschwanstein tráng lệ nằm trên vách đá cao giữa rừng thông và hồ Alpsee trong xanh.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Bảo Tàng BMW Welt – Công Viên Olympic Munich',
        description:
          'Trở về Munich tham quan tổ hợp triển lãm xe hơi hiện đại BMW Welt và Công viên Olympic Munich.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Cung Điện Mùa Hè Nymphenburg – Mua Sắm Maximilianstrasse',
        description:
          'Tham quan Cung điện Baroque Nymphenburg với hệ thống kênh đào và vườn cảnh tuyệt đẹp, tự do mua sắm tại đại lộ Maximilianstrasse.',
        image: '',
        images: [],
        order: 5,
      },
      {
        day_title: 'Ngày 6: Munich – Sân Bay Quốc Tế – Việt Nam',
        description:
          'Làm thủ tục hoàn thuế tại sân bay Munich trước khi đáp chuyến bay về Việt Nam.',
        image: '',
        images: [],
        order: 6,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Munich kèm hành lý ký gửi',
      '05 đêm khách sạn 4 sao tại Munich (bang Bavaria)',
      'Vé tham quan Lâu đài Neuschwanstein, Cung điện Nymphenburg và các bữa ăn',
      'Bảo hiểm du lịch Schengen mức 50.000 EUR & hướng dẫn viên suốt tuyến',
    ],
    services_excluded: [
      'Lệ phí visa Schengen và tiền tip HDV (8 EUR/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Chiêm ngưỡng Lâu đài cổ tích Neuschwanstein giữa khung cảnh núi rừng Bavaria',
      'Thưởng thức ẩm thực truyền thống Đức tại nhà hàng bia lịch sử Hofbräuhaus',
      'Toàn bộ điểm đến gói gọn trong bang Bavaria, di chuyển nhẹ nhàng',
    ],
    notes: 'Cả Munich và Lâu đài Neuschwanstein (Füssen) đều thuộc bang Bavaria, CHLB Đức.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-EU-005',
    title: 'Hà Lan Xứ Sở Cối Xay Gió: Amsterdam – Làng Cổ Giethoorn (Bắc Hà Lan – Overijssel)',
    categoryName: 'Châu Âu',
    category: 'INTERNATIONAL',
    region: 'Châu Âu',
    destination_location: 'Bắc Hà Lan – Overijssel (Hà Lan)',
    duration: '6 Ngày 5 Đêm',
    original_price: 53500000,
    discount_percent: 7,
    price_child: 4280000,
    price_baby: 12000000,
    is_flash_sale: false,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Tận hưởng vẻ đẹp thanh bình của đất nước Hà Lan qua tỉnh <strong>Bắc Hà Lan</strong> (Amsterdam, Zaanse Schans) và tỉnh <strong>Overijssel</strong> (làng cổ không lối đi Giethoorn). Du thuyền trên hệ thống kênh đào Amsterdam, tham quan xưởng làm guốc gỗ, phô mai truyền thống và ngôi làng cổ tích Giethoorn.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Schiphol (Amsterdam)',
        description:
          'Bay đến sân bay Schiphol (tỉnh Bắc Hà Lan), xe đón đoàn về khách sạn nhận phòng nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Du Thuyền Kênh Đào Amsterdam – Quảng Trường Dam – Bảo Tàng Rijksmuseum',
        description:
          'Ngồi thuyền kính khám phá mạng lưới kênh đào di sản thế giới tại Amsterdam, tham quan Quảng trường Dam, Cung điện Hoàng gia và chụp ảnh trước Bảo tàng Quốc gia Rijksmuseum.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Làng Cối Xay Gió Zaanse Schans – Làng Chài Volendam',
        description:
          'Tham quan ngôi làng bảo tồn cối xay gió cổ Zaanse Schans, xem nghệ nhân chế tác guốc gỗ Klompen và nếm thử phô mai Gouda tại nông trại. Chiều dạo làng chài ven biển Volendam.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Ngôi Làng Cổ Tích Giethoorn (Tỉnh Overijssel)',
        description:
          'Khởi hành sang tỉnh Overijssel, trải nghiệm ngồi thuyền điện len lỏi qua những con rạch nhỏ bao quanh các ngôi nhà mái tranh cổ kính tại làng Giethoorn – nơi hoàn toàn không có đường xe hơi.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Chợ Hoa Nổi Bloemenmarkt – Tự Do Khám Phá Amsterdam',
        description:
          'Tham quan chợ hoa nổi duy nhất trên thế giới Bloemenmarkt và tự do mua sắm tại khu phố trung tâm Amsterdam.',
        image: '',
        images: [],
        order: 5,
      },
      {
        day_title: 'Ngày 6: Amsterdam – Sân Bay Schiphol – Việt Nam',
        description:
          'Ra sân bay quốc tế Schiphol làm thủ tục hoàn thuế và đáp chuyến bay về Việt Nam.',
        image: '',
        images: [],
        order: 6,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Amsterdam kèm hành lý ký gửi',
      '05 đêm khách sạn 4 sao tiêu chuẩn Hà Lan',
      'Vé du thuyền kênh đào Amsterdam, vé thuyền khám phá làng cổ Giethoorn và các bữa ăn',
      'Bảo hiểm du lịch Schengen mức 50.000 EUR & hướng dẫn viên suốt tuyến',
    ],
    services_excluded: [
      'Lệ phí visa Schengen và tiền tip HDV (8 EUR/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Ngồi thuyền len lỏi qua ngôi làng cổ tích không khói bụi Giethoorn (Overijssel)',
      'Check-in làng cối xay gió Zaanse Schans và làng chài Volendam (Bắc Hà Lan)',
      'Du ngoạn hệ thống kênh đào di sản UNESCO giữa lòng Amsterdam',
    ],
    notes: 'Hành trình kết nối 2 tỉnh liền kề vùng đồng bằng Hà Lan là Bắc Hà Lan và Overijssel.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-EU-006',
    title: 'Xứ Sở Bò Tót Tây Ban Nha: Barcelona – Tu Viện Montserrat (Catalonia)',
    categoryName: 'Châu Âu',
    category: 'INTERNATIONAL',
    region: 'Châu Âu',
    destination_location: 'Catalonia (Tây Ban Nha)',
    duration: '6 Ngày 5 Đêm',
    original_price: 54500000,
    discount_percent: 6,
    price_child: 43600000,
    price_baby: 12000000,
    is_flash_sale: false,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Khám phá vùng đất nghệ thuật Địa Trung Hải <strong>Catalonia</strong> (Tây Ban Nha) với tâm điểm là thành phố <strong>Barcelona</strong> rực rỡ. Chiêm ngưỡng kiệt tác kiến trúc của Antoni Gaudí tại Vương cung thánh đường Sagrada Família, Công viên Güell và hành hương lên tu viện trên núi đá Montserrat.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế El Prat (Barcelona)',
        description:
          'Bay đến Barcelona – thủ phủ vùng Catalonia, nhận phòng khách sạn nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Thánh Đường Sagrada Família – Công Viên Güell – Đại Lộ Passeig de Gràcia',
        description:
          'Tham quan Vương cung thánh đường Sagrada Família kỳ vĩ, dạo bước Công viên nghệ thuật Güell đầy sắc màu khảm gốm và chiêm ngưỡng ngôi nhà Casa Batlló.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Núi Đá Răng Cưa Montserrat – Tu Viện Santa Maria de Montserrat',
        description:
          'Đi tàu hỏa leo núi khám phá dãy núi đá độc đáo Montserrat (cùng vùng Catalonia), viếng tu viện cổ trên vách núi và ngắm toàn cảnh vùng đồng bằng Catalonia.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Khu Phố Cổ Gothic – Đại Lộ La Rambla – Chợ Ẩm Thực La Boqueria',
        description:
          'Dạo bộ mê cung kiến trúc thời Trung cổ tại khu phố Gothic, thưởng thức hải sản tươi ngon tại chợ La Boqueria và xem biểu diễn vũ điệu Flamenco truyền thống.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Sân Vận Động Camp Nou – Bãi Biển Barceloneta',
        description:
          'Tham quan bảo tàng câu lạc bộ FC Barcelona và thư giãn bên bờ biển Địa Trung Hải Barceloneta, thưởng thức cơm hải sản Paella.',
        image: '',
        images: [],
        order: 5,
      },
      {
        day_title: 'Ngày 6: Barcelona – Sân Bay El Prat – Việt Nam',
        description:
          'Mua sắm quà lưu niệm trước khi ra sân bay El Prat đáp chuyến bay về Việt Nam.',
        image: '',
        images: [],
        order: 6,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Barcelona kèm hành lý ký gửi',
      '05 đêm khách sạn 4 sao tại trung tâm Barcelona',
      'Vé tham quan Sagrada Família, Công viên Güell, vé tàu lên núi Montserrat và show Flamenco',
      'Các bữa ăn đặc sản Tây Ban Nha (cơm Paella, Tapas) & bảo hiểm Schengen',
    ],
    services_excluded: [
      'Lệ phí visa Schengen và tiền tip HDV (8 EUR/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Chiêm ngưỡng kiệt tác kiến trúc Sagrada Família và Công viên Güell của Gaudí',
      'Khám phá tu viện linh thiêng trên đỉnh núi đá Montserrat',
      'Thưởng thức vũ điệu Flamenco và ẩm thực Địa Trung Hải tại Catalonia',
    ],
    notes: 'Barcelona và núi Montserrat đều nằm trọn trong vùng tự trị Catalonia, Tây Ban Nha.',
    status: 'ACTIVE',
  },

  // --- CHÂU MỸ (4 Tour) ---
  {
    code: 'INT-AM-001',
    title: 'Bờ Tây Hoa Kỳ: Los Angeles – Hollywood – San Diego (California)',
    categoryName: 'Châu Mỹ',
    category: 'INTERNATIONAL',
    region: 'Châu Mỹ',
    destination_location: 'California (Hoa Kỳ)',
    duration: '6 Ngày 5 Đêm',
    original_price: 59900000,
    discount_percent: 5,
    price_child: 47920000,
    price_baby: 15000000,
    is_flash_sale: false,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Hành trình khám phá miền Nam tiểu bang <strong>California</strong> đầy nắng gió của Hoa Kỳ. Sải bước trên Đại lộ Danh vọng Hollywood tại Los Angeles, vui chơi tại phim trường Universal Studios và tham quan thành phố cảng biển thanh bình San Diego với tàu sân bay USS Midway huyền thoại.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Los Angeles (California)',
        description:
          'Đáp chuyến bay đến Los Angeles, xe đón đoàn về khu vực Little Saigon (Quận Cam) dùng bữa tối và nhận phòng khách sạn.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Đại Lộ Danh Vọng Hollywood – Phim Trường Universal Studios Hollywood',
        description:
          'Check-in Đại lộ Danh vọng Hollywood, Nhà hát Dolby, chụp ảnh biểu tượng chữ Hollywood trên đồi. Buổi chiều trải nghiệm thế giới điện ảnh tại phim trường Universal Studios Hollywood.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Los Angeles – Thành Phố Biển San Diego – Tàu Sân Bay USS Midway',
        description:
          'Di chuyển dọc bờ biển Thái Bình Dương đến thành phố San Diego (cùng bang California), tham quan bảo tàng hàng không mẫu hạm USS Midway, bức tượng Nụ hôn Chiến thắng và phố cổ Old Town San Diego.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Bán Đảo Coronado – Mua Sắm Tại Citadel Outlets',
        description:
          'Tham quan khách sạn cổ Hotel del Coronado bên bờ biển San Diego, chiều quay về Los Angeles thỏa sức mua sắm hàng hiệu giảm giá tại Citadel Outlets.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Bãi Biển Santa Monica – Khu Mua Sắm Beverly Hills – Sân Bay LAX',
        description:
          'Dạo chơi bến tàu Santa Monica Pier – điểm cuối tuyến đường lịch sử Route 66, tham quan khu biệt thự triệu đô Beverly Hills trước khi ra sân bay LAX đáp chuyến bay đêm về Việt Nam.',
        image: '',
        images: [],
        order: 5,
      },
      {
        day_title: 'Ngày 6: Về Đến Việt Nam',
        description:
          'Chuyến bay hạ cánh tại Việt Nam, kết thúc hành trình khám phá California.',
        image: '',
        images: [],
        order: 6,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Los Angeles kèm 2 kiện hành lý ký gửi 23kg',
      '04 đêm khách sạn 3–4 sao tại Los Angeles / Quận Cam (California)',
      'Vé vào cửa Universal Studios Hollywood và Tàu sân bay USS Midway',
      'Các bữa ăn theo chương trình & bảo hiểm du lịch quốc tế mức 1,5 tỷ VNĐ',
    ],
    services_excluded: [
      'Lệ phí phỏng vấn visa Hoa Kỳ (185 USD) và tiền tip HDV & tài xế (10 USD/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Trải nghiệm hậu trường điện ảnh tại Universal Studios Hollywood',
      'Khám phá thành phố biển San Diego và chiến hạm USS Midway',
      'Di chuyển thuận tiện hoàn toàn trong nội bang California, Hoa Kỳ',
    ],
    notes: 'Cả Los Angeles, Quận Cam và San Diego đều nằm trong tiểu bang California, Hoa Kỳ.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-AM-002',
    title: 'Bờ Đông Hoa Kỳ: Thành Phố New York – Thủ Đô Washington D.C. (New York – Maryland)',
    categoryName: 'Châu Mỹ',
    category: 'INTERNATIONAL',
    region: 'Châu Mỹ',
    destination_location: 'New York – Washington D.C. (Hoa Kỳ)',
    duration: '6 Ngày 5 Đêm',
    original_price: 64900000,
    discount_percent: 5,
    price_child: 51920000,
    price_baby: 15000000,
    is_flash_sale: false,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Chinh phục hai trung tâm quyền lực và kinh tế hàng đầu nước Mỹ tại thành phố <strong>New York</strong> và thủ đô <strong>Washington D.C.</strong> (giáp bang Maryland). Đi du thuyền ngắm Tượng Nữ thần Tự do, check-in Quảng trường Thời đại Times Square, Phố Wall, Nhà Trắng và Điện Capitol.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế JFK (New York)',
        description:
          'Bay đến thành phố New York, xe đón đoàn về khách sạn nhận phòng nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Du Thuyền Tượng Nữ Thần Tự Do – Phố Wall – Quảng Trường Thời Đại',
        description:
          'Lên du thuyền tham quan Tượng Nữ thần Tự do trên vịnh Hudson, chụp ảnh biểu tượng Con Bò Phố Wall, Đài tưởng niệm 11/9 Ground Zero và Quảng trường Thời đại Times Square rực rỡ ánh đèn.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Trụ Sở Liên Hợp Quốc – Trung Tâm Rockefeller – Đại Lộ Số 5',
        description:
          'Tham quan bên ngoài Trụ sở Liên Hợp Quốc, Trung tâm Rockefeller và tự do mua sắm trên Đại lộ số 5 (Fifth Avenue) danh giá.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: New York – Thủ Đô Washington D.C. – Nhà Trắng – Điện Capitol',
        description:
          'Khởi hành đến thủ đô Washington D.C., tham quan bên ngoài Nhà Trắng (White House), Tòa nhà Quốc hội Hoa Kỳ (Điện Capitol), Đài tưởng niệm Lincoln và Đài tưởng niệm Tổng thống Washington.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Bảo Tàng Hàng Không & Không Gian Quốc Gia – Sân Bay Dulles – Việt Nam',
        description:
          'Tham quan Bảo tàng Hàng không và Không gian Quốc gia Smithsonian trước khi ra sân bay quốc tế Dulles đáp chuyến bay về Việt Nam.',
        image: '',
        images: [],
        order: 5,
      },
      {
        day_title: 'Ngày 6: Về Đến Việt Nam',
        description:
          'Hạ cánh tại sân bay Việt Nam, kết thúc chuyến du lịch Bờ Đông Hoa Kỳ.',
        image: '',
        images: [],
        order: 6,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Hoa Kỳ kèm 2 kiện hành lý ký gửi 23kg',
      '04 đêm khách sạn 3–4 sao tại New York và khu vực Washington D.C.',
      'Vé du thuyền ngắm Tượng Nữ thần Tự do, xe đưa đón và các bữa ăn theo chương trình',
      'Bảo hiểm du lịch quốc tế mức 1,5 tỷ VNĐ & hướng dẫn viên suốt tuyến',
    ],
    services_excluded: [
      'Lệ phí phỏng vấn visa Hoa Kỳ (185 USD) và tiền tip HDV & tài xế (10 USD/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Đi du thuyền ngắm Tượng Nữ thần Tự do và check-in Quảng trường Thời đại',
      'Tham quan các biểu tượng lịch sử của thủ đô Washington D.C.',
      'Khám phá Bảo tàng Hàng không và Không gian Smithsonian nổi tiếng thế giới',
    ],
    notes: 'Hành trình tập trung tại 2 điểm nhấn chính Bờ Đông Hoa Kỳ là New York và Washington D.C.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-AM-003',
    title: 'Canada Bờ Đông Kỳ Vĩ: Toronto – Thác Nước Niagara (Ontario)',
    categoryName: 'Châu Mỹ',
    category: 'INTERNATIONAL',
    region: 'Châu Mỹ',
    destination_location: 'Ontario (Canada)',
    duration: '6 Ngày 5 Đêm',
    original_price: 62900000,
    discount_percent: 6,
    price_child: 50320000,
    price_baby: 15000000,
    is_flash_sale: false,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Chiêm ngưỡng kỳ quan thiên nhiên Bắc Mỹ ngay trong tỉnh bang <strong>Ontario</strong> (Canada). Khám phá thành phố đa văn hóa lớn nhất Canada – <strong>Toronto</strong> với tháp truyền hình CN Tower, đi du thuyền tiến sát chân thác nước hùng vĩ Niagara và thưởng thức rượu vang tuyết Icewine đặc sản.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Pearson (Toronto, Ontario)',
        description:
          'Bay đến thành phố Toronto thuộc tỉnh bang Ontario, nhận phòng khách sạn nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Khám Phá Toronto – Tháp CN Tower – Lâu Đài Casa Loma',
        description:
          'Chụp ảnh Tòa thị chính Toronto với biểu tượng chữ TORONTO nổi tiếng, tham quan Lâu đài cổ tích Casa Loma và ngắm toàn cảnh hồ Ontario từ tháp CN Tower.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Toronto – Kỳ Quan Thác Nước Niagara – Du Thuyền Hornblower',
        description:
          'Di chuyển đến thành phố Niagara Falls (cùng tỉnh bang Ontario), lên du thuyền Hornblower tiến sát dòng thác Móng Ngựa (Horseshoe Falls) tung bọt trắng xóa và tham quan thị trấn cổ Niagara-on-the-Lake.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Thưởng Thức Rượu Vang Tuyết Icewine – Khu Phố Cổ Distillery District',
        description:
          'Ghé thăm trang trại nho vùng Niagara thưởng thức đặc sản rượu vang tuyết Icewine, chiều quay về Toronto dạo khu phố nghệ thuật Distillery District.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Mua Sắm Tại Toronto Eaton Centre – Sân Bay Pearson – Việt Nam',
        description:
          'Tự do mua sắm tại trung tâm thương mại Toronto Eaton Centre trước khi ra sân bay Pearson đáp chuyến bay về Việt Nam.',
        image: '',
        images: [],
        order: 5,
      },
      {
        day_title: 'Ngày 6: Về Đến Việt Nam',
        description:
          'Về đến Việt Nam, kết thúc hành trình khám phá tỉnh bang Ontario.',
        image: '',
        images: [],
        order: 6,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Toronto kèm 2 kiện hành lý ký gửi 23kg',
      '04 đêm khách sạn 4 sao tại Toronto và khu vực Thác Niagara',
      'Vé du thuyền Hornblower Niagara, vé Lâu đài Casa Loma và các bữa ăn',
      'Bảo hiểm du lịch quốc tế & hướng dẫn viên tiếng Việt suốt tuyến',
    ],
    services_excluded: [
      'Lệ phí xin visa Canada + sinh trắc học và tiền tip HDV (10 USD/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Đi du thuyền tiến sát chân thác nước hùng vĩ Niagara (bờ Canada)',
      'Thưởng thức rượu vang tuyết Icewine đặc sản trứ danh vùng Ontario',
      'Toàn bộ hành trình gói gọn trong tỉnh bang Ontario, không di chuyển đường dài',
    ],
    notes: 'Cả Toronto và Thác Niagara (bờ Canada) đều nằm trong tỉnh bang Ontario.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-AM-004',
    title: 'Canada Bờ Tây Thơ Mộng: Vancouver – Đảo Victoria (British Columbia)',
    categoryName: 'Châu Mỹ',
    category: 'INTERNATIONAL',
    region: 'Châu Mỹ',
    destination_location: 'British Columbia (Canada)',
    duration: '6 Ngày 5 Đêm',
    original_price: 61500000,
    discount_percent: 5,
    price_child: 49200000,
    price_baby: 15000000,
    is_flash_sale: false,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Tận hưởng vẻ đẹp giao hòa giữa núi rừng và đại dương tại tỉnh bang <strong>British Columbia</strong> (Canada). Dạo bước công viên Stanley tại thành phố đáng sống nhất thế giới <strong>Vancouver</strong>, đi phà BC Ferries sang thủ phủ <strong>Victoria</strong> cổ điển và chiêm ngưỡng vườn hoa Butchart Gardens rực rỡ.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Vancouver (British Columbia)',
        description:
          'Bay đến Vancouver thuộc tỉnh bang British Columbia, nhận phòng khách sạn nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Công Viên Stanley – Phố Cổ Gastown – Cầu Treo Capilano',
        description:
          'Tham quan Công viên Stanley rộng 400 hecta với cột Totem của người bản địa, check-in chiếc đồng hồ hơi nước độc đáo tại khu phố cổ Gastown và thử thách bước đi trên cầu treo Capilano giữa rừng thông cổ thụ.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Đi Phà BC Ferries Sang Đảo Victoria – Vườn Hoa Butchart Gardens',
        description:
          'Lên phà biển BC Ferries vượt eo biển Georgia đến thành phố Victoria – thủ phủ bang British Columbia. Tham quan khu vườn thực vật Butchart Gardens đẹp như tranh vẽ và Tòa nhà Quốc hội bang.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Bến Cảng Inner Harbour – Khách Sạn Cổ Fairmont Empress – Về Vancouver',
        description:
          'Dạo bến cảng Inner Harbour thơ mộng, chụp ảnh khách sạn cổ Fairmont Empress mang đậm phong cách Hoàng gia Anh trước khi đi phà trở lại Vancouver.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Đảo Nghệ Thuật Granville – Sân Bay Vancouver – Việt Nam',
        description:
          'Tham quan khu chợ công cộng và xưởng thủ công nghệ thuật trên đảo Granville trước khi ra sân bay Vancouver đáp chuyến bay về nước.',
        image: '',
        images: [],
        order: 5,
      },
      {
        day_title: 'Ngày 6: Về Đến Việt Nam',
        description:
          'Hạ cánh tại Việt Nam, kết thúc hành trình khám phá Bờ Tây Canada.',
        image: '',
        images: [],
        order: 6,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Vancouver kèm 2 kiện hành lý ký gửi 23kg',
      '04 đêm khách sạn 4 sao tại Vancouver (British Columbia)',
      'Vé phà khứ hồi đi đảo Victoria, vé vườn hoa Butchart Gardens và cầu treo Capilano',
      'Các bữa ăn theo chương trình & bảo hiểm du lịch quốc tế',
    ],
    services_excluded: [
      'Lệ phí xin visa Canada + sinh trắc học và tiền tip HDV (10 USD/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Trải nghiệm phà biển BC Ferries đến thành phố cổ kính Victoria',
      'Chiêm ngưỡng thiên đường hoa bốn mùa Butchart Gardens',
      'Toàn bộ điểm đến gói gọn trong tỉnh bang British Columbia, Canada',
    ],
    notes: 'Cả Vancouver và thủ phủ Victoria đều thuộc tỉnh bang British Columbia, Canada.',
    status: 'ACTIVE',
  },

  // --- CHÂU ĐẠI DƯƠNG (3 Tour) ---
  {
    code: 'INT-OC-001',
    title: 'Nước Úc Trọn Vẹn: Sydney – Dãy Núi Xanh Blue Mountains (New South Wales)',
    categoryName: 'Châu Đại Dương',
    category: 'INTERNATIONAL',
    region: 'Châu Đại Dương',
    destination_location: 'New South Wales (Úc)',
    duration: '5 Ngày 4 Đêm',
    original_price: 38900000,
    discount_percent: 8,
    price_child: 31120000,
    price_baby: 8000000,
    is_flash_sale: true,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Khám phá vẻ đẹp hiện đại và thiên nhiên kỳ vĩ của tiểu bang <strong>New South Wales</strong> (Úc). Check-in Nhà hát Con Sò Sydney Opera House biểu tượng, đi du thuyền ngắm vịnh Sydney, chinh phục Công viên Quốc gia Blue Mountains và gặp gỡ chuột túi Kangaroo, gấu Koala đáng yêu.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Kingsford Smith (Sydney)',
        description:
          'Bay đến Sydney – thủ phủ bang New South Wales, nhận phòng khách sạn nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Nhà Hát Con Sò Sydney Opera House – Cầu Cảng Sydney – Du Thuyền Vịnh',
        description:
          'Tham quan bên ngoài Nhà hát Con Sò Sydney Opera House, khu phố cổ The Rocks, Ghế đá Bà Macquarie và lên du thuyền thưởng thức bữa trưa ngắm toàn cảnh vịnh cảng Sydney.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Công Viên Hoang Dã Featherdale – Dãy Núi Xanh Blue Mountains',
        description:
          'Vui chơi, chụp ảnh cùng chuột túi Kangaroo và gấu Koala tại công viên Featherdale Wildlife Park. Buổi chiều khám phá Di sản Thế giới Blue Mountains, chiêm ngưỡng khối đá Ba Chị Em (Three Sisters) tại thung lũng Jamison.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Bãi Biển Bondi – Chợ Hải Sản Sydney Fish Market – Mua Sắm QVB',
        description:
          'Dạo chơi bãi biển nổi tiếng Bondi Beach, thưởng thức tôm hùm và hàu tươi tại Sydney Fish Market. Chiều tự do mua sắm tại tòa nhà cổ Queen Victoria Building.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Sân Bay Sydney – Việt Nam',
        description:
          'Ra sân bay quốc tế Sydney đáp chuyến bay về Việt Nam, kết thúc hành trình.',
        image: '',
        images: [],
        order: 5,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Sydney kèm 30kg hành lý ký gửi',
      '04 đêm khách sạn 4 sao tại Sydney (bang New South Wales)',
      'Vé du thuyền ăn trưa trên vịnh Sydney, vé công viên Featherdale và tham quan Blue Mountains',
      'Các bữa ăn theo chương trình & bảo hiểm du lịch quốc tế',
    ],
    services_excluded: [
      'Lệ phí xin visa Úc (Sub-class 600) và tiền tip HDV (7 AUD/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Check-in Nhà hát Con Sò Sydney Opera House và du thuyền trên vịnh Sydney',
      'Gặp gỡ Kangaroo, gấu Koala và chinh phục dãy núi xanh Blue Mountains',
      'Hành trình tập trung trọn vẹn trong bang New South Wales không tốn thời gian bay nội địa',
    ],
    notes: 'Sydney và vườn quốc gia Blue Mountains đều nằm trong tiểu bang New South Wales, Úc.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-OC-002',
    title: 'Melbourne Nghệ Thuật – Cung Đường Biển Great Ocean Road (Victoria)',
    categoryName: 'Châu Đại Dương',
    category: 'INTERNATIONAL',
    region: 'Châu Đại Dương',
    destination_location: 'Victoria (Úc)',
    duration: '5 Ngày 4 Đêm',
    original_price: 39500000,
    discount_percent: 6,
    price_child: 31600000,
    price_baby: 8000000,
    is_flash_sale: false,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Khám phá thủ phủ văn hóa nghệ thuật của nước Úc tại tiểu bang <strong>Victoria</strong>. Dạo bước thành phố <strong>Melbourne</strong> cổ kính, chiêm ngưỡng kỳ quan đá vôi Mười Hai Vị Tông Đồ trên cung đường ven biển đẹp nhất thế giới Great Ocean Road và trải nghiệm tàu hỏa hơi nước cổ Puffing Billy.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Tullamarine (Melbourne)',
        description:
          'Bay đến thành phố Melbourne – thủ phủ bang Victoria, nhận phòng khách sạn nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Khám Phá Melbourne – Ga Xe Lửa Flinders – Vườn Thực Vật Hoàng Gia',
        description:
          'Tham quan Quảng trường Federation, Nhà ga cổ Flinders Street, Nhà thờ Thánh Patrick, con hẻm nghệ thuật đường phố Hosier Lane và Vườn thực vật Hoàng gia Royal Botanic Gardens.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Cung Đường Biển Great Ocean Road – Kỳ Quan Mười Hai Vị Tông Đồ',
        description:
          'Hành trình dọc bờ biển Nam Đại Dương trên cung đường huyền thoại Great Ocean Road (cùng bang Victoria), chiêm ngưỡng cụm cột đá vôi khổng lồ Twelve Apostles (Mười Hai Vị Tông Đồ) và hẻm núi Loch Ard Gorge.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Tàu Hỏa Hơi Nước Cổ Puffing Billy – Thung Lũng Rượu Vang Yarra',
        description:
          'Ngồi trên chuyến tàu hơi nước cổ Puffing Billy xuyên qua khu rừng nguyên sinh Dandenong Ranges, sau đó ghé thung lũng Yarra Valley thưởng thức rượu vang Úc.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Chợ Queen Victoria Market – Sân Bay Melbourne – Việt Nam',
        description:
          'Mua sắm trái cây tươi và quà lưu niệm tại chợ Queen Victoria Market trước khi ra sân bay đáp chuyến bay về Việt Nam.',
        image: '',
        images: [],
        order: 5,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Melbourne kèm 30kg hành lý ký gửi',
      '04 đêm khách sạn 4 sao tại trung tâm Melbourne (bang Victoria)',
      'Vé tàu hơi nước Puffing Billy, tour tham quan Great Ocean Road và các bữa ăn',
      'Bảo hiểm du lịch quốc tế & hướng dẫn viên suốt tuyến',
    ],
    services_excluded: [
      'Lệ phí xin visa Úc và tiền tip HDV (7 AUD/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Chiêm ngưỡng kỳ quan đá vôi Mười Hai Vị Tông Đồ trên cung đường Great Ocean Road',
      'Trải nghiệm tàu hỏa hơi nước cổ Puffing Billy xuyên rừng Dandenong',
      'Hành trình trọn vẹn trong tiểu bang Victoria, Úc',
    ],
    notes: 'Melbourne, Great Ocean Road và Dandenong Ranges đều thuộc bang Victoria, Úc.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-OC-003',
    title: 'New Zealand Xứ Sở Thần Tiên: Auckland – Ngôi Làng Hobbiton (Auckland – Waikato)',
    categoryName: 'Châu Đại Dương',
    category: 'INTERNATIONAL',
    region: 'Châu Đại Dương',
    destination_location: 'Auckland – Waikato (New Zealand)',
    duration: '6 Ngày 5 Đêm',
    original_price: 65900000,
    discount_percent: 5,
    price_child: 52720000,
    price_baby: 15000000,
    is_flash_sale: false,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Khám phá vẻ đẹp thuần khiết của đảo Bắc New Zealand qua hai vùng liền kề <strong>Auckland</strong> và <strong>Waikato</strong>. Ngắm toàn cảnh "Thành phố của những cánh buồm" từ tháp Sky Tower, bước vào thế giới điện ảnh Chúa tể những chiếc nhẫn tại ngôi làng cổ tích Hobbiton và khám phá hang đom đóm Waitomo kỳ ảo.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Auckland (New Zealand)',
        description:
          'Bay đến Auckland – thành phố lớn nhất New Zealand, nhận phòng khách sạn nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Cầu Cảng Auckland – Đỉnh Núi Lửa Mount Eden – Tháp Sky Tower',
        description:
          'Tham quan Cầu cảng Harbour Bridge, bến du thuyền Viaduct Harbour, chinh phục miệng núi lửa đã tắt Mount Eden và ngắm toàn cảnh vịnh Hauraki từ tháp Sky Tower.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Auckland – Ngôi Làng Cổ Tích Hobbiton (Vùng Waikato)',
        description:
          'Di chuyển sang vùng Waikato liền kề (thị trấn Matamata), tham quan phim trường Hobbiton Movie Set với những ngôi nhà nhỏ xinh ẩn trong đồi cỏ xanh mướt và thưởng thức đồ uống tại quán trọ Green Dragon Inn.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Hang Động Đom Đóm Waitomo Glowworm Caves – Vườn Hamilton',
        description:
          'Đi thuyền trong bóng tối tĩnh lặng chiêm ngưỡng hàng vạn đom đóm phát sáng như bầu trời sao tại hang động Waitomo (vùng Waikato), chiều tham quan Vườn thực vật chủ đề Hamilton Gardens.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Vịnh Mission Bay – Bảo Tàng Tưởng Niệm Chiến Tranh Auckland',
        description:
          'Trở lại Auckland dạo biển Mission Bay, tham quan Bảo tàng Auckland và tự do mua sắm đặc sản mật ong Manuka, sữa cừu.',
        image: '',
        images: [],
        order: 5,
      },
      {
        day_title: 'Ngày 6: Sân Bay Auckland – Việt Nam',
        description:
          'Ra sân bay quốc tế Auckland đáp chuyến bay về Việt Nam.',
        image: '',
        images: [],
        order: 6,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Auckland kèm hành lý ký gửi',
      '05 đêm khách sạn 4 sao tại Auckland và Hamilton (Waikato)',
      'Vé tham quan phim trường Hobbiton, Hang đom đóm Waitomo và tháp Sky Tower',
      'Các bữa ăn theo chương trình & bảo hiểm du lịch quốc tế',
    ],
    services_excluded: [
      'Lệ phí xin visa New Zealand và tiền tip HDV (8 USD/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Bước vào thế giới cổ tích tại phim trường Hobbiton (vùng Waikato)',
      'Đi thuyền ngắm bầu trời sao đom đóm tại hang động Waitomo',
      'Khám phá "Thành phố của những cánh buồm" Auckland xinh đẹp',
    ],
    notes: 'Vùng Auckland và vùng Waikato giáp ranh nhau tại đảo Bắc New Zealand.',
    status: 'ACTIVE',
  },

  // --- CHÂU PHI (3 Tour) ---
  {
    code: 'INT-AF-001',
    title: 'Ai Cập Huyền Bí: Kim Tự Tháp Giza – Bảo Tàng Cairo (Cairo – Giza)',
    categoryName: 'Châu Phi',
    category: 'INTERNATIONAL',
    region: 'Châu Phi',
    destination_location: 'Cairo – Giza (Ai Cập)',
    duration: '6 Ngày 5 Đêm',
    original_price: 45900000,
    discount_percent: 8,
    price_child: 36720000,
    price_baby: 10000000,
    is_flash_sale: true,
    is_hot: true,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Chạm tay vào kỳ quan thế giới cổ đại duy nhất còn tồn tại tại hai tỉnh liền kề <strong>Cairo</strong> và <strong>Giza</strong> (Ai Cập). Chiêm ngưỡng quần thể Kim tự tháp Giza và tượng Nhân Sư vĩ đại, khám phá kho báu Pharaoh tại Đại Bảo tàng Ai Cập và du thuyền ăn tối trên dòng sông Nile huyền thoại.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Cairo (Ai Cập)',
        description:
          'Đáp chuyến bay đến thủ đô Cairo, xe đón đoàn về khách sạn nhận phòng nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Quần Thể Kim Tự Tháp Giza – Tượng Nhân Sư Sphinx – Cưỡi Lạc Đà',
        description:
          'Di chuyển sang tỉnh Giza liền kề, chiêm ngưỡng ba Kim tự tháp vĩ đại Khufu, Khafre, Menkaure, tượng Nhân Sư Sphinx huyền bí và trải nghiệm cưỡi lạc đà chụp ảnh trên sa mạc Sahara.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Kim Tự Tháp Bậc Thang Saqqara – Cố Đô Memphis',
        description:
          'Tham quan Kim tự tháp bậc thang Djoser tại Saqqara (thuộc tỉnh Giza) – công trình kiến trúc bằng đá cổ nhất lịch sử nhân loại và bảo tàng ngoài trời cố đô Memphis.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Bảo Tàng Ai Cập – Du Thuyền Sông Nile Xem Múa Bụng',
        description:
          'Trở về Cairo tham quan Bảo tàng Ai Cập lưu giữ mặt nạ vàng của vua Tutankhamun, buổi tối lên du thuyền 5 sao trên sông Nile dùng bữa tối và thưởng thức điệu múa xoay Tanoura truyền thống.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Thành Cổ Saladin – Nhà Thờ Hồi Giáo Alabaster – Chợ Cổ Khan El-Khalili',
        description:
          'Tham quan Thành cổ Saladin, Thánh đường Hồi giáo Muhammad Ali bằng đá thạch cao trắng, xưởng giấy cói Papyrus và dạo khu chợ cổ nghìn năm Khan El-Khalili.',
        image: '',
        images: [],
        order: 5,
      },
      {
        day_title: 'Ngày 6: Sân Bay Cairo – Việt Nam',
        description:
          'Ra sân bay quốc tế Cairo đáp chuyến bay về Việt Nam.',
        image: '',
        images: [],
        order: 6,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Cairo kèm hành lý ký gửi',
      '05 đêm khách sạn 4–5 sao tại Cairo / Giza',
      'Visa Ai Cập, vé tham quan Kim tự tháp Giza, Saqqara, Bảo tàng Ai Cập và du thuyền sông Nile',
      'Các bữa ăn theo chương trình & bảo hiểm du lịch quốc tế',
    ],
    services_excluded: [
      'Vé chui vào bên trong lòng Kim tự tháp Khufu và tiền tip HDV (8 USD/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Tận mắt chiêm ngưỡng kỳ quan Kim tự tháp Giza và tượng Nhân Sư',
      'Du thuyền ăn tối và thưởng thức nghệ thuật trên dòng sông Nile huyền thoại',
      'Hành trình gọn nhẹ trong vùng đô thị liền kề Cairo – Giza',
    ],
    notes: 'Cairo và Giza nằm đối diện nhau qua hai bờ sông Nile.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-AF-002',
    title: 'Nam Phi Hoang Dã: Cape Town – Mũi Hảo Vọng – Núi Bàn (Western Cape)',
    categoryName: 'Châu Phi',
    category: 'INTERNATIONAL',
    region: 'Châu Phi',
    destination_location: 'Western Cape (Nam Phi)',
    duration: '6 Ngày 5 Đêm',
    original_price: 54900000,
    discount_percent: 6,
    price_child: 43920000,
    price_baby: 12000000,
    is_flash_sale: false,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Khám phá viên ngọc quý bên bờ đại dương của lục địa đen tại tỉnh <strong>Western Cape</strong> (Nam Phi). Đi cáp treo xoay chinh phục đỉnh Núi Bàn (Table Mountain), đặt chân đến Mũi Hảo Vọng nơi giao thoa hai đại dương và ngắm chim cánh cụt châu Phi tại bãi biển Boulders.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Cape Town (Western Cape)',
        description:
          'Bay đến thành phố cảng Cape Town thuộc tỉnh Western Cape, nhận phòng khách sạn nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Chinh Phục Núi Bàn Table Mountain – Khu Phố Sắc Màu Bo-Kaap',
        description:
          'Lên đỉnh Núi Bàn (Table Mountain) bằng cáp treo ngắm toàn cảnh vịnh Table Bay tuyệt đẹp. Buổi chiều check-in khu phố cổ Bo-Kaap với những ngôi nhà sơn màu rực rỡ và dạo cảng Victoria & Alfred Waterfront.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Bán Đảo Cape – Mũi Hảo Vọng – Bãi Biển Chim Cánh Cụt Boulders',
        description:
          'Đi du thuyền ra đảo hải cẩu Duiker tại vịnh Hout Bay, tiếp tục đến Mũi Hảo Vọng (Cape of Good Hope) – điểm cực Tây Nam châu Phi, và ngắm đàn chim cánh cụt đáng yêu tại bãi biển Boulders.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Thung Lũng Rượu Vang Stellenbosch – Vườn Thực Vật Kirstenbosch',
        description:
          'Ghé thăm thị trấn cổ Stellenbosch (cùng tỉnh Western Cape) thưởng thức rượu vang Nam Phi danh tiếng, chiều dạo bộ tại Vườn thực vật Quốc gia Kirstenbosch dưới chân Núi Bàn.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Mua Sắm Tại V&A Waterfront – Sân Bay Cape Town – Việt Nam',
        description:
          'Tự do mua sắm quà lưu niệm thủ công châu Phi trước khi ra sân bay Cape Town đáp chuyến bay về Việt Nam.',
        image: '',
        images: [],
        order: 5,
      },
      {
        day_title: 'Ngày 6: Về Đến Việt Nam',
        description:
          'Về đến Việt Nam, kết thúc hành trình khám phá Nam Phi.',
        image: '',
        images: [],
        order: 6,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Cape Town kèm hành lý ký gửi',
      '04 đêm khách sạn 4 sao tại trung tâm Cape Town (tỉnh Western Cape)',
      'Vé cáp treo Núi Bàn, vé tham quan Mũi Hảo Vọng, bãi biển Boulders và du thuyền vịnh Hout Bay',
      'Các bữa ăn đặc sản Nam Phi (thịt đà điểu, bào ngư, hải sản) & bảo hiểm quốc tế',
    ],
    services_excluded: [
      'Lệ phí xin visa Nam Phi và tiền tip HDV (8 USD/ngày)',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Check-in Mũi Hảo Vọng huyền thoại và bãi biển chim cánh cụt Boulders',
      'Chinh phục kỳ quan thiên nhiên Núi Bàn (Table Mountain) bằng cáp treo',
      'Toàn bộ hành trình gói gọn trong tỉnh Western Cape, Nam Phi',
    ],
    notes: 'Cape Town, Mũi Hảo Vọng và Stellenbosch đều thuộc tỉnh Western Cape, Nam Phi.',
    status: 'ACTIVE',
  },
  {
    code: 'INT-AF-003',
    title: 'Ma Rốc Nghìn Lẻ Một Đêm: Casablanca – Marrakech (Casablanca-Settat – Marrakech-Safi)',
    categoryName: 'Châu Phi',
    category: 'INTERNATIONAL',
    region: 'Châu Phi',
    destination_location: 'Casablanca-Settat – Marrakech-Safi (Ma Rốc)',
    duration: '6 Ngày 5 Đêm',
    original_price: 51500000,
    discount_percent: 5,
    price_child: 41200000,
    price_baby: 12000000,
    is_flash_sale: false,
    is_hot: false,
    main_image: '',
    gallery: [],
    content_html:
      '<p>Bước vào câu chuyện cổ tích Nghìn lẻ một đêm tại Vương quốc Ma Rốc qua hai vùng liền kề <strong>Casablanca-Settat</strong> và <strong>Marrakech-Safi</strong>. Chiêm ngưỡng Thánh đường Hồi giáo Hassan II bên bờ Đại Tây Dương, lạc bước trong khu phố cổ Medina đỏ rực tại Marrakech và quảng trường sôi động Jemaa el-Fnaa.</p>',
    itinerary: [
      {
        day_title: 'Ngày 1: Việt Nam – Sân Bay Quốc Tế Mohammed V (Casablanca)',
        description:
          'Bay đến Casablanca – thành phố cảng sầm uất nhất Ma Rốc, nhận phòng khách sạn nghỉ ngơi.',
        image: '',
        images: [],
        order: 1,
      },
      {
        day_title: 'Ngày 2: Thánh Đường Hồi Giáo Hassan II – Đại Lộ Ven Biển Corniche',
        description:
          'Tham quan Đại Thánh đường Hồi giáo Hassan II với ngọn tháp cao 210m vươn ra bờ Đại Tây Dương, dạo khu phố Art Deco Habous và thưởng thức trà bạc hà Ma Rốc.',
        image: '',
        images: [],
        order: 2,
      },
      {
        day_title: 'Ngày 3: Casablanca – Thành Phố Đỏ Marrakech – Cung Điện Bahia',
        description:
          'Di chuyển sang vùng Marrakech-Safi liền kề, tham quan Cung điện Hoàng gia Bahia với nghệ thuật khảm gạch Zellige tinh xảo và Thánh đường Koutoubia biểu tượng của Marrakech.',
        image: '',
        images: [],
        order: 3,
      },
      {
        day_title: 'Ngày 4: Vườn Thực Vật Jardin Majorelle – Quảng Trường Jemaa El-Fnaa',
        description:
          'Check-in khu vườn sắc xanh cobalt Jardin Majorelle nổi tiếng của nhà thiết kế Yves Saint Laurent, chiều dạo chợ truyền thống Souk và hòa mình vào không khí lễ hội tại Quảng trường Jemaa el-Fnaa.',
        image: '',
        images: [],
        order: 4,
      },
      {
        day_title: 'Ngày 5: Marrakech – Trở Về Casablanca – Mua Sắm Morocco Mall',
        description:
          'Quay về Casablanca, tự do mua sắm dầu Argan nguyên chất và đồ thủ công mỹ nghệ tại trung tâm thương mại Morocco Mall.',
        image: '',
        images: [],
        order: 5,
      },
      {
        day_title: 'Ngày 6: Sân Bay Casablanca – Việt Nam',
        description:
          'Ra sân bay quốc tế Mohammed V đáp chuyến bay về Việt Nam.',
        image: '',
        images: [],
        order: 6,
      },
    ],
    services_included: [
      'Vé máy bay khứ hồi Việt Nam – Casablanca kèm hành lý ký gửi',
      '05 đêm khách sạn 4 sao / Riad truyền thống tại Casablanca và Marrakech',
      'Visa Ma Rốc, vé tham quan Thánh đường Hassan II, Cung điện Bahia và Vườn Majorelle',
      'Các bữa ăn đặc sản Ma Rốc (Tagine, Couscous) & bảo hiểm du lịch quốc tế',
    ],
    services_excluded: [
      'Tiền tip cho HDV & tài xế (8 USD/ngày) và chi phí cá nhân',
    ],
    special_conditions: BOOKING_POLICY_NOTE,
    highlights: [
      'Chiêm ngưỡng Đại Thánh đường Hassan II uy nghi bên bờ Đại Tây Dương',
      'Khám phá "Thành phố Đỏ" Marrakech với Vườn Majorelle và quảng trường Jemaa el-Fnaa',
      'Hành trình gói gọn trong 2 vùng hành chính giáp ranh tại Ma Rốc',
    ],
    notes: 'Vùng Casablanca-Settat và vùng Marrakech-Safi giáp ranh nhau tại miền Trung Ma Rốc.',
    status: 'ACTIVE',
  },
];

async function seedTours() {
  try {
    if (!MONGO_URI) {
      throw new Error('MONGO_URI chưa được cấu hình trong file backend/.env');
    }
    await mongoose.connect(MONGO_URI);
    console.log('✅ Đã kết nối MongoDB thành công!');

    // 1. Lấy danh sách Category hiện có trong DB (hoặc tự động tạo nếu chưa tồn tại)
    const categoryNames = [
      'Châu Đại Dương',
      'Châu Phi',
      'Châu Mỹ',
      'Châu Âu',
      'Châu Á',
      'Miền Nam',
      'Miền Trung',
      'Miền Bắc',
    ];

    const categoryMap = {};
    for (const name of categoryNames) {
      let cat = await Category.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') } });
      if (!cat) {
        console.log(`⚠️ Không tìm thấy danh mục "${name}", tiến hành tạo mới...`);
        cat = await Category.create({ name });
      }
      categoryMap[name] = cat._id;
    }

    // 2. Xóa dữ liệu tour mẫu cũ có cùng mã code để tránh lỗi trùng unique key khi chạy lại script
    const codes = rawTours.map((t) => t.code);
    await Tour.deleteMany({ code: { $in: codes } });

    // 3. Tạo mới từng Tour (dùng save({ validateBeforeSave: false }) để giữ main_image = '' theo yêu cầu
    //    đồng thời vẫn kích hoạt hook pre('save') tự động tính sale_price)
    let createdCount = 0;
    for (const item of rawTours) {
      const { categoryName, ...tourFields } = item;
      const category_id = categoryMap[categoryName];

      if (!category_id) {
        throw new Error(`Không ánh xạ được category_id cho danh mục: ${categoryName}`);
      }

      const tourDoc = new Tour({
        ...tourFields,
        category_id,
      });

      await tourDoc.save({ validateBeforeSave: false });
      createdCount++;
    }

    console.log(`🎉 Đã tạo thành công ${createdCount} tour mẫu (15 tour trong nước + 25 tour nước ngoài)!`);
  } catch (error) {
    console.error('❌ Lỗi khi chạy seedTour.js:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Đã ngắt kết nối MongoDB.');
  }
}

seedTours();
