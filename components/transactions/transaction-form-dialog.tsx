"use client"

import React, { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  createTransaction,
  updateTransactionRecord,
} from "@/lib/services/transaction-service"
import {
  Transaction,
  TransactionType,
  PAYMENT_METHODS,
} from "@/types/transaction"
import { Account } from "@/types/account"
import { Category } from "@/types/category"
import { toast } from "sonner"
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
} from "lucide-react"

interface TransactionFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  accounts: Account[]
  categories?: Category[]
  transactionToEdit?: Transaction | null
  defaultType?: TransactionType
  onSuccess?: () => void
}

export function TransactionFormDialog({
  open,
  onOpenChange,
  userId,
  accounts,
  categories = [],
  transactionToEdit,
  defaultType = "expense",
  onSuccess,
}: TransactionFormDialogProps) {
  const isEditing = Boolean(transactionToEdit)

  const [type, setType] = useState<TransactionType>(defaultType)
  const [amount, setAmount] = useState("")
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0])
  const [description, setDescription] = useState("")
  const [accountId, setAccountId] = useState("")
  const [category, setCategory] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("")
  const [fromAccountId, setFromAccountId] = useState("")
  const [toAccountId, setToAccountId] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const activeAccounts = accounts.filter((a) => a.isActive)
  const activeCategoriesForType = categories.filter(
    (c) => c.isActive && c.type === (type === "transfer" ? "expense" : type)
  )

  useEffect(() => {
    if (transactionToEdit) {
      setType(transactionToEdit.type)
      setAmount(String(transactionToEdit.amount))
      setDate(
        new Date(transactionToEdit.date).toISOString().split("T")[0] ||
          new Date().toISOString().split("T")[0]
      )
      setDescription(transactionToEdit.description)
      setAccountId(transactionToEdit.accountId || "")
      setCategory(transactionToEdit.category || "")
      setPaymentMethod(transactionToEdit.paymentMethod || "")
      setFromAccountId(transactionToEdit.fromAccountId || "")
      setToAccountId(transactionToEdit.toAccountId || "")
    } else {
      setType(defaultType)
      setAmount("")
      setDate(new Date().toISOString().split("T")[0])
      setDescription("")
      setPaymentMethod("")

      const typeCats = categories.filter(
        (c) => c.isActive && c.type === (defaultType === "transfer" ? "expense" : defaultType)
      )
      if (typeCats.length > 0) {
        setCategory(typeCats[0].name)
      } else {
        setCategory(defaultType === "expense" ? "Other" : "Other")
      }

      if (activeAccounts.length > 0) {
        setAccountId(activeAccounts[0].id)
        setFromAccountId(activeAccounts[0].id)
        if (activeAccounts.length > 1) {
          setToAccountId(activeAccounts[1].id)
        } else {
          setToAccountId("")
        }
      }
    }
  }, [transactionToEdit, defaultType, open, accounts, categories])

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType)
    if (!transactionToEdit) {
      const typeCats = categories.filter(
        (c) => c.isActive && c.type === (newType === "transfer" ? "expense" : newType)
      )
      if (typeCats.length > 0) {
        setCategory(typeCats[0].name)
      } else {
        setCategory("Other")
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Please enter a valid amount greater than 0")
      return
    }

    if (!description.trim()) {
      toast.error("Please enter a description")
      return
    }

    if (type === "transfer") {
      if (!fromAccountId) {
        toast.error("Please select a source account")
        return
      }
      if (!toAccountId) {
        toast.error("Please select a destination account")
        return
      }
      if (fromAccountId === toAccountId) {
        toast.error("Source and destination accounts must be different")
        return
      }
    } else {
      if (!accountId) {
        toast.error("Please select an account")
        return
      }
    }

    // Resolve Account Names
    const selectedAcc = accounts.find((a) => a.id === accountId)
    const fromAcc = accounts.find((a) => a.id === fromAccountId)
    const toAcc = accounts.find((a) => a.id === toAccountId)

    const dateTimestamp = new Date(date).getTime() || Date.now()

    setSubmitting(true)
    try {
      if (isEditing && transactionToEdit) {
        await updateTransactionRecord(
          userId,
          transactionToEdit.id,
          transactionToEdit,
          {
            type,
            amount: numAmount,
            date: dateTimestamp,
            description: description.trim(),
            accountId: type !== "transfer" ? accountId : "",
            category: type !== "transfer" ? category : "",
            paymentMethod: type === "expense" ? paymentMethod : "",
            fromAccountId: type === "transfer" ? fromAccountId : "",
            toAccountId: type === "transfer" ? toAccountId : "",
          },
          {
            accountName: selectedAcc?.name,
            fromAccountName: fromAcc?.name,
            toAccountName: toAcc?.name,
          }
        )
        toast.success("Transaction updated successfully")
      } else {
        await createTransaction(
          userId,
          {
            type,
            amount: numAmount,
            date: dateTimestamp,
            description: description.trim(),
            accountId: type !== "transfer" ? accountId : "",
            category: type !== "transfer" ? category : "",
            paymentMethod: type === "expense" ? paymentMethod : "",
            fromAccountId: type === "transfer" ? fromAccountId : "",
            toAccountId: type === "transfer" ? toAccountId : "",
          },
          {
            accountName: selectedAcc?.name,
            fromAccountName: fromAcc?.name,
            toAccountName: toAcc?.name,
          }
        )
        toast.success(
          type === "income"
            ? "Income recorded"
            : type === "expense"
            ? "Expense recorded"
            : "Transfer completed"
        )
      }

      onOpenChange(false)
      if (onSuccess) onSuccess()
    } catch (err: any) {
      toast.error(err.message || "Failed to save transaction")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Transaction" : "Record Transaction"}
          </DialogTitle>
          <DialogDescription>
            {type === "income"
              ? "Add income to increase an account balance."
              : type === "expense"
              ? "Record an expense to decrease an account balance."
              : "Move money between your accounts without affecting net income/expense."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-2">
          {/* Transaction Type Tabs */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleTypeChange("expense")}
              className={`flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-semibold transition-all ${
                type === "expense"
                  ? "border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-2 ring-rose-500/20"
                  : "border-border hover:bg-muted/50 text-muted-foreground"
              }`}
            >
              <ArrowUpRight className="size-4" />
              <span>Expense</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange("income")}
              className={`flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-semibold transition-all ${
                type === "income"
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-2 ring-emerald-500/20"
                  : "border-border hover:bg-muted/50 text-muted-foreground"
              }`}
            >
              <ArrowDownLeft className="size-4" />
              <span>Income</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange("transfer")}
              className={`flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-semibold transition-all ${
                type === "transfer"
                  ? "border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-2 ring-blue-500/20"
                  : "border-border hover:bg-muted/50 text-muted-foreground"
              }`}
            >
              <ArrowLeftRight className="size-4" />
              <span>Transfer</span>
            </button>
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="tx-amount">
                Amount <span className="text-destructive">*</span>
              </Label>
              <Input
                id="tx-amount"
                type="number"
                step="any"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="tx-date">
                Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="tx-desc">
              Description <span className="text-destructive">*</span>
            </Label>
            <Input
              id="tx-desc"
              placeholder={
                type === "income"
                  ? "e.g. Monthly Salary, Freelance project"
                  : type === "expense"
                  ? "e.g. Grocery shopping, Electricity bill"
                  : "e.g. ATM withdrawal, Card payment"
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          {/* Account Selection for Income / Expense */}
          {type !== "transfer" && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="tx-account">
                Account <span className="text-destructive">*</span>
              </Label>
              <select
                id="tx-account"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="flex h-9 w-full rounded-2xl border border-transparent bg-input/50 px-3 py-1 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                required
              >
                <option value="" disabled>
                  Select Account
                </option>
                {activeAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.providerName || acc.type})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Transfer Accounts (From and To) */}
          {type === "transfer" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="tx-from-account">
                  From Account (Source) <span className="text-destructive">*</span>
                </Label>
                <select
                  id="tx-from-account"
                  value={fromAccountId}
                  onChange={(e) => setFromAccountId(e.target.value)}
                  className="flex h-9 w-full rounded-2xl border border-transparent bg-input/50 px-3 py-1 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                  required
                >
                  <option value="" disabled>
                    Source Account
                  </option>
                  {activeAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="tx-to-account">
                  To Account (Destination) <span className="text-destructive">*</span>
                </Label>
                <select
                  id="tx-to-account"
                  value={toAccountId}
                  onChange={(e) => setToAccountId(e.target.value)}
                  className="flex h-9 w-full rounded-2xl border border-transparent bg-input/50 px-3 py-1 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                  required
                >
                  <option value="" disabled>
                    Destination Account
                  </option>
                  {activeAccounts
                    .filter((acc) => acc.id !== fromAccountId)
                    .map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          )}

          {/* Category & Payment Method for Income/Expense */}
          {type !== "transfer" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="tx-category">
                  Category <span className="text-destructive">*</span>
                </Label>
                <select
                  id="tx-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="flex h-9 w-full rounded-2xl border border-transparent bg-input/50 px-3 py-1 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                  required
                >
                  {activeCategoriesForType.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                  {/* Fallback if category from transaction is disabled */}
                  {category &&
                    !activeCategoriesForType.some((c) => c.name === category) && (
                      <option value={category}>{category}</option>
                    )}
                </select>
              </div>

              {type === "expense" && (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="tx-payment-method">Payment Method (Optional)</Label>
                  <select
                    id="tx-payment-method"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="flex h-9 w-full rounded-2xl border border-transparent bg-input/50 px-3 py-1 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                  >
                    <option value="">None</option>
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? "Saving..."
                : isEditing
                ? "Save Changes"
                : type === "transfer"
                ? "Record Transfer"
                : `Save ${type === "income" ? "Income" : "Expense"}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
