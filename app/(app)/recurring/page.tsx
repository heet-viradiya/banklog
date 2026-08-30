"use client"

import React, { useState, useEffect, useMemo } from "react"
import { useAuth } from "@/components/auth-provider"
import { AppHeader } from "@/components/app-header"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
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
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "paused">(
    "active"
  )
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">(
    "all"
  )

  // Dialog States
  const [formOpen, setFormOpen] = useState(false)
  const [recurringToEdit, setRecurringToEdit] =
    useState<RecurringTransaction | null>(null)
  const [defaultType, setDefaultType] = useState<"income" | "expense">(
    "expense"
  )
  const [processingId, setProcessingId] = useState<string | null>(null)

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [recurringToDelete, setRecurringToDelete] =
    useState<RecurringTransaction | null>(null)
  const [deleting, setDeleting] = useState(false)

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

  // Due Soon (Within 7 days)
  const dueSoonList = useMemo(() => {
    const now = Date.now()
    const in7Days = now + 7 * 24 * 60 * 60 * 1000
    return recurringList.filter((r) => r.isActive && r.nextDueDate <= in7Days)
  }, [recurringList])

  // Handlers
  const handleOpenAdd = (type: "income" | "expense" = "expense") => {
    if (accounts.filter((a) => a.isActive).length === 0) {
      toast.error(
        "Please create an account first before adding recurring schedules"
      )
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

  const handleDeletePrompt = (rec: RecurringTransaction) => {
    setRecurringToDelete(rec)
    setDeleteOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!user || !recurringToDelete) return
    setDeleting(true)
    try {
      await deleteRecurring(user.uid, recurringToDelete.id)
      toast.success(`"${recurringToDelete.description}" deleted`)
      setDeleteOpen(false)
      setRecurringToDelete(null)
    } catch (err: any) {
      toast.error(err.message || "Failed to delete schedule")
    } finally {
      setDeleting(false)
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
      <AppHeader
        title="Recurring"
        action={
          <Button
            size="xs"
            onClick={() => handleOpenAdd("expense")}
            className="hidden sm:inline-flex"
          >
            <Plus data-icon="inline-start" />
            Add Schedule
          </Button>
        }
      />
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Recurring Schedules
            </h2>
            <p className="text-sm text-muted-foreground">
              Automate and track repeating salaries, subscriptions, rent, and
              utility bills.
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
              Add Expense
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenAdd("income")}
              className="text-emerald-600 dark:text-emerald-400"
            >
              <ArrowDownLeft data-icon="inline-start" />
              Add Income
            </Button>
          </div>
        </div>

        {/* Due Soon Spotlight Banner */}
        {!loading && dueSoonList.length > 0 && (
          <div className="flex items-center justify-between border border-amber-500/30 bg-amber-500/10 p-3 px-4">
            <div className="flex items-center gap-2.5">
              <Clock className="size-4 shrink-0 text-amber-700 dark:text-amber-300" />
              <div>
                <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                  {dueSoonList.length} recurring item(s) due within the next 7
                  days
                </p>
                <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                  Click "Process Now" on any card to record the transaction
                  early.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Financial Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Est. Monthly Recurring Income
              </CardTitle>
              <ArrowDownLeft className="size-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="font-mono text-2xl font-bold tracking-tight text-emerald-600 tabular-nums dark:text-emerald-400">
                {loading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  formatCurrency(monthlyIncome)
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {
                  recurringList.filter((r) => r.isActive && r.type === "income")
                    .length
                }{" "}
                active income stream(s)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Est. Monthly Recurring Expense
              </CardTitle>
              <ArrowUpRight className="size-4 text-rose-600" />
            </CardHeader>
            <CardContent>
              <div className="font-mono text-2xl font-bold tracking-tight text-rose-600 tabular-nums dark:text-rose-400">
                {loading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  formatCurrency(monthlyExpense)
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {
                  recurringList.filter(
                    (r) => r.isActive && r.type === "expense"
                  ).length
                }{" "}
                active subscription(s)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Net Monthly Recurring
              </CardTitle>
              <Repeat className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div
                className={`font-mono text-2xl font-bold tracking-tight tabular-nums ${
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
              <p className="mt-1 text-xs text-muted-foreground">
                Estimated cash impact / month
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search recurring schedules..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex border bg-muted/40 p-0.5">
              <button
                type="button"
                onClick={() => setStatusFilter("active")}
                className={`px-2.5 py-1 text-xs font-medium transition-all ${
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
                className={`px-2.5 py-1 text-xs font-medium transition-all ${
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
                className={`px-2.5 py-1 text-xs font-medium transition-all ${
                  statusFilter === "all"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All ({recurringList.length})
              </button>
            </div>

            <div className="inline-flex border bg-muted/40 p-0.5">
              <button
                type="button"
                onClick={() => setTypeFilter("all")}
                className={`px-2.5 py-1 text-xs font-medium transition-all ${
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
                className={`px-2.5 py-1 text-xs font-medium transition-all ${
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
                className={`px-2.5 py-1 text-xs font-medium transition-all ${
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

        {/* Content Cards Grid */}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="flex flex-col gap-3 p-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-6 w-24" />
              </Card>
            ))}
          </div>
        ) : recurringList.length === 0 ? (
          <div className="flex flex-col items-center justify-center border border-dashed bg-card p-10 text-center">
            <div className="mb-3 flex size-12 items-center justify-center bg-primary/10 text-primary">
              <Repeat className="size-6" />
            </div>
            <h3 className="text-base font-bold">No recurring schedules</h3>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Add monthly subscriptions, rent payments, or regular salary to
              automate tracking.
            </p>
            <div className="mt-5 flex gap-2">
              <Button size="sm" onClick={() => handleOpenAdd("expense")}>
                <Plus data-icon="inline-start" />
                Add Expense Schedule
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleOpenAdd("income")}
              >
                <Plus data-icon="inline-start" />
                Add Income Schedule
              </Button>
            </div>
          </div>
        ) : filteredList.length === 0 ? (
          <div className="flex flex-col items-center justify-center border bg-muted/20 p-10 text-center">
            <FilterX className="mb-2 size-6 text-muted-foreground" />
            <h4 className="text-sm font-semibold">No matching schedules</h4>
            <p className="mt-1 text-xs text-muted-foreground">
              Try adjusting your search query or filters.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredList.map((item) => {
              const isIncome = item.type === "income"
              const isProcessing = processingId === item.id
              const isDueSoon =
                item.isActive &&
                item.nextDueDate <= Date.now() + 7 * 24 * 60 * 60 * 1000

              return (
                <Card
                  key={item.id}
                  className={`flex flex-col justify-between p-4 transition-all hover:bg-muted/10 ${
                    !item.isActive ? "bg-muted/20 opacity-60" : ""
                  }`}
                >
                  <div>
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <div
                          className={`flex size-8 shrink-0 items-center justify-center ${
                            isIncome
                              ? "bg-emerald-500/10 text-emerald-600"
                              : "bg-rose-500/10 text-rose-600"
                          }`}
                        >
                          {isIncome ? (
                            <ArrowDownLeft className="size-4" />
                          ) : (
                            <ArrowUpRight className="size-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="truncate text-xs leading-tight font-semibold">
                            {item.description}
                          </h4>
                          <span className="block truncate text-[11px] text-muted-foreground">
                            {item.accountName || "Account"}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <Badge
                          variant="outline"
                          className="h-3.5 px-1 py-0 text-[9px] capitalize"
                        >
                          {item.frequency}
                        </Badge>
                        {!item.isActive && (
                          <Badge
                            variant="secondary"
                            className="h-3.5 px-1 py-0 text-[9px]"
                          >
                            Paused
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Amount */}
                    <div className="mt-3">
                      <span
                        className={`font-mono text-xl font-bold tracking-tight tabular-nums ${
                          isIncome
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {isIncome ? "+" : "-"}
                        {formatCurrency(item.amount)}
                      </span>
                      <span className="ml-1 text-[11px] text-muted-foreground">
                        / {item.frequency}
                      </span>
                    </div>

                    {/* Meta info */}
                    <div className="mt-2.5 flex flex-col gap-1 border-t border-border/40 pt-2.5 text-xs text-muted-foreground">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px]">Next Due:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-medium text-foreground">
                            {formatDate(item.nextDueDate)}
                          </span>
                          {isDueSoon && (
                            <Badge
                              variant="outline"
                              className="h-3 border-amber-500/30 px-1 py-0 text-[8px] text-amber-600"
                            >
                              Soon
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px]">Category:</span>
                        <Badge
                          variant="outline"
                          className="h-3.5 px-1 py-0 text-[9px]"
                        >
                          {item.category}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="mt-4 flex items-center justify-between border-t border-border/40 pt-2.5">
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

                    <div className="flex items-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleToggle(item)}
                        title={
                          item.isActive ? "Pause schedule" : "Resume schedule"
                        }
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Repeat className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleEdit(item)}
                        title="Edit schedule"
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleDeletePrompt(item)}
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
        <>
          <RecurringFormDialog
            open={formOpen}
            onOpenChange={setFormOpen}
            userId={user.uid}
            accounts={accounts}
            categories={categories}
            recurringToEdit={recurringToEdit}
            defaultType={defaultType}
          />

          <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Recurring Schedule?</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete recurring schedule{" "}
                  <span className="font-semibold text-foreground">
                    "{recurringToDelete?.description}"
                  </span>{" "}
                  (
                  {recurringToDelete
                    ? formatCurrency(recurringToDelete.amount)
                    : ""}
                  )?
                  <br />
                  <br />
                  This will stop upcoming notifications and automated schedule
                  reminders. Past recorded transactions will remain in your
                  ledger.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleting}>
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDeleteConfirm}
                  disabled={deleting}
                  className="text-destructive-foreground bg-destructive hover:bg-destructive/90"
                >
                  {deleting ? "Deleting..." : "Delete Schedule"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </>
  )
}
