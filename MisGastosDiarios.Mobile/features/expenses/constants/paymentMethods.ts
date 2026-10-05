import { IoniconName } from './categoryIcons'
import { PaymentMethodType } from '../types'

export const PAYMENT_METHOD_ICONS: Record<PaymentMethodType, IoniconName> = {
  Cash: 'cash-outline',
  CreditCard: 'card-outline',
  DebitCard: 'card-outline',
  Card: 'card-outline',
  Account: 'business-outline',
  Wallet: 'phone-portrait-outline',
}

export const PAYMENT_METHOD_TYPE_LABELS: Record<PaymentMethodType, string> = {
  Cash: 'Efectivo',
  CreditCard: 'Tarjeta de crédito',
  DebitCard: 'Tarjeta de débito',
  Card: 'Tarjeta',
  Account: 'Cuenta bancaria',
  Wallet: 'Billetera (Yape, Plin)',
}

/** Orden en que se ofrecen al crear o editar un medio de pago. */
export const PAYMENT_METHOD_TYPES: PaymentMethodType[] = ['CreditCard', 'DebitCard', 'Card', 'Wallet', 'Account', 'Cash']
