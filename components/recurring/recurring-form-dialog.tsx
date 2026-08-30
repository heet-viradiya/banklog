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
import { Switch } from "@/components/ui/switch"
import {
  createRecurring,
  updateRecurring,
} from "@/lib/services/recurring-service"
import {
  RecurringTransaction,
  RecurringFrequency,
} from "@/types/recurring"
import { Account } from "@/types/account"
import { Category } from "@/types/category"
import { toast } from "sonner"
import { ArrowDownLeft, ArrowUpRight, Repeat } from "lucide-react"

interface RecurringFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  accounts: Account[]
  categories: Category[]
  recurringToEdit?: RecurringTransaction | null
  defaultType?: "income" | "expense"
  onSuccess?: () => void
}

const FREQUENCIES: { id: RecurringFrequency; label: string }[] = [
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
  { id: "yearly", label: "Yearly" },
]

export function RecurringFormDialog({
  open,
  onOpenChange,
  userId,
  accounts,
  categories,
  recurringToEdit,
  defaultType = "expense",
  onSuccess,
}: RecurringFormDialogProps) {
  const isEditing = Boolean(recurringToEdit)

  const [description, setDescription] = useState("")
  const [amount, setAmount] = useState("")
  const [type, setType] = useState<"income" | "expense">(defaultType)
  const [accountId, setAccountId] = useState("")
  const [category, setCategory] = useState("")
  const [frequency, setFrequency] = useState<RecurringFrequency>("monthly")
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split("T")[0])
  const [endDate, setEndDate] = useState("")
  const [hasEndDate, setHasEndDate] = useState(false)
  const [isActive, setIsActive] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const activeAccounts = accounts.filter((a) => a.isActive)
  const filteredCategories = categories.filter((c) => c.isActive && c.type === type)

  useEffect(() => {
    if (recurringToEdit) {
      setDescription(recurringToEdit.description)
      setAmount(String(recurringToEdit.amount))
      setType(recurringToEdit.type)
      setAccountId(recurringToEdit.accountId)
      setCategory(recurringToEdit.category)
      setFrequency(recurringToEdit.frequency)
      setStartDate(
        new Date(recurringToEdit.startDate).toISOString().split("T")[0] ||
          new Date().toISOString().split("T")[0]
      )
      if (recurringToEdit.endDate) {
        setEndDate(new Date(recurringToEdit.endDate).toISOString().split("T")[0])
        setHasEndDate(true)
      } else {
        setEndDate("")
        setHasEndDate(false)
      }
      setIsActive(recurringToEdit.isActive)
    } else {
      setDescription("")
      setAmount("")
      setType(defaultType)
      setFrequency("monthly")
      setStartDate(new Date().toISOString().split("T")[0])
      setEndDate("")
      setHasEndDate(false)
      setIsActive(true)

      if (activeAccounts.length > 0) {
        setAccountId(activeAccounts[0].id)
      }
    }
  }, [recurringToEdit, defaultType, open, accounts])

  useEffect(() => {
    if (!recurringToEdit && filteredCategories.length > 0) {
      setCategory(filteredCategories[0].name)
    }
  }, [type, categories])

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

    if (!accountId) {
      toast.error("Please select an account")
      return
    }

    const startTimestamp = new Date(startDate).getTime() || Date.now()
    const endTimestamp = hasEndDate && endDate ? new Date(endDate).getTime() : null

    if (endTimestamp && endTimestamp <= startTimestamp) {
      toast.error("End date must be after start date")
      return
    }

    const selectedAcc = accounts.find((a) => a.id === accountId)

    setSubmitting(true)
    try {
      if (isEditing && recurringToEdit) {
        await updateRecurring(
          userId,
          recurringToEdit.id,
          {
            description: description.trim(),
            amount: numAmount,
            type,
            accountId,
            category,
            frequency,
            startDate: startTimestamp,
            endDate: endTimestamp,
            isActive,
          },
          selectedAcc?.name
        )
        toast.success("Recurring transaction updated")
      } else {
        await createRecurring(
          userId,
          {
            description: description.trim(),
            amount: numAmount,
            type,
            accountId,
            category,
            frequency,
            startDate: startTimestamp,
            endDate: endTimestamp,
            isActive,
          },
          selectedAcc?.name
        )
        toast.success("Recurring transaction scheduled")
      }

      onOpenChange(false)
      if (onSuccess) onSuccess()
    } catch (err: any) {
      toast.error(err.message || "Failed to save recurring schedule")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Repeat className="size-5 text-primary" />
            <DialogTitle>
              {isEditing ? "Edit Recurring Transaction" : "New Recurring Schedule"}
            </DialogTitle>
          </div>
          <DialogDescription>
            Automate repeating transactions like salary, rent, bills, or subscriptions.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-2">
          {/* Income vs Expense Tabs */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setType("expense")}
              className={`flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-semibold transition-all ${
                type === "expense"
                  ? "border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-2 ring-rose-500/20"
                  : "border-border hover:bg-muted/50 text-muted-foreground"
              }`}
            >
              <ArrowUpRight className="size-4" />
              <span>Recurring Expense</span>
            </button>
            <button
              type="button"
              onClick={() => setType("income")}
              className={`flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-semibold transition-all ${
                type === "income"
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-2 ring-emerald-500/20"
                  : "border-border hover:bg-muted/50 text-muted-foreground"
              }`}
            >
              <ArrowDownLeft className="size-4" />
              <span>Recurring Income</span>
            </button>
          </div>

          {/* Description & Amount */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="rec-desc">
              Description <span className="text-destructive">*</span>
            </Label>
            <Input
              id="rec-desc"
              placeholder={
                type === "expense"
                  ? "e.g. Monthly Rent, Netflix Subscription"
                  : "e.g. Monthly Salary, Freelance Retainer"
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="rec-amount">
                Amount <span className="text-destructive">*</span>
              </Label>
              <Input
                id="rec-amount"
                type="number"
                step="any"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="rec-freq">Frequency</Label>
              <select
                id="rec-freq"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
                className="flex h-9 w-full rounded-2xl border border-transparent bg-input/50 px-3 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
              >
                {FREQUENCIES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Account & Category */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="rec-account">
                Account <span className="text-destructive">*</span>
              </Label>
              <select
                id="rec-account"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="flex h-9 w-full rounded-2xl border border-transparent bg-input/50 px-3 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                required
              >
                <option value="" disabled>
                  Select Account
                </option>
                {activeAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="rec-category">Category</Label>
              <select
                id="rec-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex h-9 w-full rounded-2xl border border-transparent bg-input/50 px-3 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                required
              >
                {filteredCategories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Start Date & Optional End Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="rec-start-date">Start Date</Label>
              <Input
                id="rec-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="rec-end-date">End Date (Optional)</Label>
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasEndDate}
                    onChange={(e) => setHasEndDate(e.target.checked)}
                    className="rounded text-primary"
                  />
                  <span>Enable</span>
                </label>
              </div>
              <Input
                id="rec-end-date"
                type="date"
                disabled={!hasEndDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {/* Active Switch */}
          <div className="flex items-center justify-between rounded-xl border p-3">
            <div className="flex flex-col gap-0.5">
              <Label htmlFor="rec-active" className="font-medium cursor-pointer">
                Active Schedule
              </Label>
              <span className="text-xs text-muted-foreground">
                When active, transactions can be triggered and tracked.
              </span>
            </div>
            <Switch
              id="rec-active"
              checked={isActive}
              onCheckedChange={setIsActive}
            />
          </div>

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
                : "Schedule Transaction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
