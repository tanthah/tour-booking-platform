const DEFAULT_PAGES = [
  {
    slug: 'about',
    title: 'Về TourGo',
    subtitle: 'Khám phá thế giới – Kết nối hành trình cùng trải nghiệm du lịch trọn vẹn.',
    sections: [
      {
        heading: 'Câu chuyện thương hiệu',
        body: 'TourGo được xây dựng với mong muốn giúp du khách Việt Nam dễ dàng tìm kiếm, so sánh và đặt các tour du lịch chất lượng trong và ngoài nước với lịch trình minh bạch, giá cả rõ ràng.',
      },
      {
        heading: 'Sứ mệnh & Giá trị cốt lõi',
        body: 'Chúng tôi đặt sự an toàn, tiện lợi và trải nghiệm thực tế của khách hàng lên hàng đầu. Mọi hành trình đều được theo dõi trực tuyến, hỗ trợ nhanh chóng trước, trong và sau chuyến đi.',
      },
      {
        heading: 'Cam kết dịch vụ',
        body: 'Thông tin tour minh bạch, thanh toán an toàn qua nhiều phương thức, đội ngũ hướng dẫn viên tận tâm và chính sách hoàn/hủy rõ ràng.',
      },
    ],
  },
  {
    slug: 'terms',
    title: 'Điều khoản và Điều kiện sử dụng',
    subtitle: 'Quy định chung về đặt tour, thanh toán, hoàn/hủy dịch vụ và trách nhiệm các bên khi sử dụng nền tảng TourGo.',
    content: `I) QUY ĐỊNH CHUNG VÀ CHẤP NHẬN ĐIỀU KHOẢN
Khi truy cập website, đăng ký tài khoản hoặc thực hiện đặt tour tại TourGo, Quý khách xác nhận đã đọc, hiểu và đồng ý tuân thủ toàn bộ Điều khoản và Điều kiện dưới đây.
• Giá tất cả các dịch vụ trên hệ thống được tính theo đơn vị tiền tệ Việt Nam (VNĐ).
• Giá tour đã bao gồm các hạng mục được liệt kê rõ trong phần "Bao gồm" tại trang chi tiết tour. TourGo không có nghĩa vụ chi trả các chi phí cá nhân hoặc dịch vụ phát sinh ngoài chương trình.

II) TÀI KHOẢN VÀ THÔNG TIN KHÁCH HÀNG
• Quý khách có trách nhiệm cung cấp thông tin cá nhân chính xác (họ tên, email, số điện thoại, ngày sinh, số CCCD/Hộ chiếu) để phục vụ việc đặt vé, lưu trú, bảo hiểm du lịch và thủ tục xuất nhập cảnh (nếu có).
• Quý khách tự bảo mật thông tin đăng nhập, mật khẩu và mã xác thực OTP. Mọi giao dịch phát sinh từ tài khoản của Quý khách được xem là do chính Quý khách thực hiện.

III) CÁC HÌNH THỨC THANH TOÁN VÀ GIỮ CHỖ
1. Thanh toán trực tuyến qua cổng ZaloPay:
• Hỗ trợ thanh toán qua ví điện tử ZaloPay, thẻ ATM nội địa có đăng ký Internet Banking và thẻ quốc tế (Visa, MasterCard, JCB).
• Đơn hàng được xác nhận tự động ngay sau khi cổng thanh toán thông báo giao dịch thành công.
2. Thời hạn giữ chỗ:
• Đơn hàng chưa thanh toán sẽ được giữ chỗ trong thời gian quy định của hệ thống. Sau thời hạn này, nếu chưa ghi nhận thanh toán thành công, hệ thống sẽ tự động hủy đơn để giải phóng chỗ cho khách hàng khác.

IV) QUY ĐỊNH HỦY TOUR VÀ HOÀN TIỀN
1. Trường hợp hủy tour từ phía TourGo:
• Nếu tour không đủ số lượng khách tối thiểu để khởi hành hoặc vì lý do bất khả kháng (thiên tai, dịch bệnh, thời tiết nguy hiểm, sự cố hàng không), TourGo sẽ thông báo sớm nhất cho Quý khách để thỏa thuận dời ngày khởi hành mới hoặc hoàn trả 100% số tiền đã thanh toán.
2. Trường hợp hủy tour từ phía Khách hàng:
• Quý khách có thể gửi yêu cầu hủy tour trực tiếp tại mục "Hồ sơ cá nhân > Đơn hàng của tôi" trước ngày khởi hành.
• Mức phí hủy tour và tỷ lệ hoàn tiền được áp dụng tùy theo thời điểm hủy so với ngày khởi hành (hủy sớm trước nhiều ngày sẽ được hoàn tỷ lệ cao hơn; hủy sát ngày khởi hành có thể chịu phí tới 100% giá trị tour hoặc chi phí vé máy bay/dịch vụ đã xuất).
• Tiền hoàn lại (nếu đủ điều kiện) sẽ được xử lý về phương thức thanh toán ban đầu sau khi hệ thống xác nhận hoàn tất.

V) LỊCH TRÌNH, HÀNH LÝ VÀ YÊU CẦU ĐẶC BIỆT
• Tùy theo điều kiện thực tế (thời tiết, giao thông, giờ bay), thứ tự các điểm tham quan có thể được điều chỉnh linh hoạt nhưng vẫn đảm bảo đầy đủ các điểm chính trong chương trình.
• Quý khách có yêu cầu đặc biệt (ăn chay, phòng riêng, hỗ trợ người cao tuổi/trẻ em) vui lòng ghi chú khi đặt tour hoặc liên hệ trước với bộ phận hỗ trợ.
• Quý khách tự bảo quản hành lý và tư trang cá nhân trong suốt hành trình; TourGo sẽ hỗ trợ liên hệ các đơn vị liên quan nếu xảy ra thất lạc.

VI) NỘI DUNG ĐÁNH GIÁ VÀ QUYỀN SỞ HỮU TRÍ TUỆ
• Khách hàng sau khi hoàn thành tour có thể gửi đánh giá trung thực, văn minh; TourGo có quyền ẩn các bình luận spam, quảng cáo hoặc chứa ngôn từ vi phạm pháp luật.
• Toàn bộ thiết kế, logo, hình ảnh, bài viết và album kỷ niệm trên website thuộc quyền sở hữu của TourGo. Mọi tranh chấp phát sinh (nếu có) sẽ được ưu tiên giải quyết thông qua thương lượng hoặc theo quy định pháp luật hiện hành.`,
    sections: [],
  },
  {
    slug: 'privacy',
    title: 'Chính sách bảo mật thông tin khách hàng',
    subtitle: 'TourGo cam kết bảo vệ quyền riêng tư và dữ liệu cá nhân của Quý khách bằng các tiêu chuẩn bảo mật rõ ràng, minh bạch.',
    content: `Chính sách bảo mật này giải thích cách TourGo thu thập, sử dụng, lưu trữ và bảo vệ thông tin cá nhân của Quý khách khi sử dụng nền tảng đặt tour trực tuyến của chúng tôi.

1. Thu thập thông tin cá nhân và mục đích sử dụng
Việc thu thập thông tin giúp TourGo cung cấp dịch vụ đặt tour chính xác và hỗ trợ khách hàng tốt nhất. Thông tin thu thập bao gồm: họ tên, email, số điện thoại, ngày sinh, giới tính, địa chỉ, số CCCD/Hộ chiếu (khi đi tour) và lịch sử đơn hàng.
Cụ thể, thông tin được sử dụng để:
• Hỗ trợ đặt chỗ, xác nhận đơn hàng và xử lý thanh toán trực tuyến qua ZaloPay.
• Gửi mã OTP xác thực tài khoản, khôi phục mật khẩu và thông báo trạng thái đơn hàng.
• Cập nhật tiến độ hành trình tour theo thời gian thực và gửi thiệp/album kỷ niệm sau chuyến đi.
• Giải đáp thắc mắc, khiếu nại và tiếp nhận yêu cầu từ trang Liên hệ.
• Cải thiện chất lượng dịch vụ, giao diện website và trải nghiệm tìm kiếm tour.

2. Lưu trữ và bảo vệ dữ liệu cá nhân
• Mật khẩu người dùng được mã hóa một chiều trước khi lưu vào cơ sở dữ liệu MongoDB.
• Phiên đăng nhập được xác thực qua JWT (JSON Web Token); các khóa bí mật và thông tin kết nối hệ thống được quản lý tập trung qua biến môi trường (.env), không lưu cứng trong mã nguồn.
• Hình ảnh đại diện và ảnh kỷ niệm chuyến đi được lưu trữ an toàn thông qua dịch vụ đám mây Cloudinary.
• Chỉ quản trị viên và nhân viên được phân quyền hợp lệ mới có thể truy cập thông tin phục vụ việc điều hành tour và chăm sóc khách hàng.

3. Chia sẻ thông tin với bên thứ ba
TourGo cam kết không bán, cho thuê hoặc trao đổi thông tin cá nhân của Quý khách cho bất kỳ bên thứ ba nào vì mục đích thương mại. Thông tin chỉ được cung cấp trong phạm vi cần thiết cho:
• Đối tác hàng không, lưu trú, vận chuyển và bảo hiểm du lịch để hoàn tất thủ tục chuyến đi.
• Cổng thanh toán trực tuyến (ZaloPay) để thực hiện giao dịch thanh toán hoặc hoàn tiền.
• Cơ quan nhà nước có thẩm quyền khi có yêu cầu hợp pháp theo quy định của pháp luật.

4. Thời gian lưu trữ thông tin
Dữ liệu cá nhân của Quý khách được lưu trữ trong suốt thời gian tài khoản còn hoạt động hoặc theo thời hạn cần thiết để thực hiện các nghĩa vụ pháp lý, giải quyết tranh chấp và tra cứu lịch sử giao dịch.

5. Quyền của khách hàng đối với dữ liệu cá nhân
• Quý khách có quyền xem, chỉnh sửa thông tin cá nhân và ảnh đại diện bất kỳ lúc nào tại trang Hồ sơ cá nhân.
• Quý khách có quyền quản lý danh sách tour yêu thích, theo dõi thông báo và lịch sử đơn hàng.
• Nếu cần hỗ trợ chỉnh sửa dữ liệu đặc biệt hoặc yêu cầu xóa thông tin tài khoản, Quý khách vui lòng gửi yêu cầu qua trang Liên hệ hoặc email hỗ trợ của TourGo.

6. Cập nhật chính sách bảo mật
Chính sách bảo mật có thể được cập nhật định kỳ để phù hợp với quy định pháp luật và nâng cấp hệ thống. Ngày cập nhật gần nhất luôn được hiển thị trên đầu trang để Quý khách tiện theo dõi.`,
    sections: [],
  },
  {
    slug: 'guide-booking',
    title: 'Hướng dẫn đặt tour',
    subtitle: 'Quy trình 4 bước đặt tour nhanh chóng và dễ dàng trên TourGo.',
    sections: [
      {
        heading: 'Bước 1: Tìm kiếm & chọn tour',
        body: 'Truy cập mục Tour trong nước hoặc Tour nước ngoài, lọc theo điểm đến, ngày khởi hành và mức giá phù hợp để xem chi tiết lịch trình.',
      },
      {
        heading: 'Bước 2: Chọn ngày khởi hành & số lượng khách',
        body: 'Tại trang chi tiết tour, chọn đợt khởi hành còn chỗ, nhập số lượng người lớn/trẻ em và thêm vào giỏ hàng hoặc đặt ngay.',
      },
      {
        heading: 'Bước 3: Nhập thông tin & áp mã ưu đãi',
        body: 'Kiểm tra lại thông tin liên hệ, danh sách hành khách và nhập mã giảm giá (nếu có) tại trang thanh toán.',
      },
      {
        heading: 'Bước 4: Thanh toán & theo dõi hành trình',
        body: 'Hoàn tất thanh toán để nhận xác nhận đơn hàng. Bạn có thể theo dõi trạng thái đơn và hành trình tour ngay trong Hồ sơ cá nhân.',
      },
    ],
  },
  {
    slug: 'guide-payment',
    title: 'Hướng dẫn thanh toán',
    subtitle: 'Thông tin các phương thức thanh toán được hỗ trợ trên TourGo.',
    sections: [
      {
        heading: '1. Thanh toán trực tuyến qua ZaloPay',
        body: 'Hệ thống hỗ trợ thanh toán nhanh qua cổng ZaloPay với thẻ ATM nội địa, thẻ quốc tế hoặc ví điện tử. Đơn hàng được xác nhận tự động ngay sau khi giao dịch thành công.',
      },
      {
        heading: '2. Thời hạn giữ chỗ',
        body: 'Đơn hàng chưa thanh toán sẽ được giữ chỗ trong thời gian quy định. Nếu quá hạn thanh toán, hệ thống sẽ tự động hủy để nhường chỗ cho khách khác.',
      },
      {
        heading: '3. Hóa đơn & chứng từ',
        body: 'Lịch sử giao dịch và chi tiết thanh toán được lưu đầy đủ trong mục Đơn hàng của tôi để bạn dễ dàng tra cứu.',
      },
    ],
  },
  {
    slug: 'guide-refund',
    title: 'Chính sách Hoàn / Hủy tour',
    subtitle: 'Quy định về hủy đơn, hoàn tiền và hỗ trợ thay đổi lịch trình.',
    sections: [
      {
        heading: '1. Điều kiện hủy tour',
        body: 'Khách hàng có thể gửi yêu cầu hủy tour trực tiếp tại mục Đơn hàng của tôi trước ngày khởi hành theo mốc thời gian quy định của từng tour.',
      },
      {
        heading: '2. Mức phí hủy & hoàn tiền',
        body: 'Tỷ lệ hoàn tiền phụ thuộc vào thời điểm hủy so với ngày khởi hành và trạng thái thanh toán. Khoản hoàn sẽ được xử lý về phương thức thanh toán ban đầu.',
      },
      {
        heading: '3. Trường hợp bất khả kháng',
        body: 'Nếu chuyến đi bị ảnh hưởng bởi thời tiết xấu hoặc sự cố khách quan, TourGo sẽ phối hợp hỗ trợ dời lịch hoặc hoàn tiền theo chính sách bảo vệ khách hàng.',
      },
    ],
  },
];

