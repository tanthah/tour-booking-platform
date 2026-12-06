/**
 * Script tạo dữ liệu đánh giá (Review) mẫu cho các tour từ seedTour.js
 *
 * Chạy bằng lệnh (tại thư mục backend):
 *   node database_example/seedTourReview.js
 */

const mongoose = require('mongoose');
const { MONGO_URI } = require('../../../config/database.config');
const User = require('../../../modules/auth/models/user.model');
const Role = require('../../../modules/rbac/models/role.model');
const Tour = require('../../../modules/tours/models/tour.model');
const Review = require('../../../modules/reviews/models/review.model');

const SAMPLE_REVIEWERS = [
  {
    email: 'minh.nguyen.review@tourbooking.com',
    full_name: 'Nguyễn Hoàng Minh',
    phone: '0901112201',
  },
  {
    email: 'thao.tran.review@tourbooking.com',
    full_name: 'Trần Thu Thảo',
    phone: '0901112202',
  },
  {
    email: 'anh.le.review@tourbooking.com',
    full_name: 'Lê Tuấn Anh',
    phone: '0901112203',
  },
  {
    email: 'huong.pham.review@tourbooking.com',
    full_name: 'Phạm Lan Hương',
    phone: '0901112204',
  },
  {
    email: 'khang.vo.review@tourbooking.com',
    full_name: 'Võ Duy Khang',
    phone: '0901112205',
  },
];

