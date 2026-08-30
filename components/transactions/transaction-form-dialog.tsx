"use client"

import React, { useState, useEffect, useMemo } from "react"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { DatePicker } from "@/components/ui/date-picker"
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
import { ArrowDownLeft, ArrowUpRight, ArrowLeftRight } from "lucide-react"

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
  const [date, setDate] = useState<Date | undefined>(() => new Date())
  const [description, setDescription] = useState("")
  const [accountId, setAccountId] = useState("")
  const [fromAccountId, setFromAccountId] = useState("")
  const [toAccountId, setToAccountId] = useState("")
  const [category, setCategory] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const activeAccounts = accounts.filter((a) => a.isActive)

  const activeCategoriesForType = categories.filter(
    (c) => c.isActive && c.type === (type === "transfer" ? "expense" : type)
  )

  const accountItems = useMemo(() => {
    return activeAccounts.map((a) => ({
      value: a.id,
      label: `${a.name}${a.providerName ? ` (${a.providerName})` : ""}`,
    }))
  }, [activeAccounts])

  const fromAccountItems = useMemo(() => {
    return activeAccounts.map((a) => ({
      value: a.id,
      label: a.name,
    }))
  }, [activeAccounts])

  const toAccountItems = useMemo(() => {
    return activeAccounts
      .filter((a) => a.id !== fromAccountId)
      .map((a) => ({
        value: a.id,
        label: a.name,
      }))
  }, [activeAccounts, fromAccountId])

  const categoryItems = useMemo(() => {
    const list = activeCategoriesForType.map((c) => ({
      value: c.name,
      label: c.name,
    }))
    if (category && !activeCategoriesForType.some((c) => c.name === category)) {
      list.push({ value: category, label: category })
    }
    return list
  }, [activeCategoriesForType, category])

  const paymentMethodItems = useMemo(() => {
    return [
      { value: "", label: "None" },
      ...PAYMENT_METHODS.map((pm) => ({ value: pm, label: pm })),
    ]
  }, [])

  useEffect(() => {
    if (transactionToEdit) {
      setType(transactionToEdit.type)
      setAmount(String(transactionToEdit.amount))
      setDate(new Date(transactionToEdit.date))
      setDescription(transactionToEdit.description)
      setAccountId(transactionToEdit.accountId || "")
      setFromAccountId(transactionToEdit.fromAccountId || "")
      setToAccountId(transactionToEdit.toAccountId || "")
      setCategory(transactionToEdit.category || "")
      setPaymentMethod(transactionToEdit.paymentMethod || "")
    } else {
      setType(defaultType)
      setAmount("")
      setDate(new Date())
      setDescription("")
      setPaymentMethod("")

      if (activeAccounts.length > 0) {
        setAccountId(activeAccounts[0].id)
        setFromAccountId(activeAccounts[0].id)
        if (activeAccounts.length > 1) {
          setToAccountId(activeAccounts[1].id)
        } else {
          setToAccountId(activeAccounts[0].id)
        }
      }

      const defaultCats = categories.filter(
        (c) =>
          c.isActive &&
          c.type === (defaultType === "transfer" ? "expense" : defaultType)
      )
      if (defaultCats.length > 0) {
        setCategory(defaultCats[0].name)
      } else {
        setCategory(defaultType === "income" ? "Salary" : "Other")
      }
    }
  }, [transactionToEdit, defaultType, open])

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType)
    const matchingCats = categories.filter(
      (c) =>
        c.isActive && c.type === (newType === "transfer" ? "expense" : newType)
    )
    if (matchingCats.length > 0) {
      setCategory(matchingCats[0].name)
    } else {
      setCategory(newType === "income" ? "Salary" : "Other")
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Please enter a valid positive transaction amount")
      return
    }

    if (!description.trim()) {
      toast.error("Please enter a description for the transaction")
      return
    }

    if (type === "transfer") {
      if (!fromAccountId || !toAccountId) {
        toast.error("Please select both source and destination accounts")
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

    const dateTimestamp = date ? date.getTime() : Date.now()
    if (isNaN(dateTimestamp)) {
      toast.error("Please select a valid transaction date")
      return
    }

    const selectedAcc = accounts.find((a) => a.id === accountId)
    const fromAcc = accounts.find((a) => a.id === fromAccountId)
    const toAcc = accounts.find((a) => a.id === toAccountId)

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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Transaction" : "Record Transaction"}
          </DialogTitle>
          <DialogDescription>
            {type === "income"
              ? "Add income to increase an account balance."
              : type === "expense"
                ? "Record an expense to decrease an account balance."
                : "Move money between your accounts."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-2">
          {/* Transaction Type Tabs */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleTypeChange("expense")}
              className={`flex items-center justify-center gap-1.5 border p-2 text-xs font-semibold transition-all ${
                type === "expense"
                  ? "border-rose-500 bg-rose-500/10 text-rose-600 ring-1 ring-rose-500 dark:text-rose-400"
                  : "border-border text-muted-foreground hover:bg-muted/50"
              }`}
            >
              <ArrowUpRight className="size-3.5" />
              <span>Expense</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange("income")}
              className={`flex items-center justify-center gap-1.5 border p-2 text-xs font-semibold transition-all ${
                type === "income"
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500 dark:text-emerald-400"
                  : "border-border text-muted-foreground hover:bg-muted/50"
              }`}
            >
              <ArrowDownLeft className="size-3.5" />
              <span>Income</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange("transfer")}
              className={`flex items-center justify-center gap-1.5 border p-2 text-xs font-semibold transition-all ${
                type === "transfer"
                  ? "border-blue-500 bg-blue-500/10 text-blue-600 ring-1 ring-blue-500 dark:text-blue-400"
                  : "border-border text-muted-foreground hover:bg-muted/50"
              }`}
            >
              <ArrowLeftRight className="size-3.5" />
              <span>Transfer</span>
            </button>
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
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
            <div className="flex flex-col gap-1.5">
              <Label>
                Date <span className="text-destructive">*</span>
              </Label>
              <DatePicker
                date={date}
                onDateChange={(d) => setDate(d)}
                placeholder="Select date"
              />
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1.5">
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
            <div className="flex flex-col gap-1.5">
              <Label>
                Account <span className="text-destructive">*</span>
              </Label>
              <Select
                items={accountItems}
                value={accountId}
                onValueChange={(val) => setAccountId(val ?? "")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Account">
                    {(val) => {
                      const a = activeAccounts.find((x) => x.id === val)
                      return a
                        ? `${a.name}${a.providerName ? ` (${a.providerName})` : ""}`
                        : val || "Select Account"
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {accountItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Transfer Accounts (From and To) */}
          {type === "transfer" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>
                  From Account (Source){" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Select
                  items={fromAccountItems}
                  value={fromAccountId}
                  onValueChange={(val) => setFromAccountId(val ?? "")}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Source Account">
                      {(val) => {
                        const a = activeAccounts.find((x) => x.id === val)
                        return a ? a.name : val || "Source Account"
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {fromAccountItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>
                  To Account (Destination){" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Select
                  items={toAccountItems}
                  value={toAccountId}
                  onValueChange={(val) => setToAccountId(val ?? "")}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Destination Account">
                      {(val) => {
                        const a = activeAccounts.find((x) => x.id === val)
                        return a ? a.name : val || "Destination Account"
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {toAccountItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Category & Payment Method for Income/Expense */}
          {type !== "transfer" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>
                  Category <span className="text-destructive">*</span>
                </Label>
                <Select
                  items={categoryItems}
                  value={category}
                  onValueChange={(val) => setCategory(val ?? "")}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select Category">
                      {(val) => val || "Select Category"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {categoryItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {type === "expense" && (
                <div className="flex flex-col gap-1.5">
                  <Label>Payment Method</Label>
                  <Select
                    items={paymentMethodItems}
                    value={paymentMethod}
                    onValueChange={(val) => setPaymentMethod(val ?? "")}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select Method">
                        {(val) => val || "None"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {paymentMethodItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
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
