export type AccountType = "bank" | "cash" | "upi_wallet"

export interface Account {
  id: string
  userId: string
  name: string
  providerName?: string
  type: AccountType
  last4?: string
  openingBalance: number
  currentBalance: number
  currency: string
  icon: string
  color: string
  notes?: string
  isActive: boolean
  createdAt: number
  updatedAt: number
}

export type CreateAccountInput = Omit<
  Account,
  "id" | "userId" | "currentBalance" | "createdAt" | "updatedAt"
> & {
  currentBalance?: number
}

export type UpdateAccountInput = Partial<
  Omit<Account, "id" | "userId" | "createdAt" | "updatedAt">
>
