const Cart = require('../models/cart.model');
const tourQueryService = require('../../tours/services/tour-query.service');
const { resolveTourPrices } = require('../../tours/services/tour.pricing');
const departureService = require('../../departures/services/departure.service');
const { DEPARTURE } = require('../../../config/business.config');

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

/**
 * Lấy hoặc tạo giỏ hàng ACTIVE cho user hiện tại
 */
const getOrCreateActiveCart = async (userId) => {
  let cart = await Cart.findOne({ user_id: userId, status: 'ACTIVE' });
  if (!cart) {
    cart = await Cart.create({ user_id: userId, status: 'ACTIVE', items: [] });
  }
  return cart;
};

/**
 * Lấy giỏ hàng kèm thông tin tour, đợt khởi hành và tính tạm tính từ backend
 * Backend luôn tính giá dựa trên giá hiện tại của tour, không tin cậy giá từ client
 */
const getCart = async (userId) => {
  const cart = await getOrCreateActiveCart(userId);

  await cart.populate([
    {
      path: 'items.tour_id',
      select: 'title code original_price sale_price price_child price_baby main_image destination_location duration status',
    },
    {
      path: 'items.departure_id',
      select: 'start_datetime meeting_point total_slots booked_slots reserved_slots status',
    },
  ]);

  let subtotal = 0;
  const now = new Date();

  const itemsWithPrice = cart.items.map((item) => {
    const tour = item.tour_id;
    if (!tour) return null;

    const {
      priceAdult: adultPrice,
      priceChild: childPrice,
      priceBaby: babyPrice,
    } = resolveTourPrices(tour);

    const qtyAdult = item.quantity_adult !== undefined && item.quantity_adult !== null
      ? item.quantity_adult
      : (item.quantity || 1);
    const qtyChild = item.quantity_child || 0;
    const qtyBaby = item.quantity_baby || 0;

    const itemTotal = (qtyAdult * adultPrice) + (qtyChild * childPrice) + (qtyBaby * babyPrice);
    subtotal += itemTotal;

    const departure = item.departure_id;
    const departureDate = departure?.start_datetime || departure?.departure_date || null;
    const meetingPoint = departure?.meeting_point || departure?.departure_location || '';
    const vehicle = departure?.vehicle || '';
    const totalSlots = departure ? Number(departure.total_slots || 0) : 0;
    const availableSlots = departure
      ? Math.max(0, totalSlots - Number(departure.booked_slots || 0) - Number(departure.reserved_slots || 0))
      : 99;

    const isDeparturePassed = departureDate ? new Date(departureDate) < now : false;
    const isDepartureOpen = !departure || departure.status === 'OPEN';
    const isAvailable =
      ['ACTIVE', 'PUBLISHED'].includes(tour.status) &&
      isDepartureOpen &&
      availableSlots > 0 &&
      !isDeparturePassed;
    const isLowSeat = Boolean(
      departure &&
      departure.status === 'OPEN' &&
      !isDeparturePassed &&
      availableSlots > 0 &&
      (availableSlots <= DEPARTURE.LOW_SEAT_THRESHOLD_SLOTS ||
        (totalSlots > 0 && availableSlots / totalSlots <= DEPARTURE.LOW_SEAT_THRESHOLD_RATIO))
    );

    return {
      _id: item._id,
      tour_id: tour._id,
      departure_id: departure?._id || item.departure_id || null,
      departure_status: departure?.status || null,
      title: tour.title,
      code: tour.code,
      price: adultPrice,
      price_adult: adultPrice,
      price_child: childPrice,
      price_baby: babyPrice,
      main_image: tour.main_image,
      departure_date: departureDate,
      departure_location: meetingPoint,
      meeting_point: meetingPoint,
      destination_location: tour.destination_location || '',
      vehicle,
      remaining_slots: availableSlots,
      is_low_seat: isLowSeat,
      duration: tour.duration,
      status: tour.status,
      quantity: qtyAdult + qtyChild + qtyBaby,
      quantity_adult: qtyAdult,
      quantity_child: qtyChild,
      quantity_baby: qtyBaby,
      item_total: itemTotal,
      is_departure_passed: isDeparturePassed,
      is_available: isAvailable,
    };
  }).filter(Boolean);

  return {
    _id: cart._id,
    status: cart.status,
    items: itemsWithPrice,
    item_count: itemsWithPrice.length,
    subtotal,
    discount: 0,
    total: subtotal,
  };
};

/**
 * Thêm tour vào giỏ hàng (cho phép thêm khi chưa chọn ngày khởi hành).
 * Nếu tour và cùng đợt khởi hành đã tồn tại trong giỏ thì gộp số lượng.
 */
