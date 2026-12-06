/**
 * Test script cho Module Departures (Lịch khởi hành — Phase 13)
 * Kiểm tra các yêu cầu nghiệp vụ:
 * 1. Chặn giảm total_slots < booked_slots + reserved_slots
 * 2. Đổi meeting_point_address bắt buộc phải có reason
 * 3. Ghi nhận DepartureChangeLog khi đổi meeting_point_address
 * 4. Truy vấn getChangeLogs trả về đầy đủ lịch sử
 * 5. Quản lý slot thống nhất (reserveSlots / confirmSlots / releaseSlots) & đồng bộ OPEN <-> FULL
 * 6. Tính cờ is_low_seat / remaining_slots và trả đợt FULL ở getPublicDepartures
 * 7. Tự động đóng đợt đã qua ngày qua hidePastDepartures()
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const { MONGO_URI } = require('../src/config/database.config');
const Tour = require('../src/modules/tours/models/tour.model');
const TourDeparture = require('../src/modules/departures/models/tourDeparture.model');
const DepartureChangeLog = require('../src/modules/departures/models/departureChangeLog.model');
const departureService = require('../src/modules/departures/services/departure.service');
const departureSlotService = require('../src/modules/departures/services/departure-slot.service');
const User = require('../src/modules/auth/models/user.model');

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ [PASS] ${message}`);
  } else {
    console.error(`  ❌ [FAIL] ${message}`);
  }
}

async function runTests() {
  console.log('====================================================');
  console.log('🚀 BẮT ĐẦU KIỂM THỬ MODULE DEPARTURES (PHASE 13)');
  console.log('====================================================\n');

  let adminUser = null;
  let mockTour = null;
  let departure = null;
  let pastDeparture = null;

  try {
    const dbUri = MONGO_URI || 'mongodb://127.0.0.1:27017/tour-booking';
    await mongoose.connect(dbUri);
    console.log('Connected to MongoDB.\n');

    // 1. Tạo mock admin user
    adminUser = await User.findOneAndUpdate(
      { email: 'departure_tester@tourbooking.com' },
      {
        full_name: 'Admin Tester',
        email: 'departure_tester@tourbooking.com',
        phone: '0909999888',
        password_hash: 'mockhash',
        roles: ['ADMIN'],
        status: 'ACTIVE',
      },
      { upsert: true, new: true }
    );

    // 2. Tạo mock tour
    mockTour = await Tour.create({
      code: `DEP-TEST-${Date.now()}`,
      title: 'Tour Kiểm Thử Lịch Khởi Hành',
      category: 'DOMESTIC',
      category_id: new mongoose.Types.ObjectId(),
      destination_location: 'Đà Lạt',
      duration: '3 Ngày 2 Đêm',
      original_price: 2500000,
      sale_price: 2500000,
      main_image: 'https://example.com/test.jpg',
      status: 'ACTIVE',
    });

    // 3. Tạo departure (sức chứa 10)
    departure = await departureService.createDeparture(mockTour._id, {
      departure_date: new Date(Date.now() + 86400000 * 5),
      total_slots: 10,
      meeting_point_address: 'Cột 12 Ga Quốc Nội Sân Bay Tân Sơn Nhất',
    });

    assert(departure && departure.total_slots === 10, 'Tạo đợt khởi hành thành công với 10 chỗ');
    assert(departure.available_slots === 10, 'Số chỗ còn lại ban đầu = 10');

    // 4. Giả lập đặt 7 chỗ bằng departureSlotService (còn 3 chỗ -> is_low_seat = true)
    await departureSlotService.reserveSlots(departure._id, 7);
    await departureSlotService.confirmSlots(departure._id, 7);

    const lowSeatList = await departureService.getPublicDepartures(mockTour._id);
    assert(lowSeatList.length === 1, 'getPublicDepartures trả về 1 đợt tương lai');
    assert(lowSeatList[0].remaining_slots === 3, 'remaining_slots tính đúng = 3');
    assert(lowSeatList[0].is_low_seat === true, 'is_low_seat = true khi còn <= 3/10 chỗ');

    // 5. TEST: Chặn giảm total_slots < booked_slots (7)
    let errorCaught = false;
    try {
      await departureService.updateDeparture(departure._id, { total_slots: 6 }, adminUser);
    } catch (err) {
      errorCaught = true;
      assert(
        err.message.includes('Tổng số chỗ không được nhỏ hơn'),
        `Chặn thành công giảm sức chứa dưới số khách đã đặt: "${err.message}"`
      );
    }
    assert(errorCaught, 'Throw lỗi khi giảm sức chứa dưới 7');

    // 6. TEST: Đặt thêm 3 chỗ cuối -> tự động chuyển FULL và vẫn xuất hiện trên getPublicDepartures
    await departureSlotService.reserveSlots(departure._id, 3);
    const fullList = await departureService.getPublicDepartures(mockTour._id);
    assert(fullList.length === 1 && fullList[0].status === 'FULL', 'Đợt FULL vẫn trả về ở getPublicDepartures để UI báo chọn ngày khác');
    assert(fullList[0].remaining_slots === 0 && fullList[0].is_full === true, 'Đợt FULL có remaining_slots = 0 và is_full = true');

    // Giải phóng 2 chỗ giữ tạm -> tự động mở lại OPEN
    await departureSlotService.releaseReservedSlots(departure._id, 2);
    const reopenedDep = await departureService.getDepartureById(departure._id);
    assert(reopenedDep.status === 'OPEN' && reopenedDep.remaining_slots === 2, 'Giải phóng chỗ tự động mở lại trạng thái OPEN');

    // 7. TEST: Đổi địa điểm tập trung nhưng KHÔNG có lý do
    let reasonErrorCaught = false;
    try {
      await departureService.updateDeparture(
        departure._id,
        {
          meeting_point_address: 'Cổng D2 Sân Bay Tân Sơn Nhất',
          meeting_point_change_reason: '',
        },
        adminUser
      );
    } catch (err) {
      reasonErrorCaught = true;
      assert(
        err.message.includes('Bắt buộc phải nhập lý do khi thay đổi địa điểm tập trung'),
        `Bắt lỗi thành công khi thiếu lý do: "${err.message}"`
      );
    }
    assert(reasonErrorCaught, 'Throw lỗi khi thiếu lý do thay đổi địa điểm');

    // 8. TEST: Đổi địa điểm tập trung CÓ lý do hợp lệ
    const updatedDep = await departureService.updateDeparture(
      departure._id,
      {
        meeting_point_address: 'Cổng D2 Sân Bay Tân Sơn Nhất',
        meeting_point_change_reason: 'Cột 12 đang thi công sửa chữa mặt bằng sảnh đón',
      },
      adminUser
    );

    assert(
      updatedDep.meeting_point_address === 'Cổng D2 Sân Bay Tân Sơn Nhất',
      'Cập nhật địa điểm mới thành công'
    );

    // 9. TEST: Kiểm tra DepartureChangeLog đã được ghi
    const logs = await departureService.getChangeLogs(departure._id);
    assert(logs.length === 1, 'Tìm thấy 1 bản ghi DepartureChangeLog');
    if (logs.length > 0) {
      assert(
        logs[0].old_value === 'Cột 12 Ga Quốc Nội Sân Bay Tân Sơn Nhất',
        `old_value lưu chính xác: "${logs[0].old_value}"`
      );
      assert(
        logs[0].new_value === 'Cổng D2 Sân Bay Tân Sơn Nhất',
        `new_value lưu chính xác: "${logs[0].new_value}"`
      );
      assert(
        logs[0].reason === 'Cột 12 đang thi công sửa chữa mặt bằng sảnh đón',
        `reason lưu chính xác: "${logs[0].reason}"`
      );
      assert(
        String(logs[0].changed_by?._id || logs[0].changed_by) === String(adminUser._id),
        'Người thực hiện được ghi nhận chính xác'
      );
    }

    // 10. TEST: Cron hidePastDepartures tự động đóng đợt đã qua ngày
    pastDeparture = await TourDeparture.create({
      product_id: mockTour._id,
      start_datetime: new Date(Date.now() - 3600 * 1000),
      meeting_point: 'Điểm tập trung quá hạn',
      total_slots: 10,
      booked_slots: 0,
      reserved_slots: 0,
      status: 'OPEN',
    });

    await departureService.hidePastDepartures();
    const pastAfterCron = await TourDeparture.findById(pastDeparture._id).lean();
    assert(pastAfterCron.status === 'CLOSED', 'hidePastDepartures tự động đóng đợt đã qua ngày sang CLOSED');

    console.log('\n====================================================');
    console.log(`🏁 KẾT QUẢ KIỂM THỬ: ${passedTests}/${totalTests} TESTS PASSED`);
    console.log('====================================================\n');

    if (passedTests !== totalTests) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error('Lỗi khi chạy test:', error);
    process.exitCode = 1;
  } finally {
    if (departure) {
      await DepartureChangeLog.deleteMany({ departure_id: departure._id });
      await TourDeparture.deleteOne({ _id: departure._id });
    }
    if (pastDeparture) {
      await TourDeparture.deleteOne({ _id: pastDeparture._id });
    }
    if (mockTour) await Tour.deleteOne({ _id: mockTour._id });
    if (adminUser) await User.deleteOne({ _id: adminUser._id });
    await mongoose.disconnect();
  }
}

runTests();
