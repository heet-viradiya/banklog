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
  runTransaction,
  writeBatch,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import {
  Transaction,
  CreateTransactionInput,
  UpdateTransactionInput,
} from "@/types/transaction"

function getTransactionsRef(userId: string) {
  return collection(db, "users", userId, "transactions")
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

export function subscribeToTransactions(
  userId: string,
  onData: (transactions: Transaction[]) => void,
  onError?: (error: Error) => void
) {
  const q = query(getTransactionsRef(userId), orderBy("date", "desc"))
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Transaction[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data()
        return {
          id: docSnap.id,
          userId,
          type: data.type ?? "expense",
          amount: Number(data.amount) || 0,
          date: Number(data.date) || Date.now(),
          description: data.description ?? "",
          accountId: data.accountId ?? "",
          accountName: data.accountName ?? "",
          category: data.category ?? "",
          paymentMethod: data.paymentMethod ?? "",
          fromAccountId: data.fromAccountId ?? "",
          fromAccountName: data.fromAccountName ?? "",
          toAccountId: data.toAccountId ?? "",
          toAccountName: data.toAccountName ?? "",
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

export async function createTransaction(
  userId: string,
  input: CreateTransactionInput,
  accountNames?: {
    accountName?: string
    fromAccountName?: string
    toAccountName?: string
  }
): Promise<string> {
  const now = Date.now()
  const amount = Math.abs(Number(input.amount))

  const payload = sanitizeFirestoreData({
    type: input.type,
    amount,
    date: Number(input.date) || now,
    description: input.description.trim(),
    accountId: input.accountId ?? "",
    accountName: accountNames?.accountName ?? "",
    category: input.category ?? "",
    paymentMethod: input.paymentMethod ?? "",
    fromAccountId: input.fromAccountId ?? "",
    fromAccountName: accountNames?.fromAccountName ?? "",
    toAccountId: input.toAccountId ?? "",
    toAccountName: accountNames?.toAccountName ?? "",
    createdAt: now,
    updatedAt: now,
  })

  // All reads MUST execute before all writes in Firestore transactions
  await runTransaction(db, async (t) => {
    // 1. ALL READS FIRST
    let accSnap: any = null
    let fromSnap: any = null
    let toSnap: any = null

    if (
      (input.type === "income" || input.type === "expense") &&
      input.accountId
    ) {
      const accRef = doc(db, "users", userId, "accounts", input.accountId)
      accSnap = await t.get(accRef)
    } else if (input.type === "transfer") {
      if (input.fromAccountId) {
        const fromRef = doc(
          db,
          "users",
          userId,
          "accounts",
          input.fromAccountId
        )
        fromSnap = await t.get(fromRef)
      }
      if (input.toAccountId) {
        const toRef = doc(db, "users", userId, "accounts", input.toAccountId)
        toSnap = await t.get(toRef)
      }
    }

    // 2. ALL WRITES AFTER
    if (input.type === "income" && input.accountId && accSnap?.exists()) {
      payload.accountName =
        accountNames?.accountName || accSnap.data().name || ""
      const accRef = doc(db, "users", userId, "accounts", input.accountId)
      const cur =
        Number(
          accSnap.data().currentBalance ?? accSnap.data().openingBalance
        ) || 0
      t.update(accRef, { currentBalance: cur + amount, updatedAt: now })
    } else if (
      input.type === "expense" &&
      input.accountId &&
      accSnap?.exists()
    ) {
      payload.accountName =
        accountNames?.accountName || accSnap.data().name || ""
      const accRef = doc(db, "users", userId, "accounts", input.accountId)
      const cur =
        Number(
          accSnap.data().currentBalance ?? accSnap.data().openingBalance
        ) || 0
      t.update(accRef, { currentBalance: cur - amount, updatedAt: now })
    } else if (input.type === "transfer") {
      if (input.fromAccountId && fromSnap?.exists()) {
        payload.fromAccountName =
          accountNames?.fromAccountName || fromSnap.data().name || ""
        const fromRef = doc(
          db,
          "users",
          userId,
          "accounts",
          input.fromAccountId
        )
        const cur =
          Number(
            fromSnap.data().currentBalance ?? fromSnap.data().openingBalance
          ) || 0
        t.update(fromRef, { currentBalance: cur - amount, updatedAt: now })
      }
      if (input.toAccountId && toSnap?.exists()) {
        payload.toAccountName =
          accountNames?.toAccountName || toSnap.data().name || ""
        const toRef = doc(db, "users", userId, "accounts", input.toAccountId)
        const cur =
          Number(
            toSnap.data().currentBalance ?? toSnap.data().openingBalance
          ) || 0
        t.update(toRef, { currentBalance: cur + amount, updatedAt: now })
      }
    }

    const newDocRef = doc(getTransactionsRef(userId))
    t.set(newDocRef, payload)
  })

  return "created"
}

export async function updateTransactionRecord(
  userId: string,
  transactionId: string,
  oldTx: Transaction,
  newInput: UpdateTransactionInput,
  accountNames?: {
    accountName?: string
    fromAccountName?: string
    toAccountName?: string
  }
): Promise<void> {
  const now = Date.now()
  const newType = newInput.type ?? oldTx.type
  const newAmount = Math.abs(
    Number(newInput.amount !== undefined ? newInput.amount : oldTx.amount)
  )
  const newDate = Number(
    newInput.date !== undefined ? newInput.date : oldTx.date
  )
  const newDescription = (
    newInput.description !== undefined
      ? newInput.description
      : oldTx.description
  ).trim()
  const newAccountId =
    newInput.accountId !== undefined ? newInput.accountId : oldTx.accountId
  const newCategory =
    newInput.category !== undefined ? newInput.category : oldTx.category
  const newPaymentMethod =
    newInput.paymentMethod !== undefined
      ? newInput.paymentMethod
      : oldTx.paymentMethod
  const newFromAccountId =
    newInput.fromAccountId !== undefined
      ? newInput.fromAccountId
      : oldTx.fromAccountId
  const newToAccountId =
    newInput.toAccountId !== undefined
      ? newInput.toAccountId
      : oldTx.toAccountId

  const txRef = doc(db, "users", userId, "transactions", transactionId)

  await runTransaction(db, async (t) => {
    // Collect all unique account IDs involved
    const accountIdsToFetch = new Set<string>()
    if (oldTx.type === "income" || oldTx.type === "expense") {
      if (oldTx.accountId) accountIdsToFetch.add(oldTx.accountId)
    } else if (oldTx.type === "transfer") {
      if (oldTx.fromAccountId) accountIdsToFetch.add(oldTx.fromAccountId)
      if (oldTx.toAccountId) accountIdsToFetch.add(oldTx.toAccountId)
    }

    if (newType === "income" || newType === "expense") {
      if (newAccountId) accountIdsToFetch.add(newAccountId)
    } else if (newType === "transfer") {
      if (newFromAccountId) accountIdsToFetch.add(newFromAccountId)
      if (newToAccountId) accountIdsToFetch.add(newToAccountId)
    }

    // 1. ALL READS FIRST
    const accountBalances = new Map<string, number>()
    const accountSnaps = new Map<string, any>()

    for (const accId of accountIdsToFetch) {
      const accRef = doc(db, "users", userId, "accounts", accId)
      const snap = await t.get(accRef)
      if (snap.exists()) {
        const cur =
          Number(snap.data().currentBalance ?? snap.data().openingBalance) || 0
        accountBalances.set(accId, cur)
        accountSnaps.set(accId, snap)
      }
    }

    // 2. COMPUTE DELTAS
    // Revert old transaction effects
    if (
      oldTx.type === "income" &&
      oldTx.accountId &&
      accountBalances.has(oldTx.accountId)
    ) {
      accountBalances.set(
        oldTx.accountId,
        accountBalances.get(oldTx.accountId)! - oldTx.amount
      )
    } else if (
      oldTx.type === "expense" &&
      oldTx.accountId &&
      accountBalances.has(oldTx.accountId)
    ) {
      accountBalances.set(
        oldTx.accountId,
        accountBalances.get(oldTx.accountId)! + oldTx.amount
      )
    } else if (oldTx.type === "transfer") {
      if (oldTx.fromAccountId && accountBalances.has(oldTx.fromAccountId)) {
        accountBalances.set(
          oldTx.fromAccountId,
          accountBalances.get(oldTx.fromAccountId)! + oldTx.amount
        )
      }
      if (oldTx.toAccountId && accountBalances.has(oldTx.toAccountId)) {
        accountBalances.set(
          oldTx.toAccountId,
          accountBalances.get(oldTx.toAccountId)! - oldTx.amount
        )
      }
    }

    // Apply new transaction effects
    if (
      newType === "income" &&
      newAccountId &&
      accountBalances.has(newAccountId)
    ) {
      accountBalances.set(
        newAccountId,
        accountBalances.get(newAccountId)! + newAmount
      )
    } else if (
      newType === "expense" &&
      newAccountId &&
      accountBalances.has(newAccountId)
    ) {
      accountBalances.set(
        newAccountId,
        accountBalances.get(newAccountId)! - newAmount
      )
    } else if (newType === "transfer") {
      if (newFromAccountId && accountBalances.has(newFromAccountId)) {
        accountBalances.set(
          newFromAccountId,
          accountBalances.get(newFromAccountId)! - newAmount
        )
      }
      if (newToAccountId && accountBalances.has(newToAccountId)) {
        accountBalances.set(
          newToAccountId,
          accountBalances.get(newToAccountId)! + newAmount
        )
      }
    }

    // 3. ALL WRITES AFTER
    for (const [accId, newBal] of accountBalances.entries()) {
      const accRef = doc(db, "users", userId, "accounts", accId)
      t.update(accRef, { currentBalance: newBal, updatedAt: now })
    }

    const resolvedAccName =
      accountNames?.accountName ||
      (newAccountId && accountSnaps.get(newAccountId)?.data()?.name) ||
      oldTx.accountName ||
      ""
    const resolvedFromName =
      accountNames?.fromAccountName ||
      (newFromAccountId && accountSnaps.get(newFromAccountId)?.data()?.name) ||
      oldTx.fromAccountName ||
      ""
    const resolvedToName =
      accountNames?.toAccountName ||
      (newToAccountId && accountSnaps.get(newToAccountId)?.data()?.name) ||
      oldTx.toAccountName ||
      ""

    const updatedPayload = sanitizeFirestoreData({
      type: newType,
      amount: newAmount,
      date: newDate,
      description: newDescription,
      accountId: newAccountId ?? "",
      accountName: resolvedAccName,
      category: newCategory ?? "",
      paymentMethod: newPaymentMethod ?? "",
      fromAccountId: newFromAccountId ?? "",
      fromAccountName: resolvedFromName,
      toAccountId: newToAccountId ?? "",
      toAccountName: resolvedToName,
      updatedAt: now,
    })

    t.update(txRef, updatedPayload)
  })
}

export async function deleteTransactionRecord(
  userId: string,
  tx: Transaction
): Promise<void> {
  const now = Date.now()
  const txRef = doc(db, "users", userId, "transactions", tx.id)

  await runTransaction(db, async (t) => {
    // 1. ALL READS FIRST
    let accSnap: any = null
    let fromSnap: any = null
    let toSnap: any = null

    if ((tx.type === "income" || tx.type === "expense") && tx.accountId) {
      const accRef = doc(db, "users", userId, "accounts", tx.accountId)
      accSnap = await t.get(accRef)
    } else if (tx.type === "transfer") {
      if (tx.fromAccountId) {
        const fromRef = doc(db, "users", userId, "accounts", tx.fromAccountId)
        fromSnap = await t.get(fromRef)
      }
      if (tx.toAccountId) {
        const toRef = doc(db, "users", userId, "accounts", tx.toAccountId)
        toSnap = await t.get(toRef)
      }
    }

    // 2. ALL WRITES AFTER
    if (tx.type === "income" && tx.accountId && accSnap?.exists()) {
      const accRef = doc(db, "users", userId, "accounts", tx.accountId)
      const cur =
        Number(
          accSnap.data().currentBalance ?? accSnap.data().openingBalance
        ) || 0
      t.update(accRef, { currentBalance: cur - tx.amount, updatedAt: now })
    } else if (tx.type === "expense" && tx.accountId && accSnap?.exists()) {
      const accRef = doc(db, "users", userId, "accounts", tx.accountId)
      const cur =
        Number(
          accSnap.data().currentBalance ?? accSnap.data().openingBalance
        ) || 0
      t.update(accRef, { currentBalance: cur + tx.amount, updatedAt: now })
    } else if (tx.type === "transfer") {
      if (tx.fromAccountId && fromSnap?.exists()) {
        const fromRef = doc(db, "users", userId, "accounts", tx.fromAccountId)
        const cur =
          Number(
            fromSnap.data().currentBalance ?? fromSnap.data().openingBalance
          ) || 0
        t.update(fromRef, { currentBalance: cur + tx.amount, updatedAt: now })
      }
      if (tx.toAccountId && toSnap?.exists()) {
        const toRef = doc(db, "users", userId, "accounts", tx.toAccountId)
        const cur =
          Number(
            toSnap.data().currentBalance ?? toSnap.data().openingBalance
          ) || 0
        t.update(toRef, { currentBalance: cur - tx.amount, updatedAt: now })
      }
    }

    t.delete(txRef)
  })
}

export async function bulkDeleteTransactions(
  userId: string,
  txs: Transaction[]
): Promise<void> {
  if (txs.length === 0) return

  const now = Date.now()

  await runTransaction(db, async (t) => {
    // 1. ALL READS FIRST: gather unique account IDs
    const accountIdsToFetch = new Set<string>()
    txs.forEach((tx) => {
      if ((tx.type === "income" || tx.type === "expense") && tx.accountId) {
        accountIdsToFetch.add(tx.accountId)
      } else if (tx.type === "transfer") {
        if (tx.fromAccountId) accountIdsToFetch.add(tx.fromAccountId)
        if (tx.toAccountId) accountIdsToFetch.add(tx.toAccountId)
      }
    })

    const accountBalances = new Map<string, number>()
    for (const accId of accountIdsToFetch) {
      const accRef = doc(db, "users", userId, "accounts", accId)
      const snap = await t.get(accRef)
      if (snap.exists()) {
        const cur =
          Number(snap.data().currentBalance ?? snap.data().openingBalance) || 0
        accountBalances.set(accId, cur)
      }
    }

    // 2. COMPUTE DELTAS
    txs.forEach((tx) => {
      if (
        tx.type === "income" &&
        tx.accountId &&
        accountBalances.has(tx.accountId)
      ) {
        accountBalances.set(
          tx.accountId,
          accountBalances.get(tx.accountId)! - tx.amount
        )
      } else if (
        tx.type === "expense" &&
        tx.accountId &&
        accountBalances.has(tx.accountId)
      ) {
        accountBalances.set(
          tx.accountId,
          accountBalances.get(tx.accountId)! + tx.amount
        )
      } else if (tx.type === "transfer") {
        if (tx.fromAccountId && accountBalances.has(tx.fromAccountId)) {
          accountBalances.set(
            tx.fromAccountId,
            accountBalances.get(tx.fromAccountId)! + tx.amount
          )
        }
        if (tx.toAccountId && accountBalances.has(tx.toAccountId)) {
          accountBalances.set(
            tx.toAccountId,
            accountBalances.get(tx.toAccountId)! - tx.amount
          )
        }
      }
    })

    // 3. ALL WRITES
    for (const [accId, newBal] of accountBalances.entries()) {
      const accRef = doc(db, "users", userId, "accounts", accId)
      t.update(accRef, { currentBalance: newBal, updatedAt: now })
    }

    for (const tx of txs) {
      const txRef = doc(db, "users", userId, "transactions", tx.id)
      t.delete(txRef)
    }
  })
}

export async function bulkUpdateCategory(
  userId: string,
  transactionIds: string[],
  newCategory: string
): Promise<void> {
  if (transactionIds.length === 0) return

  const batch = writeBatch(db)
  const now = Date.now()

  transactionIds.forEach((id) => {
    const txRef = doc(db, "users", userId, "transactions", id)
    batch.update(txRef, {
      category: newCategory,
      updatedAt: now,
    })
  })

  await batch.commit()
}