const addItem = async (userId, tourId, passengerData = {}) => {
  // Kiểm tra tour tồn tại và đang ACTIVE qua tầng service của module tours (MED-01)
  const tour = await tourQueryService.findActiveTourById(tourId);
  if (!tour) {
    throw createHttpError(404, 'Tour không tồn tại hoặc không còn hoạt động.');
  }

  let qtyAdult = 1;
  let qtyChild = 0;
  let qtyBaby = 0;
  let departureId = null;

  if (typeof passengerData === 'number') {
    qtyAdult = passengerData;
  } else if (typeof passengerData === 'object' && passengerData !== null) {
    qtyAdult = Number(passengerData.quantity_adult ?? passengerData.quantity ?? 1);
    qtyChild = Number(passengerData.quantity_child ?? 0);
    qtyBaby = Number(passengerData.quantity_baby ?? 0);
    departureId = passengerData.departure_id || null;
  }

  if (departureId) {
    let dep;
    try {
      dep = await departureService.getDepartureById(departureId);
    } catch {
      throw createHttpError(404, 'Đợt khởi hành không tồn tại.');
    }
    if (String(dep.product_id) !== String(tourId)) {
      throw createHttpError(404, 'Đợt khởi hành không thuộc tour này.');
    }
    if (dep.status !== 'OPEN') {
      throw createHttpError(400, 'Đợt khởi hành này hiện không còn mở đặt.');
    }
    if (new Date(dep.start_datetime) <= new Date()) {
      throw createHttpError(400, 'Đợt khởi hành này đã qua ngày khởi hành.');
    }
  }

  const requestedTotal = qtyAdult + qtyChild + qtyBaby;
  const cart = await getOrCreateActiveCart(userId);

  const existingItem = cart.items.find(
    (item) =>
      item.tour_id.toString() === tourId.toString() &&
      String(item.departure_id || '') === String(departureId || '')
  );

  if (existingItem) {
    const currentAdult = existingItem.quantity_adult !== undefined && existingItem.quantity_adult !== null
      ? existingItem.quantity_adult
      : (existingItem.quantity || 1);
    const currentChild = existingItem.quantity_child || 0;
    const currentBaby = existingItem.quantity_baby || 0;

    existingItem.quantity_adult = currentAdult + qtyAdult;
    existingItem.quantity_child = currentChild + qtyChild;
    existingItem.quantity_baby = currentBaby + qtyBaby;
    existingItem.quantity = existingItem.quantity_adult + existingItem.quantity_child + existingItem.quantity_baby;
  } else {
    cart.items.push({
      tour_id: tourId,
      departure_id: departureId,
      quantity: requestedTotal,
      quantity_adult: qtyAdult,
      quantity_child: qtyChild,
      quantity_baby: qtyBaby,
    });
  }

  await cart.save();
  return getCart(userId);
};

/**
 * Cập nhật số lượng hoặc đợt khởi hành của một item trong giỏ hàng.
 * Chỉ thao tác trên giỏ thuộc userId từ JWT (chống IDOR).
 */
