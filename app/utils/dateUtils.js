export function nowIso() {
  return new Date().toISOString();
}

export function formatDateTime(value) {
  if (!value) return '';

  try {
    return new Date(value).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(value);
  }
}

export function formatDate(value) {
  if (!value) return '';

  try {
    return new Date(value).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(value);
  }
}

export function formatTime(value) {
  if (!value) return '';

  try {
    return new Date(value).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(value);
  }
}

export function getStartOfTodayIso() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

export function getEndOfTodayIso() {
  const date = new Date();
  date.setHours(23, 59, 59, 999);
  return date.toISOString();
}

export function getStartOfMonthIso() {
  const date = new Date();
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

export function getEndOfMonthIso() {
  const date = new Date();
  date.setMonth(date.getMonth() + 1);
  date.setDate(0);
  date.setHours(23, 59, 59, 999);
  return date.toISOString();
}

export function getStartOfWeekIso() {
  const date = new Date();
  const day = date.getDay();

  // Monday as week start
  const diff = day === 0 ? -6 : 1 - day;

  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);

  return date.toISOString();
}

export function getEndOfWeekIso() {
  const date = new Date(getStartOfWeekIso());
  date.setDate(date.getDate() + 6);
  date.setHours(23, 59, 59, 999);

  return date.toISOString();
}

export function getDateRangePreset(preset) {
  switch (preset) {
    case 'today':
      return {
        fromDate: getStartOfTodayIso(),
        toDate: getEndOfTodayIso(),
      };

    case 'week':
      return {
        fromDate: getStartOfWeekIso(),
        toDate: getEndOfWeekIso(),
      };

    case 'month':
      return {
        fromDate: getStartOfMonthIso(),
        toDate: getEndOfMonthIso(),
      };

    case 'all':
    default:
      return {
        fromDate: null,
        toDate: null,
      };
  }
}

export function isToday(value) {
  if (!value) return false;

  const date = new Date(value);
  const today = new Date();

  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
}

export function getRelativeDateLabel(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  if (isToday(value)) {
    return `Today, ${formatTime(value)}`;
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  if (
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear()
  ) {
    return `Yesterday, ${formatTime(value)}`;
  }

  return formatDateTime(value);
}