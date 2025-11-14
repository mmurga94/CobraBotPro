export interface Debtor {
  debtor_id: number
  name: string
  phone?: string
  total_debt: number
}

export interface CreateDebtorDto {
  name: string
  phone?: string
}
