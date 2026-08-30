export type TransactionType = "income" | "expense" | "transfer"

export interface Transaction {
  id: string
  userId: string
  type: TransactionType
  amount: number
  date: number // timestamp in ms
  description: string
  // For Income and Expense:
  accountId?: string
  accountName?: string
  category?: string
  paymentMethod?: string
  // For Transfer:
  fromAccountId?: string
  fromAccountName?: string
  toAccountId?: string
  toAccountName?: string
  createdAt: number
  updatedAt: number
}

export type CreateTransactionInput = {
  type: TransactionType
  amount: number
  date: number
  description: string
  accountId?: string
  category?: string
  paymentMethod?: string
  fromAccountId?: string
  toAccountId?: string
}

export type UpdateTransactionInput = Partial<CreateTransactionInput>

export const DEFAULT_EXPENSE_CATEGORIES = [
  "Food",
  "Groceries",
  "Shopping",
  "Transport",
  "Fuel",
  "Bills",
  "Rent",
  "Education",
  "Healthcare",
  "Entertainment",
  "Travel",
  "Personal",
  "Other",
] as const

export const DEFAULT_INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Business",
  "Interest",
  "Gift",
  "Other",
] as const

export const PAYMENT_METHODS = [
  "UPI",
  "Net Banking",
  "Debit Card",
  "Cash",
  "Other",
] as const