const SAMPLE_REVIEWS = [
  // VN-MB-001: Tràng An – Tam Cốc – Hang Múa – Bái Đính
  {
    tourCode: 'VN-MB-001',
    reviewerIndex: 0,
    rating: 5,
    status: 'approved',
    comment:
      'Lịch trình sắp xếp rất hợp lý, không bị chạy show. Ngồi thuyền nan ở Tràng An cảnh siêu đẹp, hướng dẫn viên nhiệt tình hỗ trợ cả đoàn chụp ảnh ở Hang Múa.',
    replyContent: 'Cảm ơn anh Minh đã tin tưởng lựa chọn dịch vụ. Hẹn gặp lại anh trong các hành trình tiếp theo!',
  },
  {
    tourCode: 'VN-MB-001',
    reviewerIndex: 1,
    rating: 5,
    status: 'approved',
    comment:
      'Khách sạn 4 sao sạch sẽ ngay trung tâm, bữa ăn dê núi cơm cháy rất ngon. Gia đình mình có người lớn tuổi nhưng đi rất thoải mái.',
  },
  {
    tourCode: 'VN-MB-001',
    reviewerIndex: 2,
    rating: 4,
    status: 'approved',
    comment:
      'Chùa Bái Đính rộng và trang nghiêm, xe điện đưa đón tiện lợi. Cuối tuần hơi đông khách một chút nhưng trải nghiệm chung rất hài lòng.',
  },

  // VN-MB-002: Du Thuyền Vịnh Hạ Long 5 Sao
  {
    tourCode: 'VN-MB-002',
    reviewerIndex: 3,
    rating: 5,
    status: 'approved',
    comment:
      'Du thuyền 5 sao đúng chuẩn, phòng có ban công nhìn thẳng ra vịnh cực kỳ thư giãn. Trải nghiệm chèo kayak Hang Luồn và câu mực đêm rất đáng nhớ.',
    replyContent: 'Cảm ơn chị Hương đã dành lời khen cho đội ngũ du thuyền. Rất mong được phục vụ chị lần tới!',
  },
  {
    tourCode: 'VN-MB-002',
    reviewerIndex: 4,
    rating: 4,
    status: 'approved',
    comment:
      'Đồ ăn hải sản tươi, nhân viên trên tàu phục vụ chuyên nghiệp. Sẽ quay lại cùng nhóm bạn vào mùa thu.',
  },

  // VN-MB-003: Săn Mây Sa Pa – Fansipan
  {
    tourCode: 'VN-MB-003',
    reviewerIndex: 1,
    rating: 5,
    status: 'approved',
    comment:
      'May mắn đi đúng hôm trời quang nên săn được biển mây trên đỉnh Fansipan đẹp xuất sắc. Bản Cát Cát rất thơ mộng, đồ nướng buổi tối ngon.',
  },
  {
    tourCode: 'VN-MB-003',
    reviewerIndex: 0,
    rating: 4,
    status: 'approved',
    comment:
      'Xe giường nằm êm, lịch trình 3 ngày 2 đêm vừa đủ khám phá các điểm chính ở Sa Pa. Hướng dẫn viên am hiểu văn hóa bản địa.',
  },

  // VN-MT-001: Đà Nẵng – Bà Nà Hills – Hội An
  {
    tourCode: 'VN-MT-001',
    reviewerIndex: 2,
    rating: 5,
    status: 'approved',
    comment:
      'Cầu Vàng Bà Nà Hills buổi sáng ít sương chụp ảnh rất đẹp. Tối dạo phố cổ Hội An thả đèn hoa đăng cực kỳ lãng mạn.',
  },
  {
    tourCode: 'VN-MT-001',
    reviewerIndex: 3,
    rating: 5,
    status: 'approved',
    comment:
      'Trải nghiệm thuyền thúng Rừng Dừa Bảy Mẫu rất vui, cả nhà mình ai cũng thích. Giá tour hợp lý so với chất lượng dịch vụ.',
  },

  // VN-MT-005: Đà Lạt Ngàn Hoa
  {
    tourCode: 'VN-MT-005',
    reviewerIndex: 4,
    rating: 5,
    status: 'approved',
    comment:
      'Đà Lạt mát mẻ, đồi chè Cầu Đất sáng sớm không khí trong lành. Máng trượt thác Datanla rất thú vị.',
  },
  {
    tourCode: 'VN-MT-005',
    reviewerIndex: 1,
    rating: 4,
    status: 'approved',
    comment:
      'Khách sạn gần chợ đêm tiện đi dạo. Nếu có thêm thời gian tự do ở vườn hoa nữa thì tuyệt vời.',
  },

  // VN-MN-001: Đảo Ngọc Phú Quốc
  {
    tourCode: 'VN-MN-001',
    reviewerIndex: 0,
    rating: 5,
    status: 'approved',
    comment:
      'Cáp treo Hòn Thơm ngắm biển từ trên cao quá ấn tượng, nước biển trong xanh. Grand World buổi tối có show diễn rất hoành tráng.',
  },
  {
    tourCode: 'VN-MN-001',
    reviewerIndex: 4,
    rating: 3,
    status: 'approved',
    comment:
      'Cảnh biển đẹp và resort tốt, tuy nhiên hôm mình đi trời hơi có gió nên thời gian vui chơi ngoài đảo bị rút ngắn nhẹ.',
  },

  // INT-AS-001: Nhật Bản Cung Đường Vàng
  {
    tourCode: 'INT-AS-001',
    reviewerIndex: 3,
    rating: 5,
    status: 'approved',
    comment:
      'Dịch vụ từ khâu làm visa đến lúc bay đều rất chu đáo. Được ngắm núi Phú Sĩ rõ nét và tắm Onsen truyền thống Nhật Bản là trải nghiệm khó quên.',
    replyContent: 'Cảm ơn chị Hương! Rất vui vì chuyến đi Nhật Bản đã mang lại nhiều kỷ niệm đẹp cho chị.',
  },
  {
    tourCode: 'INT-AS-001',
    reviewerIndex: 2,
    rating: 5,
    status: 'approved',
    comment:
      'Hướng dẫn viên tiếng Việt sống lâu năm tại Nhật nên chia sẻ nhiều kiến thức hay. Đồ ăn Nhật phong phú, sạch sẽ.',
  },

  // INT-AS-003: Hàn Quốc Seoul – Everland – Nami
  {
    tourCode: 'INT-AS-003',
    reviewerIndex: 1,
    rating: 5,
    status: 'approved',
    comment:
      'Đảo Nami lên hình góc nào cũng đẹp như phim. Mặc Hanbok tham quan cung điện Gyeongbokgung rất thích.',
  },
  {
    tourCode: 'INT-AS-003',
    reviewerIndex: 0,
    rating: 4,
    status: 'pending',
    comment:
      'Công viên Everland nhiều trò chơi hấp dẫn, lịch trình mua sắm ở Myeongdong hợp lý, không bị ép mua.',
  },

  // INT-AS-004: Thái Lan Bangkok – Pattaya
  {
    tourCode: 'INT-AS-004',
    reviewerIndex: 4,
    rating: 5,
    status: 'approved',
    comment:
      'Tour Thái Lan giá rất tốt, ăn buffet trên du thuyền sông Chao Phraya buổi tối cực kỳ chill. Show diễn ở Pattaya đặc sắc.',
  },
  {
    tourCode: 'INT-AS-004',
    reviewerIndex: 2,
    rating: 4,
    status: 'approved',
    comment:
      'Chùa Vàng, Chùa Thuyền trang nghiêm, đồ ăn Thái chuẩn vị. Hướng dẫn viên vui tính, chăm lo đoàn chu đáo.',
  },

  // INT-EU-001: Nước Pháp Paris – Eiffel – Versailles
  {
    tourCode: 'INT-EU-001',
    reviewerIndex: 3,
    rating: 5,
    status: 'approved',
    comment:
      'Chuyến đi châu Âu đầu tiên vượt ngoài mong đợi. Du thuyền sông Seine ngắm tháp Eiffel lên đèn buổi tối thật sự choáng ngợp.',
  },
  {
    tourCode: 'INT-EU-001',
    reviewerIndex: 1,
    rating: 4,
    status: 'approved',
    comment:
      'Cung điện Versailles lộng lẫy, khách sạn tại Paris thuận tiện đi lại. Mọi thủ tục đoàn đều được chuẩn bị kỹ càng.',
  },
];

