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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
  subscribeToTransactions,
  bulkDeleteTransactions,
  bulkUpdateCategory,
} from "@/lib/services/transaction-service"
import { subscribeToAccounts } from "@/lib/services/account-service"
import { subscribeToCategories } from "@/lib/services/category-service"
import { exportToCSV } from "@/lib/services/import-export-service"
import { Transaction, TransactionType } from "@/types/transaction"
import { Account } from "@/types/account"
import { Category } from "@/types/category"
import { formatCurrency, formatDate } from "@/lib/format"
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
  Scale,
  Pencil,
  Trash2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  CheckSquare,
  Square,
  Tag,
  Download,
  X,
  Layers,
} from "lucide-react"

type SortField = "date" | "amount" | "description" | "category" | "account"
type SortOrder = "asc" | "desc"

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
  const [dateFilter, setDateFilter] = useState<
    "all" | "this_month" | "last_month" | "this_year"
  >("all")

  // Sorting
  const [sortField, setSortField] = useState<SortField>("date")
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc")

  // Selection & Bulk Operations
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  const [bulkCategoryOpen, setBulkCategoryOpen] = useState(false)
  const [targetBulkCategory, setTargetBulkCategory] = useState("")
  const [bulkUpdatingCategory, setBulkUpdatingCategory] = useState(false)

  // Dialog States
  const [formOpen, setFormOpen] = useState(false)
  const [defaultFormType, setDefaultFormType] =
    useState<TransactionType>("expense")
  const [transactionToEdit, setTransactionToEdit] =
    useState<Transaction | null>(null)

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [transactionToDelete, setTransactionToDelete] =
    useState<Transaction | null>(null)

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

  const accountMap = useMemo(() => {
    const map = new Map<string, string>()
    accounts.forEach((a) => map.set(a.id, a.name))
    return map
  }, [accounts])

  // Filtered Transactions
  const filteredTransactions = useMemo(() => {
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonth = now.getMonth()

    return transactions.filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false

      if (accountFilter !== "all") {
        if (
          tx.accountId !== accountFilter &&
          tx.fromAccountId !== accountFilter &&
          tx.toAccountId !== accountFilter
        ) {
          return false
        }
      }

      if (categoryFilter !== "all" && tx.category !== categoryFilter)
        return false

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
          const lastMonthYear =
            currentMonth === 0 ? currentYear - 1 : currentYear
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

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchDesc = tx.description.toLowerCase().includes(q)
        const matchCat = tx.category?.toLowerCase().includes(q)
        const accName =
          (tx.accountId && accountMap.get(tx.accountId)) || tx.accountName || ""
        const fromName =
          (tx.fromAccountId && accountMap.get(tx.fromAccountId)) ||
          tx.fromAccountName ||
          ""
        const toName =
          (tx.toAccountId && accountMap.get(tx.toAccountId)) ||
          tx.toAccountName ||
          ""
        const matchAcc = accName.toLowerCase().includes(q)
        const matchFrom = fromName.toLowerCase().includes(q)
        const matchTo = toName.toLowerCase().includes(q)
        if (!matchDesc && !matchCat && !matchAcc && !matchFrom && !matchTo) {
          return false
        }
      }

      return true
    })
  }, [
    transactions,
    typeFilter,
    accountFilter,
    categoryFilter,
    dateFilter,
    searchQuery,
    accountMap,
  ])

  // Sorted Transactions
  const sortedTransactions = useMemo(() => {
    return [...filteredTransactions].sort((a, b) => {
      let comparison = 0
      if (sortField === "date") {
        comparison = a.date - b.date
      } else if (sortField === "amount") {
        comparison = a.amount - b.amount
      } else if (sortField === "description") {
        comparison = a.description.localeCompare(b.description)
      } else if (sortField === "category") {
        comparison = (a.category || "").localeCompare(b.category || "")
      } else if (sortField === "account") {
        const aName =
          (a.accountId && accountMap.get(a.accountId)) || a.accountName || ""
        const bName =
          (b.accountId && accountMap.get(b.accountId)) || b.accountName || ""
        comparison = aName.localeCompare(bName)
      }

      return sortOrder === "asc" ? comparison : -comparison
    })
  }, [filteredTransactions, sortField, sortOrder, accountMap])

  // Summary Metrics
  const { totalIncome, totalExpense, netChange, totalTransfers } =
    useMemo(() => {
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

  const allCategories = useMemo(() => {
    const set = new Set<string>()
    categories.forEach((c) => set.add(c.name))
    transactions.forEach((tx) => {
      if (tx.category) set.add(tx.category)
    })
    return Array.from(set).sort()
  }, [categories, transactions])

  const accountFilterItems = useMemo(() => {
    return [
      { value: "all", label: "All Accounts" },
      ...accounts.map((a) => ({ value: a.id, label: a.name })),
    ]
  }, [accounts])

  const categoryFilterItems = useMemo(() => {
    return [
      { value: "all", label: "All Categories" },
      ...allCategories.map((c) => ({ value: c, label: c })),
    ]
  }, [allCategories])

  const dateFilterItems = useMemo(() => {
    return [
      { value: "all", label: "All Time" },
      { value: "this_month", label: "This Month" },
      { value: "last_month", label: "Last Month" },
      { value: "this_year", label: "This Year" },
    ]
  }, [])

  // Sort Toggle Handler
  const handleSortToggle = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortOrder("desc")
    }
  }

  // Selection Handlers
  const allVisibleSelected =
    sortedTransactions.length > 0 &&
    sortedTransactions.every((tx) => selectedIds.has(tx.id))

  const handleSelectAllToggle = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set())
    } else {
      const next = new Set<string>()
      sortedTransactions.forEach((tx) => next.add(tx.id))
      setSelectedIds(next)
    }
  }

  const handleRowSelectToggle = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const next = new Set(selectedIds)
    if (next.has(id)) {
      next.delete(id)
    } else {
      next.add(id)
    }
    setSelectedIds(next)
  }

  const selectedTransactions = useMemo(() => {
    return transactions.filter((tx) => selectedIds.has(tx.id))
  }, [transactions, selectedIds])

  // Bulk Action Handlers
  const handleBulkDeleteConfirm = async () => {
    if (!user || selectedTransactions.length === 0) return
    setBulkDeleting(true)
    try {
      await bulkDeleteTransactions(user.uid, selectedTransactions)
      toast.success(
        `Deleted ${selectedTransactions.length} transaction(s) and adjusted account balances`
      )
      setSelectedIds(new Set())
      setBulkDeleteOpen(false)
    } catch (err: any) {
      toast.error(err.message || "Failed to delete selected transactions")
    } finally {
      setBulkDeleting(false)
    }
  }

  const handleBulkCategoryConfirm = async () => {
    if (!user || selectedIds.size === 0 || !targetBulkCategory) return
    setBulkUpdatingCategory(true)
    try {
      await bulkUpdateCategory(
        user.uid,
        Array.from(selectedIds),
        targetBulkCategory
      )
      toast.success(
        `Updated category to "${targetBulkCategory}" for ${selectedIds.size} transactions`
      )
      setSelectedIds(new Set())
      setBulkCategoryOpen(false)
    } catch (err: any) {
      toast.error(err.message || "Failed to update category")
    } finally {
      setBulkUpdatingCategory(false)
    }
  }

  const handleBulkExportSelected = () => {
    if (selectedTransactions.length === 0) return
    exportToCSV(
      selectedTransactions,
      `banklog-selected-transactions-${Date.now()}.csv`
    )
    toast.success(`Exported ${selectedTransactions.length} transactions`)
  }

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
      <AppHeader
        title="Transactions"
        action={
          <Button
            size="xs"
            onClick={() => handleOpenAdd("expense")}
            className="hidden sm:inline-flex"
          >
            <Plus data-icon="inline-start" />
            Add Transaction
          </Button>
        }
      />
      <div className="flex flex-1 flex-col gap-6 p-4 pb-24 md:p-6">
        {/* Header & Quick Actions */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Transactions</h2>
            <p className="text-sm text-muted-foreground">
              Ledger of all income, expenses, and account transfers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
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
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenAdd("transfer")}
              className="text-blue-600 dark:text-blue-400"
            >
              <ArrowLeftRight data-icon="inline-start" />
              Transfer
            </Button>
          </div>
        </div>

        {/* 4 Summary Stat Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Income
              </CardTitle>
              <ArrowDownLeft className="size-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="font-mono text-2xl font-bold tracking-tight text-emerald-600 tabular-nums dark:text-emerald-400">
                {loading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  formatCurrency(totalIncome)
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {filteredTransactions.filter((t) => t.type === "income").length}{" "}
                transaction(s)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Expenses
              </CardTitle>
              <ArrowUpRight className="size-4 text-rose-600" />
            </CardHeader>
            <CardContent>
              <div className="font-mono text-2xl font-bold tracking-tight text-rose-600 tabular-nums dark:text-rose-400">
                {loading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  formatCurrency(totalExpense)
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {
                  filteredTransactions.filter((t) => t.type === "expense")
                    .length
                }{" "}
                transaction(s)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Net Balance Flow
              </CardTitle>
              <Scale className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div
                className={`font-mono text-2xl font-bold tracking-tight tabular-nums ${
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
              <p className="mt-1 text-xs text-muted-foreground">
                Filtered revenues minus expenses
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Transfers
              </CardTitle>
              <ArrowLeftRight className="size-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="font-mono text-2xl font-bold tracking-tight tabular-nums">
                {loading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  formatCurrency(totalTransfers)
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Reallocated across accounts
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search Toolbar */}
        <Card className="p-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              {/* Search Bar */}
              <div className="relative max-w-sm flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search description, account, category..."
                  className="pl-9"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {/* Type Filter Buttons */}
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
                  All ({transactions.length})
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
                <button
                  type="button"
                  onClick={() => setTypeFilter("transfer")}
                  className={`px-2.5 py-1 text-xs font-medium transition-all ${
                    typeFilter === "transfer"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Transfers
                </button>
              </div>
            </div>

            {/* shadcn Select Filters */}
            <div className="flex flex-wrap items-center gap-2 border-t border-border/40 pt-2">
              <Select
                items={accountFilterItems}
                value={accountFilter}
                onValueChange={(val) => setAccountFilter(val ?? "all")}
              >
                <SelectTrigger className="h-8 w-[160px] text-xs">
                  <SelectValue placeholder="All Accounts">
                    {(val) => {
                      const item = accountFilterItems.find(
                        (x) => x.value === val
                      )
                      return item ? item.label : val || "All Accounts"
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {accountFilterItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                items={categoryFilterItems}
                value={categoryFilter}
                onValueChange={(val) => setCategoryFilter(val ?? "all")}
              >
                <SelectTrigger className="h-8 w-[160px] text-xs">
                  <SelectValue placeholder="All Categories">
                    {(val) => {
                      const item = categoryFilterItems.find(
                        (x) => x.value === val
                      )
                      return item ? item.label : val || "All Categories"
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {categoryFilterItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                items={dateFilterItems}
                value={dateFilter}
                onValueChange={(val) => setDateFilter((val as any) ?? "all")}
              >
                <SelectTrigger className="h-8 w-[140px] text-xs">
                  <SelectValue placeholder="All Time">
                    {(val) => {
                      const item = dateFilterItems.find((x) => x.value === val)
                      return item ? item.label : val || "All Time"
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {dateFilterItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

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
                  className="ml-auto text-muted-foreground hover:text-foreground"
                >
                  Reset Filters
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Structured Data Table with Column Sorting and Checkbox Selection */}
        <Card className="overflow-hidden">
          {loading ? (
            <div className="flex flex-col gap-2 p-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : sortedTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center bg-card p-12 text-center">
              <FilterX className="mb-2 size-8 text-muted-foreground" />
              <h4 className="text-sm font-semibold">No transactions found</h4>
              <p className="mt-1 text-xs text-muted-foreground">
                Try adjusting your search query or filters.
              </p>
              <Button
                variant="outline"
                size="xs"
                className="mt-3"
                onClick={() => {
                  setTypeFilter("all")
                  setAccountFilter("all")
                  setCategoryFilter("all")
                  setDateFilter("all")
                  setSearchQuery("")
                }}
              >
                Clear All Filters
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  {/* Select All Checkbox */}
                  <TableHead className="w-[40px] px-3">
                    <button
                      type="button"
                      onClick={handleSelectAllToggle}
                      className="flex items-center justify-center text-muted-foreground hover:text-foreground"
                      title={
                        allVisibleSelected
                          ? "Deselect all"
                          : "Select all visible"
                      }
                    >
                      {allVisibleSelected ? (
                        <CheckSquare className="size-4 text-primary" />
                      ) : (
                        <Square className="size-4 text-muted-foreground/60" />
                      )}
                    </button>
                  </TableHead>

                  {/* Sortable Date */}
                  <TableHead className="w-[120px]">
                    <button
                      type="button"
                      onClick={() => handleSortToggle("date")}
                      className="group flex items-center gap-1 font-semibold hover:text-foreground"
                    >
                      <span>Date</span>
                      {sortField === "date" ? (
                        sortOrder === "asc" ? (
                          <ArrowUp className="size-3.5 text-primary" />
                        ) : (
                          <ArrowDown className="size-3.5 text-primary" />
                        )
                      ) : (
                        <ArrowUpDown className="size-3 text-muted-foreground/40 group-hover:text-foreground" />
                      )}
                    </button>
                  </TableHead>

                  <TableHead className="w-[90px]">Type</TableHead>

                  {/* Sortable Description */}
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => handleSortToggle("description")}
                      className="group flex items-center gap-1 font-semibold hover:text-foreground"
                    >
                      <span>Description</span>
                      {sortField === "description" ? (
                        sortOrder === "asc" ? (
                          <ArrowUp className="size-3.5 text-primary" />
                        ) : (
                          <ArrowDown className="size-3.5 text-primary" />
                        )
                      ) : (
                        <ArrowUpDown className="size-3 text-muted-foreground/40 group-hover:text-foreground" />
                      )}
                    </button>
                  </TableHead>

                  {/* Sortable Category */}
                  <TableHead className="w-[140px]">
                    <button
                      type="button"
                      onClick={() => handleSortToggle("category")}
                      className="group flex items-center gap-1 font-semibold hover:text-foreground"
                    >
                      <span>Category</span>
                      {sortField === "category" ? (
                        sortOrder === "asc" ? (
                          <ArrowUp className="size-3.5 text-primary" />
                        ) : (
                          <ArrowDown className="size-3.5 text-primary" />
                        )
                      ) : (
                        <ArrowUpDown className="size-3 text-muted-foreground/40 group-hover:text-foreground" />
                      )}
                    </button>
                  </TableHead>

                  {/* Sortable Account */}
                  <TableHead className="w-[160px]">
                    <button
                      type="button"
                      onClick={() => handleSortToggle("account")}
                      className="group flex items-center gap-1 font-semibold hover:text-foreground"
                    >
                      <span>Account</span>
                      {sortField === "account" ? (
                        sortOrder === "asc" ? (
                          <ArrowUp className="size-3.5 text-primary" />
                        ) : (
                          <ArrowDown className="size-3.5 text-primary" />
                        )
                      ) : (
                        <ArrowUpDown className="size-3 text-muted-foreground/40 group-hover:text-foreground" />
                      )}
                    </button>
                  </TableHead>

                  {/* Sortable Amount */}
                  <TableHead className="w-[140px] text-right">
                    <button
                      type="button"
                      onClick={() => handleSortToggle("amount")}
                      className="group ml-auto inline-flex items-center gap-1 font-semibold hover:text-foreground"
                    >
                      <span>Amount</span>
                      {sortField === "amount" ? (
                        sortOrder === "asc" ? (
                          <ArrowUp className="size-3.5 text-primary" />
                        ) : (
                          <ArrowDown className="size-3.5 text-primary" />
                        )
                      ) : (
                        <ArrowUpDown className="size-3 text-muted-foreground/40 group-hover:text-foreground" />
                      )}
                    </button>
                  </TableHead>

                  <TableHead className="w-[80px] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedTransactions.map((tx) => {
                  const isIncome = tx.type === "income"
                  const isExpense = tx.type === "expense"
                  const isTransfer = tx.type === "transfer"
                  const isSelected = selectedIds.has(tx.id)

                  const accountDisplayName =
                    (tx.accountId && accountMap.get(tx.accountId)) ||
                    tx.accountName ||
                    "Account"
                  const fromDisplayName =
                    (tx.fromAccountId && accountMap.get(tx.fromAccountId)) ||
                    tx.fromAccountName ||
                    "Account"
                  const toDisplayName =
                    (tx.toAccountId && accountMap.get(tx.toAccountId)) ||
                    tx.toAccountName ||
                    "Account"

                  return (
                    <TableRow
                      key={tx.id}
                      className={`transition-colors hover:bg-muted/40 ${
                        isSelected ? "bg-primary/5 hover:bg-primary/10" : ""
                      }`}
                    >
                      {/* Checkbox */}
                      <TableCell className="px-3">
                        <button
                          type="button"
                          onClick={(e) => handleRowSelectToggle(tx.id, e)}
                          className="flex items-center justify-center text-muted-foreground hover:text-foreground"
                        >
                          {isSelected ? (
                            <CheckSquare className="size-4 text-primary" />
                          ) : (
                            <Square className="size-4 text-muted-foreground/50" />
                          )}
                        </button>
                      </TableCell>

                      <TableCell className="font-mono text-[11px] text-muted-foreground">
                        {formatDate(tx.date)}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-block px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                            isIncome
                              ? "bg-emerald-500/10 text-emerald-600"
                              : isExpense
                                ? "bg-rose-500/10 text-rose-600"
                                : "bg-blue-500/10 text-blue-600"
                          }`}
                        >
                          {tx.type}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-[220px] truncate text-xs font-medium">
                        {tx.description}
                      </TableCell>
                      <TableCell>
                        {tx.category ? (
                          <Badge
                            variant="outline"
                            className="h-4 px-1.5 py-0 text-[10px]"
                          >
                            {tx.category}
                          </Badge>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {isTransfer
                          ? `${fromDisplayName} → ${toDisplayName}`
                          : accountDisplayName}
                      </TableCell>
                      <TableCell
                        className={`text-right font-mono text-xs font-bold tabular-nums ${
                          isIncome
                            ? "text-emerald-600 dark:text-emerald-400"
                            : isExpense
                              ? "text-rose-600 dark:text-rose-400"
                              : ""
                        }`}
                      >
                        {isIncome ? "+" : isExpense ? "-" : ""}
                        {formatCurrency(tx.amount)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => handleEdit(tx)}
                            title="Edit"
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => handleDelete(tx)}
                            className="text-destructive hover:text-destructive"
                            title="Delete"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>

      {/* Floating Bottom Batch Operations Toolbar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 animate-in items-center gap-3 border bg-card/95 px-4 py-2.5 shadow-2xl backdrop-blur-md duration-150 fade-in slide-in-from-bottom-4">
          <div className="flex items-center gap-2 border-r pr-2">
            <Badge
              variant="secondary"
              className="px-2 py-0.5 font-mono text-xs"
            >
              {selectedIds.size}
            </Badge>
            <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
              Selected
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="xs"
              onClick={() => {
                setTargetBulkCategory(categories[0]?.name || "")
                setBulkCategoryOpen(true)
              }}
            >
              <Tag data-icon="inline-start" />
              Change Category
            </Button>

            <Button
              variant="outline"
              size="xs"
              onClick={handleBulkExportSelected}
            >
              <Download data-icon="inline-start" />
              Export Selected
            </Button>

            <Button
              variant="destructive"
              size="xs"
              onClick={() => setBulkDeleteOpen(true)}
            >
              <Trash2 data-icon="inline-start" />
              Delete ({selectedIds.size})
            </Button>

            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => setSelectedIds(new Set())}
              title="Deselect all"
              className="ml-1 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Bulk Delete Dialog */}
      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedIds.size} Transactions?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete these{" "}
              {selectedIds.size} transactions? Respective account balances will
              be automatically adjusted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkDeleting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDeleteConfirm}
              disabled={bulkDeleting}
              className="text-destructive-foreground bg-destructive hover:bg-destructive/90"
            >
              {bulkDeleting
                ? "Deleting..."
                : `Delete ${selectedIds.size} Records`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Category Dialog */}
      <Dialog open={bulkCategoryOpen} onOpenChange={setBulkCategoryOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Change Category for {selectedIds.size} Transactions
            </DialogTitle>
            <DialogDescription>
              Assign a new category to all currently selected transactions.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-3">
            <Select
              items={categories.map((c) => ({ value: c.name, label: c.name }))}
              value={targetBulkCategory}
              onValueChange={(val) => setTargetBulkCategory(val ?? "")}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select New Category">
                  {(val) => val || "Select New Category"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.name}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setBulkCategoryOpen(false)}
              disabled={bulkUpdatingCategory}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleBulkCategoryConfirm}
              disabled={bulkUpdatingCategory || !targetBulkCategory}
            >
              {bulkUpdatingCategory ? "Updating..." : "Apply Category"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Individual Transaction Dialog Modals */}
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
