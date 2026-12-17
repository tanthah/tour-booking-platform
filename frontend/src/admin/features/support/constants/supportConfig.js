/**
 * Cấu hình nhóm trang CMS, đường dẫn công khai, danh mục FAQ và nội dung mẫu chuẩn
 * cho phân hệ Quản lý Trang thông tin & Hỗ trợ (/admin/support).
 */

export const SUPPORT_SIDEBAR_GROUPS = [
  {
    key: 'company',
    label: 'Trang giới thiệu',
    items: [
      { key: 'about', type: 'page', shortLabel: 'Giới thiệu', publicPath: '/gioi-thieu' },
      { key: 'terms', type: 'page', shortLabel: 'Điều khoản sử dụng', publicPath: '/dieu-khoan' },
      {
        key: 'privacy',
        type: 'page',
        shortLabel: 'Chính sách bảo mật',
        publicPath: '/chinh-sach-bao-mat',
      },
    ],
  },
  {
    key: 'support',
    label: 'Trang hỗ trợ',
    items: [
      {
        key: 'guide-booking',
        type: 'page',
        shortLabel: 'Hướng dẫn đặt tour',
        publicPath: '/ho-tro?tab=booking',
      },
      {
        key: 'guide-payment',
        type: 'page',
        shortLabel: 'Thanh toán',
        publicPath: '/ho-tro?tab=payment',
      },
      {
        key: 'guide-refund',
        type: 'page',
        shortLabel: 'Hoàn / Hủy tour',
        publicPath: '/ho-tro?tab=refund',
      },
      {
        key: 'faqs',
        type: 'module',
        shortLabel: 'Câu hỏi thường gặp (FAQ)',
        publicPath: '/cau-hoi-thuong-gap',
      },
      {
        key: 'contacts',
        type: 'module',
        shortLabel: 'Liên hệ khách hàng',
        publicPath: '/lien-he',
      },
    ],
  },
];

export const SUPPORT_PAGE_META = {
  about: {
    label: 'Giới thiệu (Về TourGo)',
    shortLabel: 'Giới thiệu',
    publicPath: '/gioi-thieu',
    groupKey: 'company',
    groupLabel: 'Về TourGo',
  },
  terms: {
    label: 'Điều khoản sử dụng',
    shortLabel: 'Điều khoản sử dụng',
    publicPath: '/dieu-khoan',
    groupKey: 'company',
    groupLabel: 'Về TourGo',
  },
  privacy: {
    label: 'Chính sách bảo mật',
    shortLabel: 'Chính sách bảo mật',
    publicPath: '/chinh-sach-bao-mat',
    groupKey: 'company',
    groupLabel: 'Về TourGo',
  },
  'guide-booking': {
    label: 'Hướng dẫn đặt tour',
    shortLabel: 'Hướng dẫn đặt tour',
    publicPath: '/ho-tro?tab=booking',
    groupKey: 'support',
    groupLabel: 'Hỗ trợ khách hàng',
  },
  'guide-payment': {
    label: 'Hướng dẫn thanh toán',
    shortLabel: 'Thanh toán',
    publicPath: '/ho-tro?tab=payment',
    groupKey: 'support',
    groupLabel: 'Hỗ trợ khách hàng',
  },
  'guide-refund': {
    label: 'Chính sách Hoàn / Hủy tour',
    shortLabel: 'Hoàn / Hủy tour',
    publicPath: '/ho-tro?tab=refund',
    groupKey: 'support',
    groupLabel: 'Hỗ trợ khách hàng',
  },
};

export const FAQ_CATEGORY_LABELS = {
  booking: 'Đặt tour',
  payment: 'Thanh toán',
  refund: 'Hoàn / Hủy',
  account: 'Tài khoản',
  other: 'Khác',
};

