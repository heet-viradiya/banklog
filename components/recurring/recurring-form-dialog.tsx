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
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { DatePicker } from "@/components/ui/date-picker"
import {
  createRecurring,
  updateRecurring,
} from "@/lib/services/recurring-service"
import { RecurringTransaction, RecurringFrequency } from "@/types/recurring"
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
  const [frequency, setFrequency] = useState<RecurringFrequency>("monthly")
  const [accountId, setAccountId] = useState("")
  const [category, setCategory] = useState("")
  const [startDate, setStartDate] = useState<Date | undefined>(() => new Date())
  const [endDate, setEndDate] = useState<Date | undefined>(undefined)
  const [hasEndDate, setHasEndDate] = useState(false)
  const [isActive, setIsActive] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const activeAccounts = accounts.filter((a) => a.isActive)

  const filteredCategories = categories.filter(
    (c) => c.isActive && c.type === type
  )

  const frequencyItems = useMemo(() => {
    return FREQUENCIES.map((f) => ({ value: f.id, label: f.label }))
  }, [])

  const accountItems = useMemo(() => {
    return activeAccounts.map((a) => ({ value: a.id, label: a.name }))
  }, [activeAccounts])

  const categoryItems = useMemo(() => {
    return filteredCategories.map((c) => ({ value: c.name, label: c.name }))
  }, [filteredCategories])

  useEffect(() => {
    if (recurringToEdit) {
      setDescription(recurringToEdit.description)
      setAmount(String(recurringToEdit.amount))
      setType(recurringToEdit.type)
      setFrequency(recurringToEdit.frequency)
      setAccountId(recurringToEdit.accountId)
      setCategory(recurringToEdit.category)
      setStartDate(new Date(recurringToEdit.startDate))
      if (recurringToEdit.endDate) {
        setEndDate(new Date(recurringToEdit.endDate))
        setHasEndDate(true)
      } else {
        setEndDate(undefined)
        setHasEndDate(false)
      }
      setIsActive(recurringToEdit.isActive ?? true)
    } else {
      setDescription("")
      setAmount("")
      setType(defaultType)
      setFrequency("monthly")
      setStartDate(new Date())
      setEndDate(undefined)
      setHasEndDate(false)
      setIsActive(true)

      if (activeAccounts.length > 0) {
        setAccountId(activeAccounts[0].id)
      }

      const defaultCats = categories.filter(
        (c) => c.isActive && c.type === defaultType
      )
      if (defaultCats.length > 0) {
        setCategory(defaultCats[0].name)
      } else {
        setCategory(defaultType === "income" ? "Salary" : "Other")
      }
    }
  }, [recurringToEdit, defaultType, open])

  const handleTypeChange = (newType: "income" | "expense") => {
    setType(newType)
    const matchingCats = categories.filter(
      (c) => c.isActive && c.type === newType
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
      toast.error("Please enter a valid positive amount")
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

    const startTimestamp = startDate ? startDate.getTime() : Date.now()
    if (isNaN(startTimestamp)) {
      toast.error("Please enter a valid start date")
      return
    }

    let endTimestamp: number | undefined
    if (hasEndDate && endDate) {
      endTimestamp = endDate.getTime()
      if (endTimestamp <= startTimestamp) {
        toast.error("End date must be after the start date")
        return
      }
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
            frequency,
            accountId,
            category,
            startDate: startTimestamp,
            endDate: endTimestamp,
            isActive,
          },
          selectedAcc?.name
        )
        toast.success("Recurring schedule updated")
      } else {
        await createRecurring(
          userId,
          {
            description: description.trim(),
            amount: numAmount,
            type,
            frequency,
            accountId,
            category,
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Repeat className="size-4 text-primary" />
            <DialogTitle>
              {isEditing
                ? "Edit Recurring Transaction"
                : "New Recurring Schedule"}
            </DialogTitle>
          </div>
          <DialogDescription>
            Automate repeating transactions like salary, rent, bills, or
            subscriptions.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-2">
          {/* Income vs Expense Tabs */}
          <div className="grid grid-cols-2 gap-2">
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
              <span>Recurring Expense</span>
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
              <span>Recurring Income</span>
            </button>
          </div>

          {/* Description & Amount */}
          <div className="flex flex-col gap-1.5">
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
            <div className="flex flex-col gap-1.5">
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
            <div className="flex flex-col gap-1.5">
              <Label>Frequency</Label>
              <Select
                items={frequencyItems}
                value={frequency}
                onValueChange={(val) =>
                  setFrequency((val as RecurringFrequency) || "monthly")
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Frequency">
                    {(val) => {
                      const f = FREQUENCIES.find((x) => x.id === val)
                      return f ? f.label : val || "Select Frequency"
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {frequencyItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Account & Category */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                      return a ? a.name : val || "Select Account"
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

            <div className="flex flex-col gap-1.5">
              <Label>Category</Label>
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
          </div>

          {/* Start Date & Optional End Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>Start Date</Label>
              <DatePicker
                date={startDate}
                onDateChange={(d) => setStartDate(d)}
                placeholder="Start date"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <Label>End Date</Label>
                <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={hasEndDate}
                    onChange={(e) => setHasEndDate(e.target.checked)}
                    className="text-primary"
                  />
                  <span>Enable</span>
                </label>
              </div>
              <DatePicker
                date={endDate}
                onDateChange={(d) => setEndDate(d)}
                disabled={!hasEndDate}
                placeholder="End date"
              />
            </div>
          </div>

          {/* Active Switch */}
          <div className="flex items-center justify-between border p-3">
            <div className="flex flex-col gap-0.5">
              <Label
                htmlFor="rec-active"
                className="cursor-pointer text-xs font-medium"
              >
                Active Schedule
              </Label>
              <span className="text-[11px] text-muted-foreground">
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
                  : "Schedule Transaction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
