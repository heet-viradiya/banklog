export type RecurringFrequency = "daily" | "weekly" | "monthly" | "yearly"

export interface RecurringTransaction {
  id: string
  userId: string
  description: string
  amount: number
  type: "income" | "expense"
  accountId: string
  accountName?: string
  category: string
  frequency: RecurringFrequency
  startDate: number
  endDate?: number | null
  lastProcessedDate?: number | null
  nextDueDate: number
  isActive: boolean
  createdAt: number
  updatedAt: number
}

export type CreateRecurringInput = {
  description: string
  amount: number
  type: "income" | "expense"
  accountId: string
  category: string
  frequency: RecurringFrequency
  startDate: number
  endDate?: number | null
  isActive?: boolean
}

export type UpdateRecurringInput = Partial<CreateRecurringInput>
