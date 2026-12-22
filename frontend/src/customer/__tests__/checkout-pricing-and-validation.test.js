/**
 * Frontend Vitest — Kiểm thử Validation Checkout, Định giá 3 độ tuổi & Cô lập Phiên (TC-03, TC-40.1 -> TC-40.4)
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  calculateAge,
  validateCustomerInfo,
  validateSinglePassenger,
  validateAllPassengers,
} from '../features/booking/components/checkoutValidation';
import {
  CUSTOMER_STORAGE_KEYS,
  setCustomerSession,
  getCustomerToken,
  getCustomerUser,
  clearCustomerSession,
} from '../shared/constants/storageKeys';
import {
  ADMIN_STORAGE_KEYS,
  setAdminSession,
  getAdminToken,
  getAdminUser,
  clearAdminSession,
} from '../../admin/shared/constants/storageKeys';

/** Tạo chuỗi ngày sinh YYYY-MM-DD có đúng `targetAge` tuổi tính tới hôm nay */
function dobForAge(targetAge) {
  const today = new Date();
  const year = today.getFullYear() - targetAge;
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(Math.min(today.getDate(), 28)).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

describe('TC-40.4: Checkout Validation (Customer Info & Passenger Age / Phone / CCCD Boundaries)', () => {
  it('validateCustomerInfo chặn tên chứa chữ số, SĐT sai đầu số/độ dài, email sai, ngày sinh tương lai & CCCD sai', () => {
    const futureYear = new Date().getFullYear() + 2;
    const bad = validateCustomerInfo({
      full_name: 'Nguyen Van 123',
      phone: '0212345678', // sai đầu số VN
      email: 'khong-hop-le',
      date_of_birth: `${futureYear}-01-01`,
      id_number: '1234567890', // 10 số (chỉ nhận 9 hoặc 12)
    });

    expect(bad.isValid).toBe(false);
    expect(bad.errors.full_name).toBeTruthy();
    expect(bad.errors.phone).toBeTruthy();
    expect(bad.errors.email).toBeTruthy();
    expect(bad.errors.date_of_birth).toBeTruthy();
    expect(bad.errors.id_number).toBeTruthy();
  });

  it('validateCustomerInfo chấp nhận dữ liệu hợp lệ (SĐT đầu 03/05/07/08/09, CCCD 9 hoặc 12 số)', () => {
    for (const phone of ['0312345678', '0512345678', '0712345678', '0812345678', '0912345678']) {
      const ok = validateCustomerInfo({
        full_name: 'Nguyễn Văn Hợp Lệ',
        phone,
        email: 'valid@tourgo.com',
        date_of_birth: '1995-05-15',
        id_number: '079095001234',
      });
      expect(ok.isValid).toBe(true);
    }
  });

  it('Kiểm tra chính xác biên tuổi Người lớn (>=12), Trẻ em (2-11) & Em bé (<2)', () => {
    const baseAdult = {
      passenger_type: 'ADULT',
      full_name: 'Hành khách Người Lớn',
      phone: '0912345678',
      gender: 'MALE',
      id_number: '079095000001',
    };

    // Người lớn: 11 tuổi (lỗi) vs 12 tuổi (đạt)
    const adult11 = validateSinglePassenger({ ...baseAdult, date_of_birth: dobForAge(11) }, [], 0);
    const adult12 = validateSinglePassenger({ ...baseAdult, date_of_birth: dobForAge(12) }, [], 0);
    expect(calculateAge(dobForAge(12))).toBe(12);
    expect(adult11.isValid).toBe(false);
    expect(adult11.errors.date_of_birth).toMatch(/12 tuổi/);
    expect(adult12.isValid).toBe(true);

    // Trẻ em: 1 tuổi & 12 tuổi (lỗi) vs 2 tuổi & 11 tuổi (đạt)
    const baseChild = {
      passenger_type: 'CHILD',
      full_name: 'Hành khách Trẻ Em',
      gender: 'FEMALE',
    };
    expect(validateSinglePassenger({ ...baseChild, date_of_birth: dobForAge(1) }, [], 0).isValid).toBe(false);
    expect(validateSinglePassenger({ ...baseChild, date_of_birth: dobForAge(12) }, [], 0).isValid).toBe(false);
    expect(validateSinglePassenger({ ...baseChild, date_of_birth: dobForAge(2) }, [], 0).isValid).toBe(true);
    expect(validateSinglePassenger({ ...baseChild, date_of_birth: dobForAge(11) }, [], 0).isValid).toBe(true);

    // Em bé: 2 tuổi (lỗi) vs 1 tuổi (đạt)
    const baseBaby = {
      passenger_type: 'BABY',
      full_name: 'Hành khách Em Bé',
      gender: 'MALE',
    };
    expect(validateSinglePassenger({ ...baseBaby, date_of_birth: dobForAge(2) }, [], 0).isValid).toBe(false);
    expect(validateSinglePassenger({ ...baseBaby, date_of_birth: dobForAge(1) }, [], 0).isValid).toBe(true);
  });

  it('Chặn Người lớn thiếu CCCD, CCCD sai độ dài (10 số) & trùng CCCD giữa 2 hành khách trong cùng đơn', () => {
    const missingId = validateSinglePassenger(
      {
        passenger_type: 'ADULT',
        full_name: 'Người lớn thiếu CCCD',
        phone: '0912345678',
        gender: 'MALE',
        date_of_birth: dobForAge(25),
        id_number: '',
      },
      [],
      0
    );
    expect(missingId.isValid).toBe(false);
    expect(missingId.errors.id_number).toBeTruthy();

    const wrongLenId = validateSinglePassenger(
      {
        passenger_type: 'ADULT',
        full_name: 'Người lớn sai CCCD',
        phone: '0912345678',
        gender: 'MALE',
        date_of_birth: dobForAge(25),
        id_number: '1234567890',
      },
      [],
      0
    );
    expect(wrongLenId.isValid).toBe(false);

    const paxList = [
      {
        passenger_type: 'ADULT',
        full_name: 'Khách Một',
        phone: '0912345671',
        gender: 'MALE',
        date_of_birth: dobForAge(28),
        id_number: '079098001122',
      },
      {
        passenger_type: 'ADULT',
        full_name: 'Khách Hai',
        phone: '0912345672',
        gender: 'FEMALE',
        date_of_birth: dobForAge(26),
        id_number: '079098001122', // Trùng với Khách Một
      },
    ];
    const allRes = validateAllPassengers(paxList);
    expect(allRes.isValid).toBe(false);
    expect(allRes.passengerErrors[0]?.id_number).toMatch(/trùng/);
    expect(allRes.passengerErrors[1]?.id_number).toMatch(/trùng/);
  });
});

describe('TC-40.1 -> TC-40.3: Đối chiếu công thức giá & đặt cọc 30% phía Client', () => {
  it('Tính khớp 2 Adult + 1 Child + 1 Baby, trần coupon 500k & cọc 30% Math.ceil', () => {
    const subtotal = 2 * 4500000 + 1 * 3000000 + 1 * 500000;
    const rawDiscount = Math.round((subtotal * 10) / 100);
    const discountAmount = Math.min(rawDiscount, 500000);
    const totalAmount = Math.max(0, subtotal - discountAmount);
    const depositAmount = Math.ceil(totalAmount * 0.3);
    const remainingAmount = totalAmount - depositAmount;

    expect(subtotal).toBe(12500000);
    expect(discountAmount).toBe(500000);
    expect(totalAmount).toBe(12000000);
    expect(depositAmount).toBe(3600000);
    expect(depositAmount + remainingAmount).toBe(totalAmount);
  });
});

describe('TC-03: Cô lập khóa lưu phiên Customer vs Admin trên cùng origin', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('Khóa lưu trữ Customer (tourgo_customer_*) và Admin (tourgo_admin_*) hoàn toàn tách biệt', () => {
    expect(CUSTOMER_STORAGE_KEYS.TOKEN).toBe('tourgo_customer_token');
    expect(ADMIN_STORAGE_KEYS.TOKEN).toBe('tourgo_admin_token');
    expect(CUSTOMER_STORAGE_KEYS.TOKEN).not.toBe(ADMIN_STORAGE_KEYS.TOKEN);
    expect(CUSTOMER_STORAGE_KEYS.USER).not.toBe(ADMIN_STORAGE_KEYS.USER);
  });

  it('Đăng nhập / đăng xuất Khách hàng không làm mất hoặc ghi đè phiên đăng nhập Admin và ngược lại', () => {
    setAdminSession('admin-jwt-token', { email: 'admin@tourgo.com', role: { code: 'admin' } });
    setCustomerSession('cust-jwt-token', { email: 'khachhang1@tourgo.com', role: { code: 'customer' } });

    expect(getAdminToken()).toBe('admin-jwt-token');
    expect(getCustomerToken()).toBe('cust-jwt-token');

    // Khách đăng xuất -> phiên Admin vẫn còn nguyên vẹn
    clearCustomerSession();
    expect(getCustomerToken()).toBeNull();
    expect(getCustomerUser()).toBeNull();
    expect(getAdminToken()).toBe('admin-jwt-token');
    expect(getAdminUser()?.email).toBe('admin@tourgo.com');

    // Đăng nhập lại Khách -> Admin đăng xuất -> phiên Khách vẫn còn nguyên vẹn
    setCustomerSession('cust-jwt-2', { email: 'khachhang2@tourgo.com' });
    clearAdminSession();
    expect(getAdminToken()).toBeNull();
    expect(getCustomerToken()).toBe('cust-jwt-2');
    expect(getCustomerUser()?.email).toBe('khachhang2@tourgo.com');
  });
});
