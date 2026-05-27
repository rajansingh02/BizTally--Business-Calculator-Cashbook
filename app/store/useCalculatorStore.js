import { create } from 'zustand';
import { saveCalculation, saveDraft, clearDraft } from '../db/calculatorRepo';

const initialState = {
  expression: '',
  result: '',
  history: [],
  isSaving: false,
  error: null,

  skipDraftPersistence: false,
  skipHistory: false,
};

const NUMBER_RE = /^(?:\d+\.\d*|\.\d+|\d+)$/;
const OPERATOR_RE = /^[+\-*/]$/;

function isNumberToken(token) {
  return NUMBER_RE.test(token);
}

function normalizeExpression(expression) {
  return String(expression)
    .replaceAll('×', '*')
    .replaceAll('x', '*')
    .replaceAll('÷', '/')
    .replaceAll('−', '-')
    .replace(/\s+/g, '');
}

function tokenizeExpression(expression) {
  const expr = normalizeExpression(expression);
  const tokens = [];

  let i = 0;

  while (i < expr.length) {
    const rest = expr.slice(i);
    const match = rest.match(/^(?:\d+\.\d*|\.\d+|\d+|[%()+\-*/])/);

    if (!match) {
      throw new Error('Invalid expression');
    }

    tokens.push(match[0]);
    i += match[0].length;
  }

  return tokens;
}

function safeEvalExpression(expression) {
  if (!/^[0-9+\-*/().\s]+$/.test(expression)) {
    throw new Error('Invalid expression');
  }

  const value = Function('"use strict"; return (' + expression + ')')();

  if (!Number.isFinite(value)) {
    throw new Error('Invalid result');
  }

  return value;
}

function formatResult(value) {
  if (!Number.isFinite(value)) {
    return 'Error';
  }

  const rounded = Math.round((value + Number.EPSILON) * 1000000000000) / 1000000000000;

  if (Object.is(rounded, -0)) {
    return '0';
  }

  return String(rounded);
}

function calculateExpression(expression) {
  if (!expression || !String(expression).trim()) {
    return '';
  }

  try {
    const tokens = tokenizeExpression(expression);

    if (!tokens.length) {
      return '';
    }

    let newExpr = '';

    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      const prev = tokens[i - 1];
      const next = tokens[i + 1];
      const next2 = tokens[i + 2];

      /**
       * Samsung-like percent behavior:
       *
       * 50%        => 0.5
       * 100 + 10% => 110
       * 100 - 10% => 90
       * 200 * 10% => 20
       * 200 / 10% => 2000
       */
      if (
        (t === '+' || t === '-') &&
        isNumberToken(next) &&
        next2 === '%'
      ) {
        const prevExpr = newExpr.trim();

        let prevValue = 0;

        try {
          prevValue = prevExpr ? safeEvalExpression(prevExpr) : 0;
        } catch {
          prevValue = 0;
        }

        if (t === '+') {
          newExpr += '+(' + prevValue + '*(' + next + '/100))';
        } else {
          newExpr += '-(' + prevValue + '*(' + next + '/100))';
        }

        i += 2;
        continue;
      }

      if (
        (t === '*' || t === '/') &&
        isNumberToken(next) &&
        next2 === '%'
      ) {
        newExpr += t + '(' + next + '/100)';
        i += 2;
        continue;
      }

      if (isNumberToken(t)) {
        if (next === '%') {
          // Standalone percent: 50% => 0.5
          newExpr += '(' + t + '/100)';
          i += 1;
          continue;
        }

        if (prev === ')' || prev === '%') {
          newExpr += '*' + t;
        } else {
          newExpr += t;
        }

        continue;
      }

      if (t === '(') {
        // Implicit multiplication: 2(3) => 2*(3), )( => )*(
        if (
          prev &&
          (isNumberToken(prev) || prev === ')' || prev === '%')
        ) {
          newExpr += '*(';
        } else {
          newExpr += '(';
        }

        continue;
      }

      if (t === '%') {

        throw new Error('Invalid percent');
      }

      newExpr += t;
    }

    const value = safeEvalExpression(newExpr);
    return formatResult(value);
  } catch {
    return 'Error';
  }
}