export const FAQ_CATEGORY_OPTIONS = [
  { value: 'all', label: 'Tất cả nhóm' },
  ...Object.entries(FAQ_CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
];

export const DEFAULT_PAGE_PRESETS = {
  about: {
    title: 'Về TourGo',
    subtitle: 'Khám phá thế giới – Kết nối hành trình cùng trải nghiệm du lịch trọn vẹn.',
    content: `## Câu chuyện thương hiệu
**TourGo** được xây dựng với mong muốn giúp du khách Việt Nam dễ dàng tìm kiếm, so sánh và đặt các tour du lịch chất lượng trong và ngoài nước với lịch trình minh bạch, giá cả rõ ràng. Thay vì phải chờ đợi kiểm tra chỗ trống qua tin nhắn rời rạc hay lo ngại rủi ro khi giao dịch thiếu xác thực, TourGo mang đến một nền tảng đặt tour trực tuyến chủ động 24/7 — nơi mọi thông tin từ lịch trình từng ngày, bảng giá theo độ tuổi đến số chỗ còn lại đều được hiển thị công khai theo thời gian thực.

## Sứ mệnh & Giá trị cốt lõi
Chúng tôi đặt sự **an toàn, tiện lợi và trải nghiệm thực tế** của khách hàng lên hàng đầu. Với TourGo, một chuyến đi trọn vẹn không chỉ dừng lại ở bước đặt chỗ thành công mà là sự đồng hành liền mạch qua từng giai đoạn:
- **Trước chuyến đi:** Tự do khám phá các hành trình trong nước, quốc tế (Châu Á, Châu Âu, Châu Mỹ) cùng cẩm nang du lịch hữu ích; đặt tour nhanh chóng và quản lý mọi đơn hàng tập trung trên tài khoản cá nhân.
- **Trong chuyến đi:** Theo dõi trực tiếp tiến độ từng điểm tham quan trên bản đồ trực tuyến và nhận thông báo tức thì kèm lý do rõ ràng nếu có điều chỉnh lịch trình thực tế.
- **Sau chuyến đi:** Lưu giữ kỷ niệm riêng tư với **Album ảnh cá nhân hóa** (chỉ hiển thị những khoảnh khắc được gắn riêng cho bạn) cùng **Thiệp điện tử tri ân** từ đội ngũ tổ chức.

## Cam kết dịch vụ
- **Thông tin minh bạch:** Lịch trình chi tiết, bảng giá theo đối tượng độ tuổi và các dịch vụ bao gồm/không bao gồm luôn được công bố rõ ràng trước khi đặt.
- **Thanh toán an toàn, linh hoạt:** Hỗ trợ thanh toán trực tuyến bảo mật qua cổng **ZaloPay** hoặc thanh toán trực tiếp tại quầy với tùy chọn đặt cọc linh hoạt.
- **Hướng dẫn viên tận tâm:** Đội ngũ hướng dẫn viên giàu kinh nghiệm đồng hành xuyên suốt, theo sát lộ trình và hỗ trợ kịp thời cho từng thành viên trong đoàn.
- **Chính sách rõ ràng:** Quy định đặt tour, bảo mật thông tin và hoàn/hủy dịch vụ được chuẩn hóa minh bạch tại hệ thống Hướng dẫn hỗ trợ và Điều khoản sử dụng.`,
  },
  terms: {
    title: 'Điều khoản và Điều kiện sử dụng',
    subtitle:
      'Quy định chung về đặt tour, thanh toán, hoàn/hủy dịch vụ và trách nhiệm các bên khi sử dụng nền tảng TourGo.',
    content: `## I) Quy định chung và chấp nhận điều khoản
Khi truy cập website, đăng ký tài khoản hoặc thực hiện đặt tour tại TourGo, Quý khách xác nhận đã đọc, hiểu và đồng ý tuân thủ toàn bộ Điều khoản và Điều kiện dưới đây.
- Giá tất cả các dịch vụ trên hệ thống được tính theo đơn vị tiền tệ Việt Nam (**VNĐ**).
- Giá tour đã bao gồm các hạng mục được liệt kê rõ trong phần "Bao gồm" tại trang chi tiết tour. TourGo không có nghĩa vụ chi trả các chi phí cá nhân hoặc dịch vụ phát sinh ngoài chương trình.
- Giỏ hàng có thể lưu nhiều tour, nhưng mỗi đơn đặt tour (\`booking\`) chỉ được thanh toán **duy nhất 1 tour**.
- Hệ thống đóng nhận khách mới đối với các lịch khởi hành trong vòng **≤ 5 ngày** trước ngày khởi hành (\`D-5\` đến \`D-1\`) để chốt danh sách điều hành.

## II) Tài khoản và thông tin khách hàng
- Quý khách có trách nhiệm cung cấp thông tin cá nhân chính xác (họ tên, email, số điện thoại, ngày sinh, giới tính, số CCCD/CMND hoặc mã định danh đối với trẻ em/em bé) để phục vụ việc đặt dịch vụ, lưu trú, bảo hiểm du lịch và điều hành tour.
- Quý khách tự bảo mật thông tin đăng nhập, mật khẩu và mã xác thực OTP (6 chữ số, hiệu lực 2 phút). Mọi giao dịch phát sinh từ tài khoản của Quý khách được xem là do chính Quý khách thực hiện.

## III) Các hình thức thanh toán và giữ chỗ
1. **Phương thức thanh toán:**
  - **Cổng thanh toán ZaloPay (Mã QR động / Ví ZaloPay):** Quét mã QR ZaloPay động trực tiếp trên website hoặc thanh toán qua ứng dụng ZaloPay. Đơn hàng được xác nhận tự động ngay sau khi cổng thanh toán thông báo giao dịch thành công.
  - **Thanh toán tại quầy:** Thanh toán trực tiếp tại văn phòng công ty trước ngày khởi hành.
2. **Mức thanh toán theo thời điểm đặt tour:**
  - **Đặt trước ≥ 19 ngày:** Được chọn **đặt cọc 30%** hoặc **thanh toán toàn bộ 100%**. Phần còn lại (**70%**) phải được thanh toán đủ trước hoặc trong ngày **D-16** (16 ngày trước khởi hành).
  - **Đặt trước từ 6 đến 18 ngày:** Bắt buộc **thanh toán toàn bộ 100%**, không áp dụng đặt cọc.
3. **Thời hạn giữ chỗ & QR thanh toán:** Đơn hàng chưa thanh toán được giữ chỗ tối đa **30 phút** kể từ thời điểm tạo đơn (áp dụng cho cả thanh toán 100% và đặt cọc 30%). Mã QR thanh toán ZaloPay có hiệu lực **15 phút**. Nếu quá hạn giữ chỗ mà chưa ghi nhận thanh toán và không còn QR hiệu lực, hệ thống tự động hủy đơn, giải phóng chỗ giữ tạm và hoàn lượt mã giảm giá.

## IV) Quy định hủy tour và hoàn tiền
**1. Trường hợp hủy tour từ phía TourGo:** Nếu tour không đủ số lượng khách tối thiểu để khởi hành hoặc vì lý do bất khả kháng (thiên tai, dịch bệnh, thời tiết nguy hiểm, sự cố vận chuyển), TourGo sẽ thông báo sớm nhất cho Quý khách để thỏa thuận dời ngày khởi hành mới hoặc hoàn trả 100% số tiền đã thanh toán.

**2. Trường hợp hủy tour từ phía Khách hàng:** Quý khách gửi yêu cầu hủy tour trực tiếp tại mục "Hồ sơ cá nhân > Đơn hàng của tôi" trước ngày khởi hành. Yêu cầu hủy được xử lý qua **quy trình 2 bước** (nhân viên tiếp nhận kiểm tra → quản trị viên phê duyệt hủy và hoàn tiền), không hủy tức thì ngay khi gửi yêu cầu.

> Biểu phí hủy tour được tính trên **tổng giá trị đơn hàng** theo số ngày còn lại trước ngày khởi hành (\`tiền hoàn = max(0, số tiền đã thanh toán - phí hủy)\`). Thời hạn xử lý hoàn tiền tiêu chuẩn là trong vòng **7 ngày** về phương thức thanh toán ban đầu sau khi yêu cầu được phê duyệt.
>
> **Lưu ý đối với đơn đặt cọc 30% quá hạn thanh toán 70%:** Nếu quá mốc **D-16** Quý khách chưa hoàn tất phần còn lại và đơn bị hủy quá hạn, hệ thống vẫn áp dụng biểu phí hủy chuẩn trên tổng giá trị đơn hàng. Vì sau mốc **D-16** (còn ≤ 15 ngày trước khởi hành) phí hủy tối thiểu là **50%** — cao hơn khoản cọc **30%** đã đóng — nên số tiền hoàn lại trong trường hợp này sẽ là **0 đ**.

| Thời điểm hủy trước ngày khởi hành | Mức phí hủy | Ghi chú |
| --- | --- | --- |
| Trên 20 ngày (\`> 20 ngày\`) | **3%** | Hoàn phần chênh lệch trong 7 ngày |
| Từ 16 – 20 ngày | **25%** | Hoàn phần chênh lệch trong 7 ngày |
| Từ 11 – 15 ngày | **50%** | Hoàn phần chênh lệch trong 7 ngày |
| Từ 6 – 10 ngày | **75%** | Hoàn phần chênh lệch trong 7 ngày |
| Từ 5 ngày trở xuống (\`≤ 5 ngày\`) | **100%** | Không hoàn tiền |

## V) Lịch trình, hành lý và yêu cầu đặc biệt
- Tùy theo điều kiện thực tế (thời tiết, giao thông, giờ khởi hành), thứ tự các điểm tham quan có thể được điều chỉnh linh hoạt (có thông báo lý do và cập nhật lịch trình) nhưng vẫn đảm bảo đầy đủ các điểm chính trong chương trình.
- Quý khách có yêu cầu đặc biệt (ăn uống, phòng riêng, điểm đón, hỗ trợ người cao tuổi/trẻ em) vui lòng ghi chú trong ô "Ghi chú đặc biệt" khi đặt tour hoặc liên hệ trước với bộ phận hỗ trợ.
- Quý khách tự bảo quản hành lý và tư trang cá nhân trong suốt hành trình; TourGo sẽ hỗ trợ liên hệ các đơn vị liên quan nếu xảy ra thất lạc.

## VI) Nội dung đánh giá và quyền sở hữu trí tuệ
- Khách hàng sau khi hoàn thành tour có thể gửi đánh giá trung thực, văn minh; TourGo có quyền ẩn các bình luận spam, quảng cáo hoặc chứa ngôn từ vi phạm pháp luật.
- Toàn bộ thiết kế, logo, hình ảnh, bài viết và album kỷ niệm trên website thuộc quyền sở hữu của TourGo. Mọi tranh chấp phát sinh (nếu có) sẽ được ưu tiên giải quyết thông qua thương lượng hoặc theo quy định pháp luật hiện hành.`,
  },
  privacy: {
    title: 'Chính sách bảo mật thông tin khách hàng',
    subtitle:
      'TourGo cam kết bảo vệ quyền riêng tư và dữ liệu cá nhân của Quý khách bằng các tiêu chuẩn bảo mật rõ ràng, minh bạch.',
    content: `Chính sách bảo mật này giải thích cách TourGo thu thập, sử dụng, lưu trữ và bảo vệ thông tin cá nhân của Quý khách khi sử dụng nền tảng đặt tour trực tuyến của chúng tôi.

## 1. Thu thập thông tin cá nhân và mục đích sử dụng
Việc thu thập thông tin giúp TourGo cung cấp dịch vụ đặt tour chính xác và hỗ trợ khách hàng tốt nhất. Thông tin thu thập bao gồm: họ tên, email, số điện thoại, ngày sinh, giới tính, số CCCD/CMND (hoặc mã định danh khi đi tour) và lịch sử đơn hàng. Cụ thể, thông tin được sử dụng để:
- Hỗ trợ đặt chỗ, xác nhận đơn hàng và xử lý thanh toán trực tuyến qua ZaloPay hoặc tại quầy.
- Gửi mã OTP (6 chữ số, hiệu lực 2 phút) để xác thực tài khoản, khôi phục mật khẩu và gửi thông báo trạng thái đơn hàng.
- Cập nhật tiến độ hành trình tour theo thời gian thực và gửi thiệp/album kỷ niệm sau chuyến đi.
- Giải đáp thắc mắc, khiếu nại và tiếp nhận yêu cầu từ trang Liên hệ.
- Cải thiện chất lượng dịch vụ, giao diện website và trải nghiệm tìm kiếm tour.

## 2. Lưu trữ và bảo vệ dữ liệu cá nhân
- Mật khẩu người dùng được mã hóa một chiều trước khi lưu vào cơ sở dữ liệu MongoDB.
- Phiên đăng nhập được xác thực qua JWT (JSON Web Token); các khóa bí mật và thông tin kết nối hệ thống được quản lý tập trung qua biến môi trường (\`.env\`), không lưu cứng trong mã nguồn.
- Hình ảnh đại diện và ảnh kỷ niệm chuyến đi được lưu trữ an toàn thông qua dịch vụ đám mây Cloudinary.
- Chỉ quản trị viên và nhân viên được phân quyền hợp lệ mới có thể truy cập thông tin phục vụ việc điều hành tour và chăm sóc khách hàng.

## 3. Chia sẻ thông tin với bên thứ ba
TourGo cam kết không bán, cho thuê hoặc trao đổi thông tin cá nhân của Quý khách cho bất kỳ bên thứ ba nào vì mục đích thương mại. Thông tin chỉ được cung cấp trong phạm vi cần thiết cho:
- Đối tác lưu trú, vận chuyển và bảo hiểm du lịch để hoàn tất thủ tục chuyến đi.
- Cổng thanh toán trực tuyến (ZaloPay) để thực hiện giao dịch thanh toán hoặc hoàn tiền.
- Cơ quan nhà nước có thẩm quyền khi có yêu cầu hợp pháp theo quy định của pháp luật.

## 4. Thời gian lưu trữ thông tin
Dữ liệu cá nhân của Quý khách được lưu trữ trong suốt thời gian tài khoản còn hoạt động hoặc theo thời hạn cần thiết để thực hiện các nghĩa vụ pháp lý, giải quyết tranh chấp và tra cứu lịch sử giao dịch.

## 5. Quyền của khách hàng đối với dữ liệu cá nhân
- Quý khách có quyền xem, chỉnh sửa thông tin cá nhân và ảnh đại diện bất kỳ lúc nào tại trang Hồ sơ cá nhân.
- Quý khách có quyền quản lý danh sách tour yêu thích, theo dõi thông báo và lịch sử đơn hàng.
- Nếu cần hỗ trợ chỉnh sửa dữ liệu đặc biệt hoặc yêu cầu xóa thông tin tài khoản, Quý khách vui lòng gửi yêu cầu qua trang Liên hệ hoặc email hỗ trợ của TourGo.

## 6. Cập nhật chính sách bảo mật
Chính sách bảo mật có thể được cập nhật định kỳ để phù hợp với quy định pháp luật và nâng cấp hệ thống. Ngày cập nhật gần nhất luôn được hiển thị trên đầu trang để Quý khách tiện theo dõi.`,
  },
  'guide-booking': {
    title: 'Hướng dẫn đặt tour',
    subtitle: 'Quy trình 4 bước đặt tour nhanh chóng và dễ dàng trên TourGo.',
    content: `## Bước 1: Tìm kiếm & chọn tour
Truy cập mục **Tour trong nước** hoặc **Tour nước ngoài**, lọc theo điểm đến, ngày khởi hành và mức giá phù hợp để xem chi tiết lịch trình.

## Bước 2: Chọn ngày khởi hành & số lượng khách
Tại trang chi tiết tour, chọn đợt khởi hành còn chỗ (lưu ý hệ thống đóng nhận khách trong vòng **≤ 5 ngày** trước khởi hành), nhập số lượng người lớn/trẻ em/em bé và thêm vào giỏ hàng hoặc đặt ngay. Mỗi đơn đặt tour chỉ thanh toán duy nhất 1 tour.

## Bước 3: Nhập thông tin & áp mã ưu đãi
Kiểm tra lại thông tin người đặt, danh sách hành khách (họ tên, SĐT, giới tính, ngày sinh, số CCCD/CMND), ghi chú đặc biệt (nếu có) và nhập mã giảm giá tại trang thanh toán.

## Bước 4: Chọn mức thanh toán & theo dõi hành trình
Chọn **đặt cọc 30%** (áp dụng khi đặt trước ≥ 19 ngày, hạn đóng 70% còn lại là ngày D-16) hoặc **thanh toán 100%** (bắt buộc nếu đặt trước từ 6–18 ngày), thanh toán qua ZaloPay (QR động / Ví) hoặc tại quầy trong thời hạn giữ chỗ 30 phút. Sau khi xác nhận, bạn theo dõi trạng thái đơn và hành trình tour trong Hồ sơ cá nhân.`,
  },
  'guide-payment': {
    title: 'Hướng dẫn thanh toán',
    subtitle: 'Thông tin các phương thức và quy định thanh toán được hỗ trợ trên TourGo.',
    content: `## 1. Phương thức thanh toán hỗ trợ
- **Cổng thanh toán ZaloPay (Mã QR động / Ví ZaloPay):** Quét mã QR ZaloPay động trực tiếp trên website hoặc thanh toán qua ứng dụng ZaloPay. Đơn hàng được xác nhận tự động ngay sau khi giao dịch thành công.
- **Thanh toán tại quầy:** Thanh toán trực tiếp tại văn phòng công ty trước ngày khởi hành.

## 2. Các hình thức thanh toán (Cọc 30% / Phần còn lại / Toàn bộ 100%)
- **Đặt trước ≥ 19 ngày:** Được chọn **đặt cọc 30%** (thanh toán **70%** còn lại trước hoặc trong ngày D-16) hoặc **thanh toán toàn bộ 100%**.
- **Đặt trước 6 – 18 ngày:** Bắt buộc **thanh toán toàn bộ 100%**.
- **Lưu ý quá hạn thanh toán 70%:** Nếu đơn đã cọc 30% quá mốc D-16 và bị hủy quá hạn, hệ thống áp dụng biểu phí hủy chuẩn (từ **50%** tổng giá trị đơn khi còn ≤ 15 ngày trước khởi hành). Vì phí hủy cao hơn khoản cọc 30%, số tiền hoàn lại sẽ là **0 đ**.

## 3. Thời hạn giữ chỗ & mã QR
> Đơn chưa thanh toán được giữ chỗ tối đa **30 phút** kể từ lúc tạo đơn; mã QR ZaloPay có hiệu lực **15 phút**. Nếu quá hạn giữ chỗ mà chưa ghi nhận thanh toán thành công và không còn QR hiệu lực, hệ thống tự động hủy đơn và giải phóng chỗ giữ tạm cho khách khác.

## 4. Hóa đơn & chứng từ
Lịch sử giao dịch và chi tiết thanh toán được lưu đầy đủ trong mục \`Đơn hàng của tôi\` để bạn dễ dàng tra cứu.`,
  },
  'guide-refund': {
    title: 'Chính sách Hoàn / Hủy tour',
    subtitle: 'Quy định về hủy đơn, biểu phí hủy, hoàn tiền và hỗ trợ thay đổi lịch trình.',
    content: `## 1. Điều kiện & quy trình hủy tour
Bạn có thể gửi yêu cầu hủy tour trực tiếp tại mục \`Hồ sơ cá nhân > Đơn hàng của tôi\` trước ngày khởi hành. Yêu cầu hủy được xử lý theo **quy trình 2 bước** (nhân viên kiểm tra → quản trị viên phê duyệt), không hủy ngay lập tức tại thời điểm gửi.

## 2. Biểu phí hủy & thời hạn hoàn tiền
Phí hủy tính trên tổng giá trị đơn hàng tùy theo số ngày còn lại trước ngày khởi hành (\`tiền hoàn = max(0, đã thanh toán - phí hủy)\`):

| Số ngày còn lại trước khởi hành | Mức phí hủy |
| --- | --- |
| Trên 20 ngày (\`> 20 ngày\`) | **Phí 3%** |
| Từ 16 – 20 ngày | **Phí 25%** |
| Từ 11 – 15 ngày | **Phí 50%** |
| Từ 6 – 10 ngày | **Phí 75%** |
| Từ 5 ngày trở xuống (\`≤ 5 ngày\`) | **Phí 100% (không hoàn tiền)** |

Khoản tiền hoàn (nếu có) sẽ được xử lý về phương thức thanh toán ban đầu trong vòng **7 ngày** kể từ khi yêu cầu được phê duyệt.

> **Lưu ý với đơn đặt cọc 30% quá hạn thanh toán 70% (sau D-16):** Nếu đơn bị hủy quá hạn khi còn ≤ 15 ngày trước khởi hành, mức phí hủy áp dụng tối thiểu là **50% tổng giá trị đơn hàng** — cao hơn khoản cọc 30% đã đóng — nên số tiền hoàn lại sẽ là **0 đ**.

## 3. Trường hợp bất khả kháng
> Nếu chuyến đi bị ảnh hưởng bởi thời tiết xấu hoặc sự cố khách quan, TourGo sẽ phối hợp hỗ trợ dời lịch hoặc hoàn tiền **100%** theo chính sách bảo vệ khách hàng.`,
  },
};
