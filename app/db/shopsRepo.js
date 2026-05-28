import { insert, nowIso, query, queryOne, execute } from './database';

export async function createShop({ name, phone = null, contactRef = null, contactName = null, location = null, gst = null }) {
  if (!name || !name.trim()) {
    throw new Error('Shop name is required');
  }

  const createdAt = nowIso();

  const result = await insert(
    `
      INSERT INTO shops (
        name,
        contact_name,
        phone,
        contact_ref,
        location,
        gst,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [name.trim(), contactName || null, phone, contactRef, location, gst, createdAt]
  );

  return getShopById(result.insertId);
}

export async function getShopById(id) {
  return queryOne(
    `
      SELECT *
      FROM shops
      WHERE id = ?
    `,
    [id]
  );
}

export async function findShopByPhone(phone) {
  if (!phone) return null;

  return queryOne(
    `
      SELECT *
      FROM shops
      WHERE phone = ?
      LIMIT 1
    `,
    [phone]
  );
}

export async function findShopByName(name) {
  if (!name) return null;

  return queryOne(
    `
      SELECT *
      FROM shops
      WHERE LOWER(name) = LOWER(?)
      LIMIT 1
    `,
    [name.trim()]
  );
}

export async function getOrCreateShop({ name, phone = null, contactRef = null, contactName = null }) {
  if (phone) {
    const existingByPhone = await findShopByPhone(phone);
    if (existingByPhone) return existingByPhone;
  }

  const existingByName = await findShopByName(name);
  if (existingByName) return existingByName;

  return createShop({
    name,
    phone,
    contactRef,
    contactName,
  });
}

export async function searchShops(searchText = '') {
  const search = `%${searchText.trim()}%`;

  return query(
    `
      SELECT *
      FROM shops
      WHERE name LIKE ?
         OR phone LIKE ?
      ORDER BY name ASC
      LIMIT 50
    `,
    [search, search]
  );
}

export async function listShops() {
  return query(
    `
      SELECT *
      FROM shops
      ORDER BY created_at DESC
    `
  );
}

export async function updateShop(id, { name, phone = null, contactRef = null, contactName = null, location = null, gst = null }) {
  if (!id) {
    throw new Error('Shop id is required');
  }

  if (!name || !name.trim()) {
    throw new Error('Shop name is required');
  }

  await execute(
    `
      UPDATE shops
      SET
        name = ?,
        contact_name = ?,
        phone = ?,
        contact_ref = ?,
        location = ?,
        gst = ?,
        updated_at = ?
      WHERE id = ?
    `,
    [name.trim(), contactName || null, phone, contactRef, location, gst, nowIso(), id]
  );

  try {
    await execute(
      `
        UPDATE orders
        SET shop_name = ?, phone = ?
        WHERE shop_id = ?
      `,
      [name.trim(), phone, id]
    );

    await syncShopToCashEntries(id, { name: name.trim(), phone });
  } catch (err) {
    console.warn('[sync shop after update]', err);
  }

  return getShopById(id);
}

export async function syncShopToCashEntries(id, { name, phone = null }) {
  if (!id) throw new Error('Shop id is required');

  await execute(
    `
      UPDATE cash_entries
      SET shop_name = ?, phone = ?
      WHERE shop_id = ?
    `,
    [name ? name.trim() : null, phone, id]
  );

  return true;
}

export async function deleteShop(id) {
  if (!id) {
    throw new Error('Shop id is required');
  }

  await execute(
    `
      DELETE FROM shops
      WHERE id = ?
    `,
    [id]
  );

  return true;
}