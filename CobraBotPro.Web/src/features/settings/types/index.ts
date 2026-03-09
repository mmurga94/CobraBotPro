export interface SupportedCurrency {
  code: string
  name: string
  symbol: string
}

export const SUPPORTED_CURRENCIES: SupportedCurrency[] = [
  { code: 'PEN', name: 'Sol peruano', symbol: 'S/' },
  { code: 'MXN', name: 'Peso mexicano', symbol: 'MX$' },
  { code: 'COP', name: 'Peso colombiano', symbol: '$' },
  { code: 'ARS', name: 'Peso argentino', symbol: '$' },
  { code: 'BRL', name: 'Real brasileño', symbol: 'R$' },
  { code: 'CLP', name: 'Peso chileno', symbol: '$' },
  { code: 'BOB', name: 'Boliviano', symbol: 'Bs.' },
  { code: 'UYU', name: 'Peso uruguayo', symbol: '$U' },
  { code: 'PYG', name: 'Guaraní paraguayo', symbol: '₲' },
  { code: 'GTQ', name: 'Quetzal guatemalteco', symbol: 'Q' },
  { code: 'HNL', name: 'Lempira hondureño', symbol: 'L' },
  { code: 'NIO', name: 'Córdoba nicaragüense', symbol: 'C$' },
  { code: 'CRC', name: 'Colón costarricense', symbol: '₡' },
  { code: 'DOP', name: 'Peso dominicano', symbol: 'RD$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'Libra esterlina', symbol: '£' },
]

export interface UserSettings {
  localCurrency: string
}

export function currencySymbol(code: string): string {
  if (code === 'USD') return '$'
  return SUPPORTED_CURRENCIES.find((c) => c.code === code)?.symbol ?? code
}
