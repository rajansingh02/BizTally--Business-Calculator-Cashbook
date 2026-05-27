export function toNumber(value) {
  if (value === null || value === undefined || value === '') {
    return 0;
  }

  const cleaned = String(value)
    .replaceAll(',', '')
    .replaceAll('₹', '')
    .trim();

  const number = Number(cleaned);

  return Number.isFinite(number) ? number : 0;
}

export function isValidAmount(value) {
  const amount = toNumber(value);
  return Number.isFinite(amount) && amount > 0;
}

export function formatMoney(value, options = {}) {
  const {
    showSymbol = true,
    minimumFractionDigits = 0,
    maximumFractionDigits = 2,
  } = options;

  const amount = toNumber(value);

  const formatted = amount.toLocaleString('en-IN', {
    minimumFractionDigits,
    maximumFractionDigits,
  });

  return showSymbol ? `₹${formatted}` : formatted;
}

export function formatSignedMoney(value, options = {}) {
  const amount = toNumber(value);
  const formatted = formatMoney(Math.abs(amount), options);

  if (amount > 0) {
    return `+${formatted}`;
  }

  if (amount < 0) {
    return `-${formatted}`;
  }

  return formatted;
}

export function addMoney(...values) {
  return values.reduce((total, value) => total + toNumber(value), 0);
}

export function subtractMoney(value1, value2) {
  return toNumber(value1) - toNumber(value2);
}

export function multiplyMoney(value1, value2) {
  return toNumber(value1) * toNumber(value2);
}

export function calculatePercentage(value, percentage) {
  return (toNumber(value) * toNumber(percentage)) / 100;
}

export function addPercentage(value, percentage) {
  const amount = toNumber(value);
  return amount + calculatePercentage(amount, percentage);
}

export function subtractPercentage(value, percentage) {
  const amount = toNumber(value);
  return amount - calculatePercentage(amount, percentage);
}

export function calculateProfit({
  sellingPrice,
  costPrice,
}) {
  const sp = toNumber(sellingPrice);
  const cp = toNumber(costPrice);

  return sp - cp;
}

export function calculateProfitPercentage({
  sellingPrice,
  costPrice,
}) {
  const sp = toNumber(sellingPrice);
  const cp = toNumber(costPrice);

  if (cp <= 0) return 0;

  return ((sp - cp) / cp) * 100;
}

export function calculateMarginPercentage({
  sellingPrice,
  costPrice,
}) {
  const sp = toNumber(sellingPrice);
  const cp = toNumber(costPrice);

  if (sp <= 0) return 0;

  return ((sp - cp) / sp) * 100;
}

export function calculateDiscount({
  amount,
  discountPercentage,
}) {
  return calculatePercentage(amount, discountPercentage);
}

export function applyDiscount({
  amount,
  discountPercentage,
}) {
  return subtractPercentage(amount, discountPercentage);
}

export function calculateQtyRateTotal({
  quantity,
  rate,
}) {
  return toNumber(quantity) * toNumber(rate);
}

export function roundMoney(value) {
  return Math.round((toNumber(value) + Number.EPSILON) * 100) / 100;
}