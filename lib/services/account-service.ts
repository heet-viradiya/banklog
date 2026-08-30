import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  onSnapshot,
  where,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import {
  Account,
  CreateAccountInput,
  UpdateAccountInput,
} from "@/types/account"

export const ACCOUNT_ICONS = [
  { id: "landmark", label: "Bank" },
  { id: "wallet", label: "Wallet" },
  { id: "smartphone", label: "UPI / Phone" },
  { id: "coins", label: "Cash / Coins" },
  { id: "piggy-bank", label: "Savings" },
  { id: "credit-card", label: "Card" },
  { id: "building-2", label: "Institution" },
  { id: "circle-dollar-sign", label: "Finance" },
] as const

export const ACCOUNT_COLORS = [
  { id: "#2563eb", name: "Blue" },
  { id: "#059669", name: "Emerald" },
  { id: "#7c3aed", name: "Violet" },
  { id: "#d97706", name: "Amber" },
  { id: "#e11d48", name: "Rose" },
  { id: "#0891b2", name: "Cyan" },
  { id: "#4f46e5", name: "Indigo" },
  { id: "#64748b", name: "Slate" },
] as const

function getAccountsRef(userId: string) {
  return collection(db, "users", userId, "accounts")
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

export function subscribeToAccounts(
  userId: string,
  onData: (accounts: Account[]) => void,
  onError?: (error: Error) => void
) {
  const q = query(getAccountsRef(userId), orderBy("createdAt", "desc"))
  return onSnapshot(
    q,
    (snapshot) => {
      const accounts: Account[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data()
        return {
          id: docSnap.id,
          userId,
          name: data.name ?? "",
          providerName: data.providerName ?? "",
          type: data.type ?? "bank",
          last4: data.last4 ?? "",
          openingBalance: Number(data.openingBalance) || 0,
          currentBalance:
            Number(data.currentBalance ?? data.openingBalance) || 0,
          currency: data.currency ?? "INR",
          icon: data.icon ?? "landmark",
          color: data.color ?? "#2563eb",
          notes: data.notes ?? "",
          isActive: data.isActive !== false,
          createdAt: data.createdAt ?? Date.now(),
          updatedAt: data.updatedAt ?? Date.now(),
        }
      })
      onData(accounts)
    },
    (err) => {
      if (onError) onError(err)
    }
  )
}

export async function getAccounts(userId: string): Promise<Account[]> {
  const q = query(getAccountsRef(userId), orderBy("createdAt", "desc"))
  const snapshot = await getDocs(q)
  return snapshot.docs.map((docSnap) => {
    const data = docSnap.data()
    return {
      id: docSnap.id,
      userId,
      name: data.name ?? "",
      providerName: data.providerName ?? "",
      type: data.type ?? "bank",
      last4: data.last4 ?? "",
      openingBalance: Number(data.openingBalance) || 0,
      currentBalance: Number(data.currentBalance ?? data.openingBalance) || 0,
      currency: data.currency ?? "INR",
      icon: data.icon ?? "landmark",
      color: data.color ?? "#2563eb",
      notes: data.notes ?? "",
      isActive: data.isActive !== false,
      createdAt: data.createdAt ?? Date.now(),
      updatedAt: data.updatedAt ?? Date.now(),
    }
  })
}

export async function createAccount(
  userId: string,
  input: CreateAccountInput
): Promise<string> {
  const now = Date.now()
  const currentBalance =
    input.currentBalance !== undefined
      ? input.currentBalance
      : input.openingBalance

  const payload = sanitizeFirestoreData({
    name: input.name,
    providerName: input.providerName ?? "",
    type: input.type,
    last4: input.last4 ?? "",
    openingBalance: Number(input.openingBalance) || 0,
    currentBalance: Number(currentBalance) || 0,
    currency: input.currency ?? "INR",
    icon: input.icon ?? "landmark",
    color: input.color ?? "#2563eb",
    notes: input.notes ?? "",
    isActive: input.isActive ?? true,
    createdAt: now,
    updatedAt: now,
  })

  const docRef = await addDoc(getAccountsRef(userId), payload)
  return docRef.id
}

export async function updateAccount(
  userId: string,
  accountId: string,
  input: UpdateAccountInput
): Promise<void> {
  const docRef = doc(db, "users", userId, "accounts", accountId)
  const rawData: Record<string, any> = {
    ...input,
    updatedAt: Date.now(),
  }
  if (input.openingBalance !== undefined) {
    rawData.openingBalance = Number(input.openingBalance) || 0
  }
  if (input.currentBalance !== undefined) {
    rawData.currentBalance = Number(input.currentBalance) || 0
  }
  if (input.providerName === undefined && "providerName" in input) {
    rawData.providerName = ""
  }
  if (input.last4 === undefined && "last4" in input) {
    rawData.last4 = ""
  }
  if (input.notes === undefined && "notes" in input) {
    rawData.notes = ""
  }

  const payload = sanitizeFirestoreData(rawData)
  await updateDoc(docRef, payload)
}

export async function adjustAccountBalance(
  userId: string,
  accountId: string,
  newBalance: number
): Promise<void> {
  const docRef = doc(db, "users", userId, "accounts", accountId)
  await updateDoc(docRef, {
    currentBalance: Number(newBalance),
    updatedAt: Date.now(),
  })
}

export async function toggleAccountStatus(
  userId: string,
  accountId: string,
  isActive: boolean
): Promise<void> {
  const docRef = doc(db, "users", userId, "accounts", accountId)
  await updateDoc(docRef, {
    isActive,
    updatedAt: Date.now(),
  })
}

export async function deleteAccount(
  userId: string,
  accountId: string
): Promise<void> {
  const docRef = doc(db, "users", userId, "accounts", accountId)
  await deleteDoc(docRef)
}
