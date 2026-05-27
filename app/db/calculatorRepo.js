import { execute, insert, nowIso, query, queryOne } from './database';

export async function saveCalculation({
  expression,
  result,
  note = null,
  linkedCashEntryId = null,
}) {
  if (!expression || !String(expression).trim()) {
    throw new Error('Expression is required');
  }

  if (result === undefined || result === null || String(result).trim() === '') {
    throw new Error('Result is required');
  }

  const insertResult = await insert(
    `
      INSERT INTO calculator_history (
        expression,
        result,
        note,
        linked_cash_entry_id,
        created_at
      )
      VALUES (?, ?, ?, ?, ?)
    `,
    [
      String(expression).trim(),
      String(result).trim(),
      note,
      linkedCashEntryId,
      nowIso(),
    ]
  );

  return getCalculationById(insertResult.insertId);
}

export async function getCalculationById(id) {
  return queryOne(
    `
      SELECT *
      FROM calculator_history
      WHERE id = ?
    `,
    [id]
  );
}

export async function listCalculationHistory({
  search = '',
  limit = 100,
  offset = 0,
} = {}) {
  const params = [];
  let whereSql = '';

  if (search.trim()) {
    whereSql = `
      WHERE expression LIKE ?
         OR result LIKE ?
         OR note LIKE ?
    `;

    const value = `%${search.trim()}%`;
    params.push(value, value, value);
  }

  params.push(limit, offset);

  return query(
    `
      SELECT *
      FROM calculator_history
      ${whereSql}
      ORDER BY created_at DESC
      LIMIT ?
      OFFSET ?
    `,
    params
  );
}

export async function updateCalculationNote(id, note = null) {
  if (!id) {
    throw new Error('Calculation id is required');
  }

  await execute(
    `
      UPDATE calculator_history
      SET
        note = ?,
        updated_at = ?
      WHERE id = ?
    `,
    [note, nowIso(), id]
  );

  return getCalculationById(id);
}

export async function linkCalculationToCashEntry(id, cashEntryId) {
  if (!id) {
    throw new Error('Calculation id is required');
  }

  if (!cashEntryId) {
    throw new Error('Cash entry id is required');
  }

  await execute(
    `
      UPDATE calculator_history
      SET
        linked_cash_entry_id = ?,
        updated_at = ?
      WHERE id = ?
    `,
    [cashEntryId, nowIso(), id]
  );

  return getCalculationById(id);
}

export async function deleteCalculation(id) {
  if (!id) {
    throw new Error('Calculation id is required');
  }

  await execute(
    `
      DELETE FROM calculator_history
      WHERE id = ?
    `,
    [id]
  );

  return true;
}

export async function clearCalculationHistory() {
  await execute('DELETE FROM calculator_history');
  return true;
}


export async function saveDraft({ expression = null, result = null } = {}) {

  await execute('DELETE FROM calculator_draft');

  const insertResult = await insert(
    `
      INSERT INTO calculator_draft (
        expression,
        result,
        updated_at
      ) VALUES (?, ?, ?)
    `,
    [expression, result, nowIso()]
  );

  return getDraft();
}

export async function getDraft() {
  return queryOne(
    `
      SELECT *
      FROM calculator_draft
      ORDER BY updated_at DESC
      LIMIT 1
    `,
    []
  );
}

export async function clearDraft() {
  await execute('DELETE FROM calculator_draft');
  return true;
}

export async function flushDraftToHistory() {
  const draft = await getDraft();
  if (!draft) return null;

  const expression = draft.expression;
  const result = draft.result;

  // only persist if we have a usable result
  if (!expression || !result || String(result).trim() === '' || result === 'Error') {
    await clearDraft();
    return null;
  }

  const saved = await saveCalculation({ expression, result });
  await clearDraft();
  return saved;
}