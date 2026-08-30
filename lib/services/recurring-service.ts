import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  onSnapshot,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import {
  RecurringTransaction,
  CreateRecurringInput,
  UpdateRecurringInput,
  RecurringFrequency,
} from "@/types/recurring"
import { createTransaction } from "@/lib/services/transaction-service"

function getRecurringRef(userId: string) {
  return collection(db, "users", userId, "recurring")
}

function sanitizeFirestoreData<T extends Record<string, any>>(
  obj: T
): Record<string, any> {
  const clean: Record<string, any> = {}
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      clean[key] = value
    }
  }
  return clean
}

export function calculateNextDueDate(
  fromTimestamp: number,
  frequency: RecurringFrequency
): number {
  const date = new Date(fromTimestamp)
  switch (frequency) {
    case "daily":
      date.setDate(date.getDate() + 1)
      break
    case "weekly":
      date.setDate(date.getDate() + 7)
      break
    case "monthly":
      date.setMonth(date.getMonth() + 1)
      break
    case "yearly":
      date.setFullYear(date.getFullYear() + 1)
      break
  }
  return date.getTime()
}

export function subscribeToRecurring(
  userId: string,
  onData: (recurring: RecurringTransaction[]) => void,
  onError?: (error: Error) => void
) {
  const q = query(getRecurringRef(userId), orderBy("createdAt", "desc"))
  return onSnapshot(
    q,
    (snapshot) => {
      const list: RecurringTransaction[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data()
        return {
          id: docSnap.id,
          userId,
          description: data.description ?? "",
          amount: Number(data.amount) || 0,
          type: data.type ?? "expense",
          accountId: data.accountId ?? "",
          accountName: data.accountName ?? "",
          category: data.category ?? "",
          frequency: data.frequency ?? "monthly",
          startDate: Number(data.startDate) || Date.now(),
          endDate: data.endDate ? Number(data.endDate) : null,
          lastProcessedDate: data.lastProcessedDate
            ? Number(data.lastProcessedDate)
            : null,
          nextDueDate:
            Number(data.nextDueDate) || Number(data.startDate) || Date.now(),
          isActive: data.isActive !== false,
          createdAt: Number(data.createdAt) || Date.now(),
          updatedAt: Number(data.updatedAt) || Date.now(),
        }
      })
      onData(list)
    },
    (err) => {
      if (onError) onError(err)
    }
  )
}

export async function createRecurring(
  userId: string,
  input: CreateRecurringInput,
  accountName?: string
): Promise<string> {
  const now = Date.now()
  const amount = Math.abs(Number(input.amount))
  const startDate = Number(input.startDate) || now

  const payload = sanitizeFirestoreData({
    description: input.description.trim(),
    amount,
    type: input.type,
    accountId: input.accountId,
    accountName: accountName ?? "",
    category: input.category,
    frequency: input.frequency,
    startDate,
    endDate: input.endDate ? Number(input.endDate) : null,
    lastProcessedDate: null,
    nextDueDate: startDate,
    isActive: input.isActive ?? true,
    createdAt: now,
    updatedAt: now,
  })

  const docRef = await addDoc(getRecurringRef(userId), payload)
  return docRef.id
}

export async function updateRecurring(
  userId: string,
  recurringId: string,
  input: UpdateRecurringInput,
  accountName?: string
): Promise<void> {
  const docRef = doc(db, "users", userId, "recurring", recurringId)
  const rawData: Record<string, any> = {
    ...input,
    ...(accountName ? { accountName } : {}),
    updatedAt: Date.now(),
  }
  if (input.amount !== undefined) {
    rawData.amount = Math.abs(Number(input.amount))
  }
  if (input.description !== undefined) {
    rawData.description = input.description.trim()
  }

  const payload = sanitizeFirestoreData(rawData)
  await updateDoc(docRef, payload)
}

export async function toggleRecurringStatus(
  userId: string,
  recurringId: string,
  isActive: boolean
): Promise<void> {
  const docRef = doc(db, "users", userId, "recurring", recurringId)
  await updateDoc(docRef, {
    isActive,
    updatedAt: Date.now(),
  })
}

export async function deleteRecurring(
  userId: string,
  recurringId: string
): Promise<void> {
  const docRef = doc(db, "users", userId, "recurring", recurringId)
  await deleteDoc(docRef)
}

export async function processRecurringNow(
  userId: string,
  recurring: RecurringTransaction
): Promise<void> {
  const now = Date.now()

  // 1. Create a real transaction record
  await createTransaction(
    userId,
    {
      type: recurring.type,
      amount: recurring.amount,
      date: now,
      description: `${recurring.description} (Recurring)`,
      accountId: recurring.accountId,
      category: recurring.category,
    },
    {
      accountName: recurring.accountName,
    }
  )

  // 2. Advance the recurring schedule
  const nextDueDate = calculateNextDueDate(now, recurring.frequency)
  const isPastEnd = recurring.endDate && nextDueDate > recurring.endDate

  const docRef = doc(db, "users", userId, "recurring", recurring.id)
  await updateDoc(docRef, {
    lastProcessedDate: now,
    nextDueDate,
    ...(isPastEnd ? { isActive: false } : {}),
    updatedAt: now,
  })
}
