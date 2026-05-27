import { execute, insert, nowIso, query, queryOne } from './database';
import { getOrCreateShop } from './shopsRepo';

export const CASH_ENTRY_TYPES = {
  CASH_COLLECTED: 'cash_collected',
  ORDER_RECEIVED: 'order_received',
  ORDER_FULFILLED: 'order_fulfilled',
  EXPENSE: 'expense',
  PENDING_PAYMENT: 'pending_payment',
  OTHER: 'other',
};

export const PAYMENT_MODES = {
  CASH: 'cash',
  UPI: 'upi',
  BANK: 'bank',
  CREDIT: 'credit',
  OTHER: 'other',
};

export async function createCashEntry({
  shopId = null,
  shopName,
  phone = null,
  contactRef = null,
  amount,
  type = CASH_ENTRY_TYPES.CASH_COLLECTED,
  paymentMode = PAYMENT_MODES.CASH,
  note = null,
  createdAt = nowIso(),
}) {
  if (!shopName || !shopName.trim()) {
    throw new Error('Shop name is required');
  }

  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error('Amount must be greater than 0');
  }

  let finalShopId = shopId;

  if (!finalShopId) {
    const shop = await getOrCreateShop({
      name: shopName,
      phone,
      contactRef,
    });

    finalShopId = shop.id;
  }

  const result = await insert(
    `
      INSERT INTO cash_entries (
        shop_id,
        shop_name,
        phone,
        amount,
        type,
        payment_mode,
        note,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      finalShopId,
      shopName.trim(),
      phone,
      numericAmount,
      type,
      paymentMode,
      note,
      createdAt,
    ]
  );

  return getCashEntryById(result.insertId);
}

export async function getCashEntryById(id) {
  return queryOne(
    `
      SELECT
        cash_entries.*,
        shops.name AS saved_shop_name,
        shops.contact_ref AS saved_contact_ref
      FROM cash_entries
      LEFT JOIN shops ON shops.id = cash_entries.shop_id
      WHERE cash_entries.id = ?
    `,
    [id]
  );
}

export async function listCashEntries({
  search = '',
  type = null,
  paymentMode = null,
  fromDate = null,
  toDate = null,
  limit = 100,
  offset = 0,
} = {}) {
  const where = [];
  const params = [];

  if (search.trim()) {
    where.push('(shop_name LIKE ? OR phone LIKE ? OR note LIKE ?)');
    const value = `%${search.trim()}%`;
    params.push(value, value, value);
  }

  if (type) {
    where.push('type = ?');
    params.push(type);
  }

  if (paymentMode) {
    where.push('payment_mode = ?');
    params.push(paymentMode);
  }

  if (fromDate) {
    where.push('created_at >= ?');
    params.push(fromDate);
  }

  if (toDate) {
    where.push('created_at <= ?');
    params.push(toDate);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  params.push(limit, offset);

  return query(
    `
      SELECT *
      FROM cash_entries
      ${whereSql}
      ORDER BY created_at DESC
      LIMIT ?
      OFFSET ?
    `,
    params
  );
}

export async function updateCashEntry(id, updates = {}) {
  if (!id) {
    throw new Error('Cash entry id is required');
  }

  const { shopName, phone = null, amount, type, note = null } = updates;
  const paymentModeProvided = Object.prototype.hasOwnProperty.call(updates, 'paymentMode');
  const paymentMode = updates.paymentMode;

  if (!shopName || !shopName.trim()) {
    throw new Error('Shop name is required');
  }

  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error('Amount must be greater than 0');
  }

  const setClauses = [
    'shop_name = ?',
    'phone = ?',
    'amount = ?',
    'type = ?',
  ];

  const params = [shopName.trim(), phone, numericAmount, type];

  if (paymentModeProvided) {
    setClauses.push('payment_mode = ?');
    params.push(paymentMode || null);
  }

  setClauses.push('note = ?', 'updated_at = ?');
  params.push(note, nowIso());

  params.push(id);

  await execute(
    `UPDATE cash_entries SET ${setClauses.join(', ')} WHERE id = ?`,
    params
  );

  return getCashEntryById(id);
}

export async function deleteCashEntry(id) {
  if (!id) {
    throw new Error('Cash entry id is required');
  }

  await execute(
    `
      UPDATE calculator_history
      SET linked_cash_entry_id = NULL
      WHERE linked_cash_entry_id = ?
    `,
    [id]
  );

  await execute(
    `
      UPDATE orders
      SET cash_entry_id = NULL
      WHERE cash_entry_id = ?
    `,
    [id]
  );

  await execute(
    `
      DELETE FROM cash_entries
      WHERE id = ?
    `,
    [id]
  );

  return true;
}

export async function getCashbookTotals({
  fromDate = null,
  toDate = null,
} = {}) {
  const where = [];
  const params = [];

  if (fromDate) {
    where.push('created_at >= ?');
    params.push(fromDate);
  }

  if (toDate) {
    where.push('created_at <= ?');
    params.push(toDate);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const row = await queryOne(
    `
      SELECT
        SUM(CASE WHEN type = 'cash_collected' THEN amount ELSE 0 END) AS total_collected,
        SUM(CASE WHEN type = 'order_received' THEN amount ELSE 0 END) AS total_orders,
        SUM(CASE WHEN type = 'order_fulfilled' THEN amount ELSE 0 END) AS total_fulfilled,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS total_expenses,
        COUNT(*) AS total_entries
      FROM cash_entries
      ${whereSql}
    `,
    params
  );

  return {
    totalCollected: Number(row?.total_collected ?? 0),
    totalOrders: Number(row?.total_orders ?? 0),
    totalFulfilled: Number(row?.total_fulfilled ?? 0),
    totalExpenses: Number(row?.total_expenses ?? 0),
    totalEntries: Number(row?.total_entries ?? 0),
  };
}

export async function getShopCashbookSummary(shopId) {
  if (!shopId) {
    throw new Error('Shop id is required');
  }

  const row = await queryOne(
    `
      SELECT
        shop_id,
        shop_name,
        phone,
        SUM(CASE WHEN type = 'cash_collected' THEN amount ELSE 0 END) AS total_collected,
        SUM(CASE WHEN type = 'order_received' THEN amount ELSE 0 END) AS total_orders,
        SUM(CASE WHEN type = 'order_fulfilled' THEN amount ELSE 0 END) AS total_fulfilled,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS total_expenses,
        COUNT(*) AS total_entries,
        MAX(created_at) AS last_entry_at
      FROM cash_entries
      WHERE shop_id = ?
      GROUP BY shop_id
    `,
    [shopId]
  );

  return {
    shopId,
    shopName: row?.shop_name ?? '',
    phone: row?.phone ?? null,
    totalCollected: Number(row?.total_collected ?? 0),
    totalOrders: Number(row?.total_orders ?? 0),
    totalFulfilled: Number(row?.total_fulfilled ?? 0),
    totalExpenses: Number(row?.total_expenses ?? 0),
    totalEntries: Number(row?.total_entries ?? 0),
    lastEntryAt: row?.last_entry_at ?? null,
  };
}

export async function listEntriesForShop(shopId, { limit = 100, offset = 0 } = {}) {
  if (!shopId) {
    throw new Error('Shop id is required');
  }

  return query(
    `
      SELECT *
      FROM cash_entries
      WHERE shop_id = ?
      ORDER BY created_at DESC
      LIMIT ?
      OFFSET ?
    `,
    [shopId, limit, offset]
  );
}