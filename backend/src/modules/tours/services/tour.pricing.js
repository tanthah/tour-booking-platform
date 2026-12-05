/**
 * Helper tính giá bán theo loại hành khách (Người lớn / Trẻ em / Em bé).
 */
const DEFAULT_CHILD_PRICE_RATIO = 0.6;
const DEFAULT_BABY_PRICE_RATIO = 0.2;

const resolveTourPrices = (tour) => {
  const priceAdult = (tour?.sale_price !== null && tour?.sale_price !== undefined)
    ? tour.sale_price
    : (tour?.original_price ?? 0);

  const priceChild = (tour?.price_child !== null && tour?.price_child !== undefined)
    ? tour.price_child
    : Math.round(priceAdult * DEFAULT_CHILD_PRICE_RATIO);

  const priceBaby = (tour?.price_baby !== null && tour?.price_baby !== undefined)
    ? tour.price_baby
    : Math.round(priceAdult * DEFAULT_BABY_PRICE_RATIO);

  return { priceAdult, priceChild, priceBaby };
};

module.exports = {
  DEFAULT_CHILD_PRICE_RATIO,
  DEFAULT_BABY_PRICE_RATIO,
  resolveTourPrices,
};