async function seedTourReviews() {
  try {
    if (!MONGO_URI) {
      throw new Error('MONGO_URI chưa được cấu hình trong file backend/.env');
    }

    await mongoose.connect(MONGO_URI);
    console.log('✅ Đã kết nối MongoDB thành công!');

    // 1. Đảm bảo Role customer tồn tại
    let customerRole = await Role.findOne({ code: 'customer' });
    if (!customerRole) {
      customerRole = await Role.create({
        code: 'customer',
        name: 'Khách hàng',
        description: 'Người dùng mua tour và dịch vụ',
        is_system: true,
        is_active: true,
        permissions: [],
      });
    }

    // 2. Tạo hoặc lấy các tài khoản khách hàng mẫu
    const reviewers = [];
    for (const info of SAMPLE_REVIEWERS) {
      let user = await User.findOne({ email: info.email });
      if (!user) {
        user = await User.create({
          email: info.email,
          password_hash: 'Customer@123',
          full_name: info.full_name,
          phone: info.phone,
          roles: ['CUSTOMER'],
          role_id: customerRole._id,
          status: 'ACTIVE',
        });
      }
      reviewers.push(user);
    }

    // Lấy tài khoản Admin (nếu có) để gắn cho phản hồi mẫu
    const adminUser = await User.findOne({ roles: 'ADMIN', deleted_at: null }).select('_id');

    // 3. Lấy danh sách Tour theo mã code
    const tourCodes = [...new Set(SAMPLE_REVIEWS.map((r) => r.tourCode))];
    const tours = await Tour.find({ code: { $in: tourCodes }, deleted_at: null }).select('_id code title');
    const tourMap = new Map(tours.map((t) => [t.code, t]));

    if (tourMap.size === 0) {
      console.log('⚠️ Không tìm thấy tour mẫu nào trong DB. Hãy chạy `node database_example/seedTour.js` trước.');
      return;
    }

    // 4. Tạo Review mẫu (bỏ qua nếu cặp tour + user đã tồn tại)
    let createdCount = 0;
    let skippedCount = 0;

    for (const item of SAMPLE_REVIEWS) {
      const tour = tourMap.get(item.tourCode);
      const reviewer = reviewers[item.reviewerIndex];

      if (!tour) {
        console.log(`⚠️ Bỏ qua ${item.tourCode}: chưa có tour này trong database.`);
        skippedCount++;
        continue;
      }

      const existing = await Review.findOne({
        tour_id: tour._id,
        user_id: reviewer._id,
        deleted_at: null,
      });

      if (existing) {
        skippedCount++;
        continue;
      }

      const reviewData = {
        tour_id: tour._id,
        user_id: reviewer._id,
        order_id: null,
        rating: item.rating,
        comment: item.comment,
        images: [],
        status: item.status || 'approved',
      };

      if (item.replyContent && adminUser) {
        reviewData.reply = {
          content: item.replyContent,
          replied_by: adminUser._id,
          replied_at: new Date(),
        };
      }

      await Review.create(reviewData);
      createdCount++;
    }

    console.log(
      `🎉 Hoàn tất seed đánh giá: đã tạo ${createdCount} review mới (bỏ qua ${skippedCount} mục đã tồn tại hoặc thiếu tour).`
    );
  } catch (error) {
    console.error('❌ Lỗi khi chạy seedTourReview.js:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Đã ngắt kết nối MongoDB.');
  }
}

seedTourReviews();
