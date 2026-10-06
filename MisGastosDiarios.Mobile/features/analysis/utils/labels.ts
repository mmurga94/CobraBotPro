// Textos de fechas del tab Analizar (los números vienen del backend). Fechas 'yyyy-mm-dd'.

const MONTH_NAMES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]
const MONTH_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export const WEEKDAY_NAMES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function monthName(date: string): string {
  return MONTH_NAMES[Number(date.slice(5, 7)) - 1]
}

export function monthShort(date: string): string {
  return MONTH_SHORT[Number(date.slice(5, 7)) - 1]
}

/** "Septiembre", o "Noviembre 2025" si es de otro año que `today`. */
export function monthTitle(month: string, today: string): string {
  const name = capitalize(monthName(month))
  return month.slice(0, 4) === today.slice(0, 4) ? name : `${name} ${month.slice(0, 4)}`
}

/** "1 sep" */
export function shortDate(date: string): string {
  return `${Number(date.slice(8, 10))} ${monthShort(date)}`
}

export function daysInMonth(date: string): number {
  return new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)), 0)).getUTCDate()
}

/** 0 = lunes … 6 = domingo. */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7
}
