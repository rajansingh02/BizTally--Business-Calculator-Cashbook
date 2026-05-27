import { execute, executeBatch, query } from './database';

export async function initDatabase() {
  await execute('PRAGMA foreign_keys = ON');

  await executeBatch([
    {
      query: `
        CREATE TABLE IF NOT EXISTS shops (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          contact_name TEXT,
          phone TEXT,
          contact_ref TEXT,
          location TEXT,
          gst TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT
        )
      `,
    },
    {
      query: `
        CREATE TABLE IF NOT EXISTS cash_entries (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          shop_id INTEGER,
          shop_name TEXT NOT NULL,
          phone TEXT,
          amount REAL NOT NULL,
          type TEXT NOT NULL,
          payment_mode TEXT,
          note TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT,
          FOREIGN KEY(shop_id) REFERENCES shops(id)
        )
      `,
    },
    {
      query: `
        CREATE TABLE IF NOT EXISTS calculator_history (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          expression TEXT NOT NULL,
          result TEXT NOT NULL,
          note TEXT,
          linked_cash_entry_id INTEGER,
          created_at TEXT NOT NULL,
          updated_at TEXT,
          FOREIGN KEY(linked_cash_entry_id) REFERENCES cash_entries(id)
        )
      `,
    },
    {
      query: `
        CREATE TABLE IF NOT EXISTS calculator_draft (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          expression TEXT,
          result TEXT,
          updated_at TEXT
        )
      `,
    },
    {
      query: `
        CREATE TABLE IF NOT EXISTS orders (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          shop_id INTEGER,
          shop_name TEXT NOT NULL,
          phone TEXT,
          contact_ref TEXT,
          description TEXT,
          amount REAL,
          status TEXT NOT NULL DEFAULT 'open',
          payment_status TEXT,
          cash_entry_id INTEGER,
          created_at TEXT NOT NULL,
          updated_at TEXT,
          FOREIGN KEY(shop_id) REFERENCES shops(id),
          FOREIGN KEY(cash_entry_id) REFERENCES cash_entries(id)
        )
      `,
    },
    {
      query: `
        CREATE INDEX IF NOT EXISTS idx_shops_name
        ON shops(name)
      `,
    },
    {
      query: `
        CREATE INDEX IF NOT EXISTS idx_shops_phone
        ON shops(phone)
      `,
    },
    {
      query: `
        CREATE INDEX IF NOT EXISTS idx_cash_entries_created_at
        ON cash_entries(created_at)
      `,
    },
    {
      query: `
        CREATE INDEX IF NOT EXISTS idx_cash_entries_shop_id
        ON cash_entries(shop_id)
      `,
    },
    {
      query: `
        CREATE INDEX IF NOT EXISTS idx_cash_entries_type
        ON cash_entries(type)
      `,
    },
    {
      query: `
        CREATE INDEX IF NOT EXISTS idx_calculator_history_created_at
        ON calculator_history(created_at)
      `,
    },
    {
      query: `
        CREATE INDEX IF NOT EXISTS idx_orders_created_at
        ON orders(created_at)
      `,
    },
    {
      query: `
        CREATE INDEX IF NOT EXISTS idx_orders_shop_id
        ON orders(shop_id)
      `,
    },
  ]);


  try {
    const cols = await query(`PRAGMA table_info(shops)`);
    const names = (cols || []).map(c => c.name);

    if (!names.includes('location')) {
      await execute(`ALTER TABLE shops ADD COLUMN location TEXT`);
    }

    if (!names.includes('gst')) {
      await execute(`ALTER TABLE shops ADD COLUMN gst TEXT`);
    }
    if (!names.includes('contact_name')) {
      await execute(`ALTER TABLE shops ADD COLUMN contact_name TEXT`);
    }
  } catch (err) {
    // ignore migration errors but log
    console.warn('[migrate shops columns]', err);
  }
}