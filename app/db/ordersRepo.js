import { insert, query, queryOne, execute, nowIso } from './database';
import { getOrCreateShop } from './shopsRepo';
import {
  createCashEntry,
  updateCashEntry,
  CASH_ENTRY_TYPES,
} from './cashEntriesRepo';

// Reconcile orders to cash_entries to ensure fulfilled/pending states have corresponding cashbook rows
export async function reconcileOrdersToCashbook() {
  const orders = await query(
    `SELECT * FROM orders WHERE payment_status IS NOT NULL`
  );

  for (const order of orders || []) {
    const numericAmount = order.amount != null ? Number(order.amount) : null;

    if (!Number.isFinite(numericAmount) || Number(numericAmount) <= 0) continue;

    const neededType = order.payment_status === 'paid' ? CASH_ENTRY_TYPES.ORDER_FULFILLED : CASH_ENTRY_TYPES.PENDING_PAYMENT;

    if (order.cash_entry_id) {
      const ce = await queryOne(`SELECT * FROM cash_entries WHERE id = ?`, [order.cash_entry_id]);

      if (!ce) {
        const existing = await queryOne(
          `SELECT id FROM cash_entries WHERE shop_id = ? AND amount = ? LIMIT 1`,
          [order.shop_id, numericAmount]
        );

        if (existing && existing.id) {
          await updateCashEntry(existing.id, {
            shopName: order.shop_name,
            phone: order.phone,
            amount: numericAmount,
            type: neededType,
          });

          await execute(`UPDATE orders SET cash_entry_id = ? WHERE id = ?`, [existing.id, order.id]);
        } else {
          const created = await createCashEntry({
            shopId: order.shop_id,
            shopName: order.shop_name,
            phone: order.phone,
            amount: numericAmount,
            type: neededType,
          });

          await execute(`UPDATE orders SET cash_entry_id = ? WHERE id = ?`, [created.id, order.id]);
        }
      } else {
        if (ce.type !== neededType || Number(ce.amount) !== numericAmount) {
          await updateCashEntry(ce.id, {
            shopName: order.shop_name,
            phone: order.phone,
            amount: numericAmount,
            type: neededType,
          });
        }
      }
    } else {
      const existing = await queryOne(
        `SELECT id FROM cash_entries WHERE shop_id = ? AND amount = ? LIMIT 1`,
        [order.shop_id, numericAmount]
      );

      if (existing && existing.id) {
        await updateCashEntry(existing.id, {
          shopName: order.shop_name,
          phone: order.phone,
          amount: numericAmount,
          type: neededType,
        });

        await execute(`UPDATE orders SET cash_entry_id = ? WHERE id = ?`, [existing.id, order.id]);
      } else {
        const created = await createCashEntry({
          shopId: order.shop_id,
          shopName: order.shop_name,
          phone: order.phone,
          amount: numericAmount,
          type: neededType,
        });

        await execute(`UPDATE orders SET cash_entry_id = ? WHERE id = ?`, [created.id, order.id]);
      }
    }
  }

  return true;
}

