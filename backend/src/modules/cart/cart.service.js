const Cart = require('./cart.model');
const Tour = require('../tour/tour.model');
const TourDeparture = require('../departures/models/tourDeparture.model');
const { resolveTourPrices } = require('../tour/tour.pricing');

/**
 * Lấy hoặc tạo giỏ hàng ACTIVE cho user hiện tại
 * Nếu chưa có giỏ ACTIVE thì tạo mới
 */
const getOrCreateActiveCart = async (userId) => {
  let cart = await Cart.findOne({ user_id: userId, status: 'ACTIVE' });
  if (!cart) {
    cart = await Cart.create({ user_id: userId, status: 'ACTIVE', items: [] });
  }
  return cart;
};

/**
 * Lấy giỏ hàng kèm thông tin tour và tính tạm tính từ backend
 * Backend luôn tính giá dựa trên giá hiện tại của tour, không lưu giá trong cart
 */
const getCart = async (userId) => {
  const cart = await getOrCreateActiveCart(userId);

  // Populate thông tin tour và đợt khởi hành cho từng item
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
    const availableSlots = departure
      ? (departure.total_slots - (departure.booked_slots || 0) - (departure.reserved_slots || 0))
      : 99;

    // Kiểm tra tour đã qua ngày khởi hành chưa
    const isDeparturePassed = departureDate
      ? new Date(departureDate) < new Date()
      : false;

    // Kiểm tra tour còn hoạt động không
    const isAvailable = ['ACTIVE', 'PUBLISHED'].includes(tour.status)
      && (!departure || departure.status === 'OPEN')
      && availableSlots > 0;

    return {
      _id: item._id,
      tour_id: tour._id,
      departure_id: departure?._id || item.departure_id || null,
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
 * Thêm tour vào giỏ hàng
 * Nếu tour và cùng đợt khởi hành đã tồn tại trong giỏ thì gộp (tăng số lượng)
 */
const addItem = async (userId, tourId, passengerData = {}) => {
  // Kiểm tra tour tồn tại và còn hoạt động
  const tour = await Tour.findOne({
    _id: tourId,
    deleted_at: null,
    status: { $in: ['ACTIVE', 'PUBLISHED'] },
  });

  if (!tour) {
    throw { statusCode: 404, message: 'Tour không tồn tại hoặc không còn hoạt động.' };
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

  const requestedTotal = qtyAdult + qtyChild + qtyBaby;
  const cart = await getOrCreateActiveCart(userId);

  // Kiểm tra tour và cùng đợt khởi hành đã có trong giỏ chưa
  const existingItem = cart.items.find(
    (item) => item.tour_id.toString() === tourId.toString()
      && String(item.departure_id || '') === String(departureId || '')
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
 * Cập nhật số lượng của một item trong giỏ hàng
 * Kiểm tra item thuộc giỏ của user hiện tại (chống IDOR)
 */
const updateItem = async (userId, itemId, updateData) => {
  const cart = await getOrCreateActiveCart(userId);

  const item = cart.items.id(itemId);
  if (!item) {
    throw { statusCode: 404, message: 'Không tìm thấy item trong giỏ hàng.' };
  }

  const tour = await Tour.findById(item.tour_id);
  if (!tour) {
    throw { statusCode: 404, message: 'Tour không tồn tại.' };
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
    throw { statusCode: 400, message: 'Số lượng người lớn tối thiểu là 1.' };
  }
  if (qtyChild < 0 || qtyBaby < 0) {
    throw { statusCode: 400, message: 'Số lượng trẻ em và em bé không được âm.' };
  }

  const totalPassengers = qtyAdult + qtyChild + qtyBaby;
  const newDepartureId = typeof updateData === 'object' && updateData !== null
    ? updateData.departure_id
    : undefined;

  if (newDepartureId) {
    const newDeparture = await TourDeparture.findOne({
      _id: newDepartureId,
      product_id: item.tour_id,
      deleted_at: null,
    });

    if (!newDeparture) {
      throw { statusCode: 404, message: 'Đợt khởi hành không tồn tại.' };
    }
    if (newDeparture.status !== 'OPEN') {
      throw { statusCode: 400, message: 'Đợt khởi hành này hiện không còn mở đặt.' };
    }
    if (new Date(newDeparture.start_datetime) <= new Date()) {
      throw { statusCode: 400, message: 'Đợt khởi hành này đã qua ngày khởi hành.' };
    }

    const depAvailable = (newDeparture.total_slots || 0)
      - (newDeparture.booked_slots || 0)
      - (newDeparture.reserved_slots || 0);
    if (totalPassengers > depAvailable) {
      throw { statusCode: 400, message: `Số lượng hành khách vượt quá số chỗ còn lại (${depAvailable} chỗ).` };
    }

    // Nếu giỏ đã có item khác trùng tour và đợt khởi hành mới, gộp số lượng vào item đó
    const duplicateItem = cart.items.find(
      (other) => other._id.toString() !== item._id.toString()
        && other.tour_id.toString() === item.tour_id.toString()
        && String(other.departure_id || '') === String(newDepartureId)
    );

    if (duplicateItem) {
      const dupAdult = duplicateItem.quantity_adult ?? duplicateItem.quantity ?? 1;
      const dupChild = duplicateItem.quantity_child || 0;
      const dupBaby = duplicateItem.quantity_baby || 0;
      const mergedTotal = dupAdult + dupChild + dupBaby + totalPassengers;

      if (mergedTotal > depAvailable) {
        throw { statusCode: 400, message: `Tổng số hành khách sau khi gộp vượt quá số chỗ còn lại (${depAvailable} chỗ).` };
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
  } else if (tour.remaining_slots && totalPassengers > tour.remaining_slots) {
    throw { statusCode: 400, message: `Số lượng hành khách vượt quá số chỗ còn lại (${tour.remaining_slots} chỗ).` };
  }

  item.quantity_adult = qtyAdult;
  item.quantity_child = qtyChild;
  item.quantity_baby = qtyBaby;
  item.quantity = totalPassengers;

  await cart.save();
  return getCart(userId);
};

/**
 * Xóa một item khỏi giỏ hàng
 * Kiểm tra item thuộc giỏ của user hiện tại (chống IDOR)
 */
const removeItem = async (userId, itemId) => {
  const cart = await getOrCreateActiveCart(userId);

  const item = cart.items.id(itemId);
  if (!item) {
    throw { statusCode: 404, message: 'Không tìm thấy item trong giỏ hàng.' };
  }

  cart.items.pull(itemId);
  await cart.save();
  return getCart(userId);
};

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
};
