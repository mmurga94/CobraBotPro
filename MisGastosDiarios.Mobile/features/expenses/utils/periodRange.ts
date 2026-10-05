export type Period = 'today' | 'week' | 'month' | 'custom';

/** Fecha local yyyy-mm-dd. No usar toISOString: da la fecha UTC (en Perú, desde las 19:00 ya es mañana). */
export function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function dayRange(offset: number): [string, string] {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const iso = toLocalIsoDate(d);
  return [iso, iso];
}

function weekRange(offset: number): [string, string] {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday + offset * 7);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return [toLocalIsoDate(monday), toLocalIsoDate(sunday)];
}

function monthRange(offset: number): [string, string] {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0);
  return [toLocalIsoDate(start), toLocalIsoDate(end)];
}

export function getDateRange(period: Period, offset: number): [string, string] {
  if (period === 'today') return dayRange(offset);
  if (period === 'week') return weekRange(offset);
  if (period === 'month') return monthRange(offset);
  return ['', ''];
}

const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const MONTHS_ES_SHORT = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
];

function formatDay(d: Date): string {
  return `${d.getDate()} ${MONTHS_ES_SHORT[d.getMonth()]}`;
}

export function formatPeriodLabel(period: Period, offset: number): string {
  if (period === 'today') {
    if (offset === 0) return 'Hoy';
    if (offset === -1) return 'Ayer';
    if (offset === 1) return 'Mañana';
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const today = new Date();
    return d.getFullYear() !== today.getFullYear()
      ? `${formatDay(d)} ${d.getFullYear()}`
      : formatDay(d);
  }

  if (period === 'week') {
    const [start, end] = weekRange(offset);
    const s = new Date(start + 'T00:00:00');
    const e = new Date(end + 'T00:00:00');
    if (s.getMonth() === e.getMonth()) {
      return `${s.getDate()}–${e.getDate()} ${MONTHS_ES_SHORT[s.getMonth()]}`;
    }
    return `${formatDay(s)} – ${formatDay(e)}`;
  }

  if (period === 'month') {
    const now = new Date();
    const m = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const today = new Date();
    return m.getFullYear() !== today.getFullYear()
      ? `${MONTHS_ES[m.getMonth()]} ${m.getFullYear()}`
      : MONTHS_ES[m.getMonth()];
  }

  return '';
}
