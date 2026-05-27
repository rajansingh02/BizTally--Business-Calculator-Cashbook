import { open } from 'react-native-nitro-sqlite';

export const db = open({
  name: 'business_calculator.sqlite',
});

export async function execute(sql, params = []) {
  try {
    return await db.executeAsync(sql, params);
  } catch (error) {
    console.error('[DB execute error]', {
      sql,
      params,
      error,
    });
    throw error;
  }
}

export async function executeBatch(commands = []) {
  try {
    return await db.executeBatchAsync(commands);
  } catch (error) {
    console.error('[DB batch error]', {
      commands,
      error,
    });
    throw error;
  }
}

export async function query(sql, params = []) {
  const result = await execute(sql, params);
  return result?.results ?? [];
}

export async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export async function insert(sql, params = []) {
  const result = await execute(sql, params);

  return {
    insertId: result?.insertId ?? null,
    rowsAffected: result?.rowsAffected ?? 0,
  };
}

export function nowIso() {
  return new Date().toISOString();
}