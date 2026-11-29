
export function number(value, digits = 0) {
  return Number.isFinite(value) ? value.toLocaleString('en', { maximumFractionDigits: digits }) : '—';
}

export function percent(value, digits = 1) {
  return Number.isFinite(value) ? number(value, digits) + '%' : '—';
}

export function width(value) {
  return (Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0) + '%';
}
