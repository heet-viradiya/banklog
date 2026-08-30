"use client"

import React, { useState, useEffect, useMemo } from "react"
import { useAuth } from "@/components/auth-provider"
import { AppHeader } from "@/components/app-header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  subscribeToRecurring,
  toggleRecurringStatus,
  deleteRecurring,
  processRecurringNow,
} from "@/lib/services/recurring-service"
import { subscribeToAccounts } from "@/lib/services/account-service"
import { subscribeToCategories } from "@/lib/services/category-service"
import { RecurringTransaction } from "@/types/recurring"
import { Account } from "@/types/account"
import { Category } from "@/types/category"
import { formatCurrency, formatDate } from "@/lib/format"
import { RecurringFormDialog } from "@/components/recurring/recurring-form-dialog"
import { toast } from "sonner"
import {
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Repeat,
  Pencil,
  Trash2,
  Play,
  Search,
  FilterX,
  Calendar,
  Clock,
} from "lucide-react"

export default function RecurringPage() {
  const { user } = useAuth()
  const [recurringList, setRecurringList] = useState<RecurringTransaction[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "paused">("active")
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">("all")

  // Dialog States
  const [formOpen, setFormOpen] = useState(false)
  const [recurringToEdit, setRecurringToEdit] = useState<RecurringTransaction | null>(null)
  const [defaultType, setDefaultType] = useState<"income" | "expense">("expense")
  const [processingId, setProcessingId] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return

    setLoading(true)
    const unsubRec = subscribeToRecurring(
      user.uid,
      (data) => {
        setRecurringList(data)
        setLoading(false)
      },
      (err) => {
        toast.error("Failed to load recurring schedules: " + err.message)
        setLoading(false)
      }
    )

    const unsubAcc = subscribeToAccounts(
      user.uid,
      (data) => setAccounts(data),
      (err) => console.error(err)
    )

    const unsubCat = subscribeToCategories(
      user.uid,
      (data) => setCategories(data),
      (err) => console.error(err)
    )

    return () => {
      unsubRec()
      unsubAcc()
      unsubCat()
    }
  }, [user])

  // Filtered List
  const filteredList = useMemo(() => {
    return recurringList.filter((item) => {
      if (statusFilter === "active" && !item.isActive) return false
      if (statusFilter === "paused" && item.isActive) return false
      if (typeFilter !== "all" && item.type !== typeFilter) return false

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchDesc = item.description.toLowerCase().includes(q)
        const matchCat = item.category.toLowerCase().includes(q)
        const matchAcc = item.accountName?.toLowerCase().includes(q)
        if (!matchDesc && !matchCat && !matchAcc) return false
      }

      return true
    })
  }, [recurringList, statusFilter, typeFilter, searchQuery])

  // Monthly Estimates Calculation
  const { monthlyIncome, monthlyExpense } = useMemo(() => {
    let inc = 0
    let exp = 0

    recurringList
      .filter((r) => r.isActive)
      .forEach((r) => {
        let multiplier = 1
        if (r.frequency === "daily") multiplier = 30
        else if (r.frequency === "weekly") multiplier = 4.33
        else if (r.frequency === "monthly") multiplier = 1
        else if (r.frequency === "yearly") multiplier = 1 / 12

        const monthlyVal = r.amount * multiplier
        if (r.type === "income") inc += monthlyVal
        else exp += monthlyVal
      })

    return {
      monthlyIncome: inc,
      monthlyExpense: exp,
    }
  }, [recurringList])

  // Handlers
  const handleOpenAdd = (type: "income" | "expense" = "expense") => {
    if (accounts.filter((a) => a.isActive).length === 0) {
      toast.error("Please create an account first before adding recurring schedules")
      return
    }
    setRecurringToEdit(null)
    setDefaultType(type)
    setFormOpen(true)
  }

  const handleEdit = (rec: RecurringTransaction) => {
    setRecurringToEdit(rec)
    setFormOpen(true)
  }

  const handleToggle = async (rec: RecurringTransaction) => {
    if (!user) return
    try {
      const newStatus = !rec.isActive
      await toggleRecurringStatus(user.uid, rec.id, newStatus)
      toast.success(
        newStatus
          ? `"${rec.description}" resumed`
          : `"${rec.description}" paused`
      )
    } catch (err: any) {
      toast.error(err.message || "Failed to update schedule")
    }
  }

  const handleDelete = async (rec: RecurringTransaction) => {
    if (!user) return
    try {
      await deleteRecurring(user.uid, rec.id)
      toast.success(`"${rec.description}" deleted`)
    } catch (err: any) {
      toast.error(err.message || "Failed to delete schedule")
    }
  }

  const handleProcessNow = async (rec: RecurringTransaction) => {
    if (!user) return
    setProcessingId(rec.id)
    try {
      await processRecurringNow(user.uid, rec)
      toast.success(`Transaction recorded for "${rec.description}"`)
    } catch (err: any) {
      toast.error(err.message || "Failed to record transaction")
    } finally {
      setProcessingId(null)
    }
  }

  return (
    <>
      <AppHeader title="Recurring" />
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Recurring Transactions</h2>
            <p className="text-sm text-muted-foreground">
              Automate and track repeating salaries, subscriptions, rent, and bills.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenAdd("expense")}
              className="text-rose-600 dark:text-rose-400"
            >
              <ArrowUpRight data-icon="inline-start" />
              Add Recurring Expense
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenAdd("income")}
              className="text-emerald-600 dark:text-emerald-400"
            >
              <ArrowDownLeft data-icon="inline-start" />
              Add Recurring Income
            </Button>
          </div>
        </div>

        {/* Financial Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">
                Est. Monthly Recurring Income
              </CardDescription>
              <ArrowDownLeft className="size-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                {loading ? <Skeleton className="h-8 w-24" /> : formatCurrency(monthlyIncome)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {recurringList.filter((r) => r.isActive && r.type === "income").length} active income stream(s)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">
                Est. Monthly Recurring Expense
              </CardDescription>
              <ArrowUpRight className="size-4 text-rose-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
                {loading ? <Skeleton className="h-8 w-24" /> : formatCurrency(monthlyExpense)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {recurringList.filter((r) => r.isActive && r.type === "expense").length} active subscription(s)/bill(s)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">
                Net Monthly Recurring
              </CardDescription>
              <Repeat className="size-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div
                className={`text-2xl font-bold tracking-tight ${
                  monthlyIncome - monthlyExpense >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {loading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  `${monthlyIncome >= monthlyExpense ? "+" : ""}${formatCurrency(
                    monthlyIncome - monthlyExpense
                  )}`
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Estimated cash impact / month
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search recurring schedules..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <div className="inline-flex rounded-xl border bg-muted/40 p-1">
              <button
                type="button"
                onClick={() => setStatusFilter("active")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  statusFilter === "active"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Active ({recurringList.filter((r) => r.isActive).length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("paused")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  statusFilter === "paused"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Paused ({recurringList.filter((r) => !r.isActive).length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  statusFilter === "all"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All ({recurringList.length})
              </button>
            </div>

            {/* Type Filter */}
            <div className="inline-flex rounded-xl border bg-muted/40 p-1">
              <button
                type="button"
                onClick={() => setTypeFilter("all")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  typeFilter === "all"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("expense")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  typeFilter === "expense"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Expenses
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("income")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  typeFilter === "income"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Income
              </button>
            </div>
          </div>
        </div>

        {/* Content List */}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-5 flex flex-col gap-4">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-4 w-full" />
              </Card>
            ))}
          </div>
        ) : recurringList.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed p-12 text-center bg-card">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4">
              <Repeat className="size-7" />
            </div>
            <h3 className="text-lg font-bold">No recurring schedules</h3>
            <p className="text-sm text-muted-foreground max-w-sm mt-1">
              Add your monthly subscriptions, rent payments, or regular salary
              to automate tracking.
            </p>
            <div className="mt-6 flex gap-3">
              <Button onClick={() => handleOpenAdd("expense")}>
                <Plus data-icon="inline-start" />
                Add Recurring Expense
              </Button>
              <Button variant="outline" onClick={() => handleOpenAdd("income")}>
                <Plus data-icon="inline-start" />
                Add Recurring Income
              </Button>
            </div>
          </div>
        ) : filteredList.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border p-12 text-center bg-muted/20">
            <FilterX className="size-8 text-muted-foreground mb-2" />
            <h4 className="font-semibold text-base">No matching schedules</h4>
            <p className="text-xs text-muted-foreground mt-1">
              Try adjusting your search query or filters.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredList.map((item) => {
              const isIncome = item.type === "income"
              const isProcessing = processingId === item.id

              return (
                <Card
                  key={item.id}
                  className={`flex flex-col justify-between p-5 transition-all hover:shadow-md ${
                    !item.isActive ? "opacity-60 bg-muted/30" : ""
                  }`}
                >
                  <div>
                    {/* Header: Title & Badges */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div
                          className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                            isIncome
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {isIncome ? (
                            <ArrowDownLeft className="size-4" />
                          ) : (
                            <ArrowUpRight className="size-4" />
                          )}
                        </div>
                        <div>
                          <h4 className="font-semibold text-sm leading-tight truncate">
                            {item.description}
                          </h4>
                          <span className="text-xs text-muted-foreground">
                            {item.accountName || "Account"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Badge variant="secondary" className="capitalize text-[10px] px-1.5 py-0 h-4">
                          {item.frequency}
                        </Badge>
                        {!item.isActive && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">
                            Paused
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Amount Display */}
                    <div className="mt-4">
                      <span
                        className={`text-2xl font-bold tracking-tight ${
                          isIncome
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {isIncome ? "+" : "-"}
                        {formatCurrency(item.amount)}
                      </span>
                      <span className="text-xs text-muted-foreground ml-1.5">
                        / {item.frequency}
                      </span>
                    </div>

                    {/* Meta info */}
                    <div className="mt-3 flex flex-col gap-1 text-xs text-muted-foreground border-t pt-3">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <Clock className="size-3" /> Next Due:
                        </span>
                        <span className="font-medium text-foreground">
                          {formatDate(item.nextDueDate)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Category:</span>
                        <Badge variant="outline" className="text-[10px]">
                          {item.category}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="mt-5 flex items-center justify-between pt-3 border-t">
                    <Button
                      variant="outline"
                      size="xs"
                      disabled={isProcessing || !item.isActive}
                      onClick={() => handleProcessNow(item)}
                      title="Record this transaction now into account balance"
                    >
                      <Play className="size-3 text-primary" />
                      {isProcessing ? "Processing..." : "Process Now"}
                    </Button>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleToggle(item)}
                        title={item.isActive ? "Pause schedule" : "Resume schedule"}
                      >
                        <Repeat className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleEdit(item)}
                        title="Edit schedule"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleDelete(item)}
                        className="text-destructive hover:text-destructive"
                        title="Delete schedule"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* Form Dialog */}
      {user && (
        <RecurringFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          userId={user.uid}
          accounts={accounts}
          categories={categories}
          recurringToEdit={recurringToEdit}
          defaultType={defaultType}
        />
      )}
    </>
  )
}