const updateItem = async (userId, itemId, updateData) => {
  const cart = await getOrCreateActiveCart(userId);

  const item = cart.items.id(itemId);
  if (!item) {
    throw createHttpError(404, 'Không tìm thấy item trong giỏ hàng.');
  }

  // Kiểm tra tour tồn tại qua tầng service của module tours (MED-01)
  try {
    await tourQueryService.getTourById(item.tour_id);
  } catch {
    throw createHttpError(404, 'Tour không tồn tại.');
  }

  let qtyAdult = item.quantity_adult !== undefined && item.quantity_adult !== null
    ? item.quantity_adult
    : (item.quantity || 1);
  let qtyChild = item.quantity_child || 0;
  let qtyBaby = item.quantity_baby || 0;

  if (typeof updateData === 'number') {
    qtyAdult = updateData;
  } else if (typeof updateData === 'object' && updateData !== null) {
    if (updateData.quantity_adult !== undefined) qtyAdult = Number(updateData.quantity_adult);
    if (updateData.quantity_child !== undefined) qtyChild = Number(updateData.quantity_child);
    if (updateData.quantity_baby !== undefined) qtyBaby = Number(updateData.quantity_baby);
    if (updateData.quantity !== undefined && updateData.quantity_adult === undefined) {
      qtyAdult = Number(updateData.quantity);
    }
  }

  if (qtyAdult < 1) {
    throw createHttpError(400, 'Số lượng người lớn tối thiểu là 1.');
  }
  if (qtyChild < 0 || qtyBaby < 0) {
    throw createHttpError(400, 'Số lượng trẻ em và em bé không được âm.');
  }

  const totalPassengers = qtyAdult + qtyChild + qtyBaby;
  const newDepartureId = typeof updateData === 'object' && updateData !== null
    ? updateData.departure_id
    : undefined;

  if (newDepartureId) {
    // Kiểm tra đợt khởi hành qua tầng service của module departures (MED-01)
    let newDeparture;
    try {
      newDeparture = await departureService.getDepartureById(newDepartureId);
    } catch {
      throw createHttpError(404, 'Đợt khởi hành không tồn tại.');
    }

    if (String(newDeparture.product_id) !== String(item.tour_id)) {
      throw createHttpError(404, 'Đợt khởi hành không tồn tại.');
    }
    if (newDeparture.status !== 'OPEN') {
      throw createHttpError(400, 'Đợt khởi hành này hiện không còn mở đặt.');
    }
    if (new Date(newDeparture.start_datetime) <= new Date()) {
      throw createHttpError(400, 'Đợt khởi hành này đã qua ngày khởi hành.');
    }

    const depAvailable = newDeparture.remaining_slots ?? newDeparture.available_slots ?? 0;
    if (totalPassengers > depAvailable) {
      throw createHttpError(400, `Số lượng hành khách vượt quá số chỗ còn lại (${depAvailable} chỗ).`);
    }

    // Nếu giỏ đã có item khác trùng tour và đợt khởi hành mới, gộp số lượng vào item đó
    const duplicateItem = cart.items.find(
      (other) =>
        other._id.toString() !== item._id.toString() &&
        other.tour_id.toString() === item.tour_id.toString() &&
        String(other.departure_id || '') === String(newDepartureId)
    );

    if (duplicateItem) {
      const dupAdult = duplicateItem.quantity_adult ?? duplicateItem.quantity ?? 1;
      const dupChild = duplicateItem.quantity_child || 0;
      const dupBaby = duplicateItem.quantity_baby || 0;
      const mergedTotal = dupAdult + dupChild + dupBaby + totalPassengers;

      if (mergedTotal > depAvailable) {
        throw createHttpError(400, `Tổng số hành khách sau khi gộp vượt quá số chỗ còn lại (${depAvailable} chỗ).`);
      }

      duplicateItem.quantity_adult = dupAdult + qtyAdult;
      duplicateItem.quantity_child = dupChild + qtyChild;
      duplicateItem.quantity_baby = dupBaby + qtyBaby;
      duplicateItem.quantity = mergedTotal;
      cart.items.pull(item._id);

      await cart.save();
      return getCart(userId);
    }

    item.departure_id = newDepartureId;
  } else if (item.departure_id) {
    // Nếu item đã gắn đợt khởi hành thì kiểm tra không vượt quá số chỗ trống của đợt đó
    try {
      const currentDeparture = await departureService.getDepartureById(item.departure_id);
      const depAvailable = currentDeparture.remaining_slots ?? currentDeparture.available_slots ?? 0;
      if (currentDeparture.status === 'OPEN' && new Date(currentDeparture.start_datetime) > new Date() && totalPassengers > depAvailable) {
        throw createHttpError(400, `Số lượng hành khách vượt quá số chỗ còn lại (${depAvailable} chỗ).`);
      }
    } catch (err) {
      if (err.statusCode === 400) throw err;
    }
  }

  item.quantity_adult = qtyAdult;
  item.quantity_child = qtyChild;
  item.quantity_baby = qtyBaby;
  item.quantity = totalPassengers;

  await cart.save();
  return getCart(userId);
};

/**
 * Xóa một item khỏi giỏ hàng (chống IDOR: luôn lọc theo userId từ JWT)
 */
const removeItem = async (userId, itemId) => {
  const cart = await getOrCreateActiveCart(userId);

  const item = cart.items.id(itemId);
  if (!item) {
    throw createHttpError(404, 'Không tìm thấy item trong giỏ hàng.');
  }

  cart.items.pull(itemId);
  await cart.save();
  return getCart(userId);
};

// ============ CROSS-MODULE SERVICE HELPERS CHO BOOKINGS / ORDERS (MED-01) ============

/**
 * Lấy các cart item đã chọn từ giỏ ACTIVE của khách hàng (dùng cho order.service.js)
 */
const getSelectedCartItems = async (userId, selectedItemIds = []) => {
  const cart = await Cart.findOne({ user_id: userId, status: 'ACTIVE' });
  if (!cart || !cart.items || cart.items.length === 0) {
    throw createHttpError(400, 'Giỏ hàng trống hoặc không tồn tại.');
  }

  const normalizedIds = (selectedItemIds || []).map((id) => String(id));
  const cartItems = cart.items.filter((item) => normalizedIds.includes(item._id.toString()));
  if (cartItems.length === 0) {
    throw createHttpError(400, 'Không tìm thấy tour hợp lệ được chọn trong giỏ hàng.');
  }

  return cartItems;
};

/**
 * Xóa danh sách item đã đặt khỏi giỏ ACTIVE của khách hàng (hỗ trợ MongoDB session transaction)
 */
const clearCartItemsByIds = async (userId, itemIds = [], session = null) => {
  const normalizedIds = (itemIds || []).map((id) => String(id));
  if (normalizedIds.length === 0) return null;

  const query = Cart.findOne({ user_id: userId, status: 'ACTIVE' });
  const cart = session ? await query.session(session) : await query;
  if (!cart) return null;

  cart.items = cart.items.filter((item) => !normalizedIds.includes(item._id.toString()));
  await cart.save(session ? { session } : {});
  return cart;
};

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  getSelectedCartItems,
  clearCartItemsByIds,
};