export async function createOrder({
  shopId = null,
  shopName,
  phone = null,
  contactRef = null,
  description = null,
  amount = null,
  createdAt = nowIso(),
} = {}) {
  if (!shopName || !shopName.trim()) {
    throw new Error('Shop name is required');
  }

  if (!description || !String(description).trim()) {
    throw new Error('Description is required');
  }

  let finalShopId = shopId;

  if (!finalShopId) {
    const shop = await getOrCreateShop({ name: shopName, phone, contactRef });
    finalShopId = shop.id;
  }

  const result = await insert(
    `
      INSERT INTO orders (
        shop_id,
        shop_name,
        phone,
        contact_ref,
        description,
        amount,
        status,
        payment_status,
        cash_entry_id,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      finalShopId,
      shopName.trim(),
      phone,
      contactRef,
      description ? String(description).trim() : null,
      amount,
      'open',
      null,
      null,
      createdAt,
    ]
  );

  return getOrderById(result.insertId);
}

export async function getOrderById(id) {
  return queryOne(
    `
      SELECT
        orders.*,
        shops.name AS saved_shop_name,
        shops.contact_ref AS saved_contact_ref
      FROM orders
      LEFT JOIN shops ON shops.id = orders.shop_id
      WHERE orders.id = ?
    `,
    [id]
  );
}

export async function listOrders({ search = '', status = null, limit = 100, offset = 0 } = {}) {
  const where = [];
  const params = [];

  if (search && String(search).trim()) {
    where.push('(shop_name LIKE ? OR description LIKE ? OR phone LIKE ?)');
    const val = `%${String(search).trim()}%`;
    params.push(val, val, val);
  }

  if (status) {
    where.push('status = ?');
    params.push(status);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  params.push(limit, offset);

  return query(
    `
      SELECT *
      FROM orders
      ${whereSql}
      ORDER BY created_at DESC
      LIMIT ?
      OFFSET ?
    `,
    params
  );
}

export async function updateOrder(id, {
  shopId,
  shopName,
  phone,
  description,
  amount,
  status,
  paymentStatus,
} = {}) {
  if (!id) throw new Error('Order id is required');

  const current = await getOrderById(id);

  if (!current) throw new Error('Order not found');

  const newShopId = typeof shopId !== 'undefined' ? shopId : current.shop_id;
  const newShopName = typeof shopName !== 'undefined' ? shopName : current.shop_name;
  const newPhone = typeof phone !== 'undefined' ? phone : current.phone;
  const newDescription = typeof description !== 'undefined' ? description : current.description;
  const newAmount = typeof amount !== 'undefined' ? amount : current.amount;
  const newStatus = typeof status !== 'undefined' ? status : current.status;
  const newPaymentStatus = typeof paymentStatus !== 'undefined' ? paymentStatus : current.payment_status;

  await execute(
    `
      UPDATE orders
      SET
        shop_id = ?,
        shop_name = ?,
        phone = ?,
        description = ?,
        amount = ?,
        status = ?,
        payment_status = ?,
        updated_at = ?
      WHERE id = ?
    `,
    [
      newShopId,
      newShopName ? newShopName.trim() : null,
      newPhone,
      newDescription,
      newAmount,
      newStatus,
      newPaymentStatus,
      nowIso(),
      id,
    ]
  );


  const updated = await getOrderById(id);

  try {
    if (updated.cash_entry_id) {

      let type = CASH_ENTRY_TYPES.ORDER_RECEIVED;

      if (updated.payment_status === 'paid') type = CASH_ENTRY_TYPES.ORDER_FULFILLED;
      else if (updated.payment_status === 'pending') type = CASH_ENTRY_TYPES.PENDING_PAYMENT;


      if (Number.isFinite(Number(updated.amount)) && Number(updated.amount) > 0) {
        await updateCashEntry(updated.cash_entry_id, {
          shopName: updated.shop_name,
          phone: updated.phone,
          amount: updated.amount,
          type,
        });
      }
    } else {

      if ((updated.payment_status === 'paid' || updated.payment_status === 'pending') && Number.isFinite(Number(updated.amount)) && Number(updated.amount) > 0) {
        const type = updated.payment_status === 'paid' ? CASH_ENTRY_TYPES.ORDER_FULFILLED : CASH_ENTRY_TYPES.PENDING_PAYMENT;

        const created = await createCashEntry({
          shopId: updated.shop_id,
          shopName: updated.shop_name,
          phone: updated.phone,
          amount: updated.amount,
          type,
        });

        await execute(
          `UPDATE orders SET cash_entry_id = ? WHERE id = ?`,
          [created.id, id]
        );
      }
    }
  } catch (err) {

    console.warn('[sync cash entry]', err);
  }

  return getOrderById(id);
}

export async function markOrderCompleted(id, { paymentDone = false, amount = null, paymentMode = null } = {}) {
  if (!id) throw new Error('Order id is required');

  const order = await getOrderById(id);

  if (!order) throw new Error('Order not found');

  const numericAmount = amount != null ? Number(amount) : order.amount;

  if (!Number.isFinite(Number(numericAmount)) || Number(numericAmount) <= 0) {
    throw new Error('Valid amount > 0 is required to create cashbook entry');
  }

  const type = paymentDone ? CASH_ENTRY_TYPES.ORDER_FULFILLED : CASH_ENTRY_TYPES.PENDING_PAYMENT;

  try {
    if (order.cash_entry_id) {
      const updateData = {
        shopName: order.shop_name,
        phone: order.phone,
        amount: numericAmount,
        type,
      };

      if (typeof paymentMode !== 'undefined' && paymentMode !== null) {
        updateData.paymentMode = paymentMode;
      }

      await updateCashEntry(order.cash_entry_id, updateData);
    } else {

      const existing = await queryOne(
        `
          SELECT id
          FROM cash_entries
          WHERE shop_id = ? AND type = ? AND amount = ?
          LIMIT 1
        `,
        [order.shop_id, CASH_ENTRY_TYPES.ORDER_RECEIVED, numericAmount]
      );

      if (existing && existing.id) {
        const updateData = {
          shopName: order.shop_name,
          phone: order.phone,
          amount: numericAmount,
          type,
        };

        if (typeof paymentMode !== 'undefined' && paymentMode !== null) {
          updateData.paymentMode = paymentMode;
        }

        await updateCashEntry(existing.id, updateData);
        await execute(`UPDATE orders SET cash_entry_id = ? WHERE id = ?`, [existing.id, id]);
      } else {
        const createData = {
          shopId: order.shop_id,
          shopName: order.shop_name,
          phone: order.phone,
          amount: numericAmount,
          type,
        };

        if (typeof paymentMode !== 'undefined' && paymentMode !== null) {
          createData.paymentMode = paymentMode;
        }

        const created = await createCashEntry(createData);

        await execute(`UPDATE orders SET cash_entry_id = ? WHERE id = ?`, [created.id, id]);
      }
    }

    await execute(
      `UPDATE orders SET status = ?, payment_status = ?, amount = ?, updated_at = ? WHERE id = ?`,
      [
        'completed',
        paymentDone ? 'paid' : 'pending',
        numericAmount,
        nowIso(),
        id,
      ]
    );
  } catch (err) {
    console.warn('[markOrderCompleted]', err);
    throw err;
  }

  return getOrderById(id);
}

export async function deleteOrder(id) {
  if (!id) throw new Error('Order id is required');

  await execute(`DELETE FROM orders WHERE id = ?`, [id]);

  return true;
}