function getPreviewResult(expression) {
  const calculated = calculateExpression(expression);
  return calculated === 'Error' ? '' : calculated;
}

function persistDraft(expression, result) {
  try {
    saveDraft({ expression, result }).catch(() => {});
  } catch {}
}

function getLastNumberInfo(expression) {
  const numRe = /(?:\d+\.\d*|\.\d+|\d+)/g;

  let match;
  let last = null;

  while ((match = numRe.exec(expression)) !== null) {
    last = {
      value: match[0],
      index: match.index,
    };
  }

  return last;
}

function hasUnclosedParenthesis(expression) {
  const openCount = (expression.match(/\(/g) || []).length;
  const closeCount = (expression.match(/\)/g) || []).length;

  return openCount > closeCount;
}

function getCurrentNumberPart(expression) {
  const parts = expression.split(/[+\-×÷*/()%]/);
  return parts[parts.length - 1] || '';
}

function updateExpressionState(set, get, expression) {
  const result = getPreviewResult(expression);

  set({
    expression,
    result,
    error: null,
  });

  try {
    if (!get().skipDraftPersistence) {
      saveDraft({ expression, result }).catch(() => {});
    }
  } catch {}
}

export const useCalculatorStore = create((set, get) => ({
  ...initialState,

  pressKey: key => {
    const { expression } = get();
    const expr = expression || '';

    const mathOperators = ['+', '-', '×', '÷'];
    const last = expr.slice(-1);


    if (key === 'C') {
      const { result } = get();

      if (expr && result && result !== 'Error' && !get().skipHistory) {
        get().saveCurrentCalculation?.().catch(() => {});
      }

      try {
        if (!get().skipDraftPersistence) {
          clearDraft?.().catch(() => {});
        }
      } catch {}

      set({ expression: '', result: '', error: null });
      return;
    }


    if (key === '⌫') {
      const newExpression = expr.slice(0, -1);
      updateExpressionState(set, get, newExpression);
      return;
    }

    if (key === '=') {
      const calculatedResult = calculateExpression(expr);

      set({
        result: calculatedResult,
        error: calculatedResult === 'Error' ? 'Invalid calculation' : null,
      });

      return;
    }

    if (key === '()') {
      let newExpression;

      if (!expr) {
        newExpression = '(';
      } else if (
        hasUnclosedParenthesis(expr) &&
        last !== '(' &&
        !mathOperators.includes(last) &&
        last !== '×' &&
        last !== '÷'
      ) {
        newExpression = expr + ')';
      } else if (
        mathOperators.includes(last) ||
        last === '(' ||
        last === '×' ||
        last === '÷'
      ) {
        newExpression = expr + '(';
      } else {
        newExpression = expr + '×(';
      }

      updateExpressionState(set, get, newExpression);
      return;
    }

    if (key === '+/-') {
      const exprLocal = expr || '';
      const lastNumber = getLastNumberInfo(exprLocal);

      if (!lastNumber) {
        const newExpression = '-';
        updateExpressionState(set, get, newExpression);
        return;
      }

      const start = lastNumber.index;
      const end = start + lastNumber.value.length;

      if (
        start >= 2 &&
        exprLocal[start - 2] === '(' &&
        exprLocal[start - 1] === '-' &&
        exprLocal[end] === ')'
      ) {
        const newExpression =
          exprLocal.slice(0, start - 2) +
          lastNumber.value +
          exprLocal.slice(end + 1);

        updateExpressionState(set, get, newExpression);
        return;
      }

      if (
        start >= 1 &&
        exprLocal[start - 1] === '-' &&
        (start - 1 === 0 || /[+\-×÷*/(]/.test(exprLocal[start - 2]))
      ) {
        const newExpression =
          exprLocal.slice(0, start - 1) +
          lastNumber.value +
          exprLocal.slice(end);

        updateExpressionState(set, get, newExpression);
        return;
      }

      const newExpression =
        exprLocal.slice(0, start) +
        '(-' +
        lastNumber.value +
        ')' +
        exprLocal.slice(end);

      updateExpressionState(set, get, newExpression);
      return;
    }


    if (key === '%') {
      if (!expr) return;

      if (
        last === '%' ||
        last === '(' ||
        mathOperators.includes(last) ||
        last === '×' ||
        last === '÷'
      ) {
        return;
      }

      const newExpression = expr + '%';
      updateExpressionState(set, get, newExpression);
      return;
    }


    if (key === '.') {
      if (!expr) {
        const newExpression = '0.';
        updateExpressionState(set, get, newExpression);
        return;
      }

      if (last === ')' || last === '%') {
        const newExpression = expr + '×0.';
        updateExpressionState(set, get, newExpression);
        return;
      }

      const currentNumber = getCurrentNumberPart(expr);

      if (currentNumber.includes('.')) {
        return;
      }

      if (
        mathOperators.includes(last) ||
        last === '×' ||
        last === '÷' ||
        last === '('
      ) {
        const newExpression = expr + '0.';
        updateExpressionState(set, get, newExpression);
        return;
      }

      const newExpression = expr + '.';
      updateExpressionState(set, get, newExpression);
      return;
    }

    if (mathOperators.includes(key)) {
      if (!expr) {
        if (key === '-') {
          const newExpression = '-';
          updateExpressionState(set, get, newExpression);
        }

        return;
      }

      if (last === '(') {
        if (key === '-') {
          const newExpression = expr + '-';
          updateExpressionState(set, get, newExpression);
        }

        return;
      }

      const opSet = new Set(['+', '-', '×', '÷', '*', '/']);

      if (opSet.has(last)) {

        if (
          last === '-' &&
          expr.length >= 2 &&
          ['×', '÷', '*', '/'].includes(expr[expr.length - 2])
        ) {
          const newExpression = expr.slice(0, -1) + key;
          updateExpressionState(set, get, newExpression);
          return;
        }

      
        const newExpression = expr.slice(0, -1) + key;
        updateExpressionState(set, get, newExpression);
        return;
      }

      const newExpression = expr + key;
      updateExpressionState(set, get, newExpression);
      return;
    }


    if (/^\d$/.test(String(key))) {
      let newExpression;

      if (last === ')' || last === '%') {
        newExpression = expr + '×' + key;
      } else {
        newExpression = `${expr}${key}`;
      }

      updateExpressionState(set, get, newExpression);
      return;
    }

  },

  setExpression: value => {
    const calculated = calculateExpression(value);

    set({
      expression: value,
      result: calculated === 'Error' ? '' : calculated,
      error: null,
    });

    try {
      if (!get().skipDraftPersistence) {
        saveDraft({ expression: value, result: calculated === 'Error' ? '' : calculated }).catch(() => {});
      }
    } catch (err) {

    }
  },

  calculate: () => {
    const { expression } = get();
    const calculatedResult = calculateExpression(expression);

    set({
      result: calculatedResult,
      error: calculatedResult === 'Error' ? 'Invalid calculation' : null,
    });

    return calculatedResult;
  },

  saveCurrentCalculation: async (note = null) => {
    const { expression, result, calculate } = get();

    if (get().skipHistory) {
      set({ error: 'Saving disabled in transient mode' });
      return null;
    }

    let finalResult = result;

    if (!finalResult) {
      finalResult = calculate();
    }

    if (!expression || !finalResult || finalResult === 'Error') {
      set({ error: 'Nothing valid to save' });
      return null;
    }

    try {
      set({
        isSaving: true,
        error: null,
      });

      const saved = await saveCalculation({
        expression,
        result: finalResult,
        note,
      });

      // clear any persisted draft for this session
      try {
        await clearDraft();
      } catch {}

      set(state => ({
        history: [saved, ...state.history],
        isSaving: false,
      }));

      return saved;
    } catch (error) {
      console.error('[saveCurrentCalculation]', error);

      set({
        isSaving: false,
        error: error.message || 'Failed to save calculation',
      });

      return null;
    }
  },

  resetCalculator: () => {
    set({
      expression: '',
      result: '',
      error: null,
    });
  },

  clearCalculatorStore: () => {
    set(initialState);
  },
}));