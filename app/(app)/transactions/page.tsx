"use client"

import React, { useState, useEffect, useMemo } from "react"
import { useAuth } from "@/components/auth-provider"
import { AppHeader } from "@/components/app-header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { subscribeToTransactions } from "@/lib/services/transaction-service"
import { subscribeToAccounts } from "@/lib/services/account-service"
import { subscribeToCategories } from "@/lib/services/category-service"
import { Transaction, TransactionType } from "@/types/transaction"
import { Account } from "@/types/account"
import { Category } from "@/types/category"
import { formatCurrency, formatDate } from "@/lib/format"
import { TransactionRow } from "@/components/transactions/transaction-row"
import { TransactionFormDialog } from "@/components/transactions/transaction-form-dialog"
import { TransactionDeleteDialog } from "@/components/transactions/transaction-delete-dialog"
import { toast } from "sonner"
import {
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Search,
  FilterX,
  Calendar,
  Scale,
} from "lucide-react"

export default function TransactionsPage() {
  const { user } = useAuth()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("")
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all")
  const [accountFilter, setAccountFilter] = useState<string>("all")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [dateFilter, setDateFilter] = useState<"all" | "this_month" | "last_month" | "this_year">("all")

  // Dialog States
  const [formOpen, setFormOpen] = useState(false)
  const [defaultFormType, setDefaultFormType] = useState<TransactionType>("expense")
  const [transactionToEdit, setTransactionToEdit] = useState<Transaction | null>(null)

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [transactionToDelete, setTransactionToDelete] = useState<Transaction | null>(null)

  // Real-time Firestore Subscriptions
  useEffect(() => {
    if (!user) return

    setLoading(true)
    const unsubTx = subscribeToTransactions(
      user.uid,
      (data) => {
        setTransactions(data)
        setLoading(false)
      },
      (err) => {
        toast.error("Failed to load transactions: " + err.message)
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
      unsubTx()
      unsubAcc()
      unsubCat()
    }
  }, [user])

  // Filtered Transactions
  const filteredTransactions = useMemo(() => {
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonth = now.getMonth()

    return transactions.filter((tx) => {
      // Type Filter
      if (typeFilter !== "all" && tx.type !== typeFilter) return false

      // Account Filter
      if (accountFilter !== "all") {
        if (
          tx.accountId !== accountFilter &&
          tx.fromAccountId !== accountFilter &&
          tx.toAccountId !== accountFilter
        ) {
          return false
        }
      }

      // Category Filter
      if (categoryFilter !== "all" && tx.category !== categoryFilter) return false

      // Date Preset Filter
      if (dateFilter !== "all") {
        const txDate = new Date(tx.date)
        if (dateFilter === "this_month") {
          if (
            txDate.getFullYear() !== currentYear ||
            txDate.getMonth() !== currentMonth
          ) {
            return false
          }
        } else if (dateFilter === "last_month") {
          const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear
          const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1
          if (
            txDate.getFullYear() !== lastMonthYear ||
            txDate.getMonth() !== lastMonth
          ) {
            return false
          }
        } else if (dateFilter === "this_year") {
          if (txDate.getFullYear() !== currentYear) return false
        }
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchDesc = tx.description.toLowerCase().includes(q)
        const matchCat = tx.category?.toLowerCase().includes(q)
        const matchAcc = tx.accountName?.toLowerCase().includes(q)
        const matchFrom = tx.fromAccountName?.toLowerCase().includes(q)
        const matchTo = tx.toAccountName?.toLowerCase().includes(q)
        if (!matchDesc && !matchCat && !matchAcc && !matchFrom && !matchTo) {
          return false
        }
      }

      return true
    })
  }, [transactions, typeFilter, accountFilter, categoryFilter, dateFilter, searchQuery])

  // Summary Metrics (Transfers are strictly excluded from Income and Expenses)
  const { totalIncome, totalExpense, netChange, totalTransfers } = useMemo(() => {
    let income = 0
    let expense = 0
    let transfers = 0

    filteredTransactions.forEach((tx) => {
      if (tx.type === "income") income += tx.amount
      else if (tx.type === "expense") expense += tx.amount
      else if (tx.type === "transfer") transfers += tx.amount
    })

    return {
      totalIncome: income,
      totalExpense: expense,
      netChange: income - expense,
      totalTransfers: transfers,
    }
  }, [filteredTransactions])

  // All available categories for filtering
  const allCategories = useMemo(() => {
    const set = new Set<string>()
    categories.forEach((c) => set.add(c.name))
    transactions.forEach((tx) => {
      if (tx.category) set.add(tx.category)
    })
    return Array.from(set).sort()
  }, [categories, transactions])

  // Handlers
  const handleOpenAdd = (type: TransactionType = "expense") => {
    if (accounts.filter((a) => a.isActive).length === 0) {
      toast.error("Please create an account first before adding transactions")
      return
    }
    setTransactionToEdit(null)
    setDefaultFormType(type)
    setFormOpen(true)
  }

  const handleEdit = (tx: Transaction) => {
    setTransactionToEdit(tx)
    setFormOpen(true)
  }

  const handleDelete = (tx: Transaction) => {
    setTransactionToDelete(tx)
    setDeleteOpen(true)
  }

  return (
    <>
      <AppHeader title="Transactions" />
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
        {/* Header & Quick Action Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Transactions</h2>
            <p className="text-sm text-muted-foreground">
              Record and manage all your income, expenses, and account transfers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenAdd("expense")}
              className="text-rose-600 dark:text-rose-400 hover:text-rose-700"
            >
              <ArrowUpRight data-icon="inline-start" />
              Add Expense
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenAdd("income")}
              className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-700"
            >
              <ArrowDownLeft data-icon="inline-start" />
              Add Income
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenAdd("transfer")}
              className="text-blue-600 dark:text-blue-400 hover:text-blue-700"
            >
              <ArrowLeftRight data-icon="inline-start" />
              Transfer
            </Button>
          </div>
        </div>

        {/* Summary Financial Metrics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-emerald-500/5 border-emerald-500/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Total Income
              </CardDescription>
              <ArrowDownLeft className="size-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                {loading ? <Skeleton className="h-8 w-24" /> : formatCurrency(totalIncome)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {filteredTransactions.filter((t) => t.type === "income").length} transaction(s)
              </p>
            </CardContent>
          </Card>

          <Card className="bg-rose-500/5 border-rose-500/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium text-rose-700 dark:text-rose-400">
                Total Expenses
              </CardDescription>
              <ArrowUpRight className="size-4 text-rose-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
                {loading ? <Skeleton className="h-8 w-24" /> : formatCurrency(totalExpense)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {filteredTransactions.filter((t) => t.type === "expense").length} transaction(s)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">
                Net Cash Flow
              </CardDescription>
              <Scale className="size-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div
                className={`text-2xl font-bold tracking-tight ${
                  netChange >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {loading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  `${netChange >= 0 ? "+" : ""}${formatCurrency(netChange)}`
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Income minus expenses
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">
                Transfers
              </CardDescription>
              <ArrowLeftRight className="size-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">
                {loading ? <Skeleton className="h-8 w-24" /> : formatCurrency(totalTransfers)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Excluded from income/expense
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search Bar */}
        <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search description, account, category..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Type Filter Buttons */}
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
              <button
                type="button"
                onClick={() => setTypeFilter("transfer")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  typeFilter === "transfer"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Transfers
              </button>
            </div>
          </div>

          {/* Secondary Dropdown Filters */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/40">
            {/* Account Selector */}
            <select
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
              className="flex h-8 rounded-xl border bg-background px-2.5 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All Accounts</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>

            {/* Category Selector */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="flex h-8 rounded-xl border bg-background px-2.5 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All Categories</option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {/* Date Preset Selector */}
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as any)}
              className="flex h-8 rounded-xl border bg-background px-2.5 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All Time</option>
              <option value="this_month">This Month</option>
              <option value="last_month">Last Month</option>
              <option value="this_year">This Year</option>
            </select>

            {/* Reset Filters CTA */}
            {(typeFilter !== "all" ||
              accountFilter !== "all" ||
              categoryFilter !== "all" ||
              dateFilter !== "all" ||
              searchQuery) && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  setTypeFilter("all")
                  setAccountFilter("all")
                  setCategoryFilter("all")
                  setDateFilter("all")
                  setSearchQuery("")
                }}
                className="text-muted-foreground hover:text-foreground ml-auto"
              >
                Reset Filters
              </Button>
            )}
          </div>
        </div>

        {/* Transactions List Area */}
        {loading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Skeleton className="size-10 rounded-xl" />
                  <div className="flex flex-col gap-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <Skeleton className="h-6 w-20" />
              </Card>
            ))}
          </div>
        ) : transactions.length === 0 ? (
          /* Empty state when no transactions exist at all */
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed p-12 text-center bg-card">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4">
              <ArrowLeftRight className="size-7" />
            </div>
            <h3 className="text-lg font-bold">No transactions yet</h3>
            <p className="text-sm text-muted-foreground max-w-sm mt-1">
              Start tracking your income, everyday expenses, or transfer funds
              between accounts.
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={() => handleOpenAdd("expense")}>
                <ArrowUpRight data-icon="inline-start" />
                Record Expense
              </Button>
              <Button variant="outline" onClick={() => handleOpenAdd("income")}>
                <ArrowDownLeft data-icon="inline-start" />
                Add Income
              </Button>
              <Button variant="outline" onClick={() => handleOpenAdd("transfer")}>
                <ArrowLeftRight data-icon="inline-start" />
                Transfer Funds
              </Button>
            </div>
          </div>
        ) : filteredTransactions.length === 0 ? (
          /* Empty state when filters return 0 matches */
          <div className="flex flex-col items-center justify-center rounded-2xl border p-12 text-center bg-muted/20">
            <FilterX className="size-8 text-muted-foreground mb-2" />
            <h4 className="font-semibold text-base">No matching transactions</h4>
            <p className="text-xs text-muted-foreground mt-1">
              No transactions match your current search and filter settings.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setTypeFilter("all")
                setAccountFilter("all")
                setCategoryFilter("all")
                setDateFilter("all")
                setSearchQuery("")
              }}
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          /* Transactions List */
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
              <span>Showing {filteredTransactions.length} transaction(s)</span>
            </div>

            {filteredTransactions.map((tx) => (
              <TransactionRow
                key={tx.id}
                transaction={tx}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      {/* Dialog Modals */}
      {user && (
        <>
          <TransactionFormDialog
            open={formOpen}
            onOpenChange={setFormOpen}
            userId={user.uid}
            accounts={accounts}
            categories={categories}
            transactionToEdit={transactionToEdit}
            defaultType={defaultFormType}
          />

          <TransactionDeleteDialog
            open={deleteOpen}
            onOpenChange={setDeleteOpen}
            userId={user.uid}
            transaction={transactionToDelete}
          />
        </>
      )}
    </>
  )
}
