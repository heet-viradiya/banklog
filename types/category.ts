export type CategoryType = "expense" | "income"

export interface Category {
  id: string
  userId: string
  name: string
  type: CategoryType
  isDefault: boolean
  isActive: boolean
  createdAt: number
  updatedAt: number
}

export type CreateCategoryInput = {
  name: string
  type: CategoryType
  isActive?: boolean
}

export type UpdateCategoryInput = {
  name?: string
  isActive?: boolean
}

export const INITIAL_EXPENSE_CATEGORIES = [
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

export const INITIAL_INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Business",
  "Interest",
  "Gift",
  "Other",
] as const