const DEFAULT_FAQS = [
  {
    question: 'Làm thế nào để đặt tour trên TourGo?',
    answer: 'Bạn chỉ cần chọn tour mong muốn, chọn ngày khởi hành và số lượng khách, sau đó điền thông tin liên hệ và thanh toán tại trang Checkout.',
    category: 'booking',
    order: 1,
  },
  {
    question: 'Tôi có thể thanh toán bằng những hình thức nào?',
    answer: 'Hiện tại TourGo hỗ trợ thanh toán trực tuyến an toàn qua ZaloPay (ví điện tử, thẻ nội địa, thẻ quốc tế).',
    category: 'payment',
    order: 2,
  },
  {
    question: 'Tôi có thể hủy tour và được hoàn tiền không?',
    answer: 'Có. Bạn có thể vào mục Hồ sơ cá nhân > Đơn hàng của tôi để gửi yêu cầu hủy tour. Mức hoàn tiền áp dụng theo thời điểm hủy trước ngày khởi hành.',
    category: 'refund',
    order: 3,
  },
  {
    question: 'Làm sao để theo dõi hành trình tour sau khi đã đặt?',
    answer: 'Sau khi đơn hàng được xác nhận, bạn vào Hồ sơ cá nhân > Hành trình tour để xem các điểm dừng, lịch trình chi tiết và bản đồ theo dõi.',
    category: 'booking',
    order: 4,
  },
  {
    question: 'Tôi quên mật khẩu tài khoản thì phải làm sao?',
    answer: 'Bạn bấm nút Đăng nhập, chọn Quên mật khẩu và nhập email đã đăng ký để nhận mã OTP xác thực đặt lại mật khẩu mới.',
    category: 'account',
    order: 5,
  },
];

module.exports = { DEFAULT_PAGES, DEFAULT_FAQS };
