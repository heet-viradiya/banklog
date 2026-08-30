"use client"

import React, { useState, useEffect, useMemo } from "react"
import Link from "next/link"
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
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { subscribeToAccounts } from "@/lib/services/account-service"
import { subscribeToTransactions } from "@/lib/services/transaction-service"
import { Account } from "@/types/account"
import { Transaction, TransactionType } from "@/types/transaction"
import { formatCurrency, formatDate } from "@/lib/format"
import { AccountIcon } from "@/components/account-icon"
import { TransactionRow } from "@/components/transactions/transaction-row"
import { TransactionFormDialog } from "@/components/transactions/transaction-form-dialog"
import { TransactionDeleteDialog } from "@/components/transactions/transaction-delete-dialog"
import { AccountFormDialog } from "@/components/accounts/account-form-dialog"
import { subscribeToCategories } from "@/lib/services/category-service"
import { Category } from "@/types/category"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import {
  Landmark,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Scale,
  Plus,
  ChevronRight,
  PieChart as PieChartIcon,
  TrendingUp,
  CreditCard,
  Layers,
} from "lucide-react"

const CATEGORY_PALETTE = [
  "#2563eb",
  "#e11d48",
  "#059669",
  "#d97706",
  "#7c3aed",
  "#0891b2",
  "#ea580c",
  "#4f46e5",
  "#64748b",
]

const areaChartConfig: ChartConfig = {
  income: {
    label: "Income",
    color: "#059669",
  },
  expense: {
    label: "Expense",
    color: "#e11d48",
  },
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  // Transaction Dialogs
  const [txDialogOpen, setTxDialogOpen] = useState(false)
  const [txDialogType, setTxDialogType] = useState<TransactionType>("expense")
  const [txToEdit, setTxToEdit] = useState<Transaction | null>(null)
  const [txToDelete, setTxToDelete] = useState<Transaction | null>(null)
  const [txDeleteOpen, setTxDeleteOpen] = useState(false)

  // Account Dialog
  const [accDialogOpen, setAccDialogOpen] = useState(false)

  useEffect(() => {
    if (!user) return

    setLoading(true)
    let accountsLoaded = false
    let txsLoaded = false

    const checkLoading = () => {
      if (accountsLoaded && txsLoaded) {
        setLoading(false)
      }
    }

    const unsubAcc = subscribeToAccounts(
      user.uid,
      (data) => {
        setAccounts(data)
        accountsLoaded = true
        checkLoading()
      },
      (err) => {
        console.error(err)
        accountsLoaded = true
        checkLoading()
      }
    )

    const unsubTx = subscribeToTransactions(
      user.uid,
      (data) => {
        setTransactions(data)
        txsLoaded = true
        checkLoading()
      },
      (err) => {
        console.error(err)
        txsLoaded = true
        checkLoading()
      }
    )

    const unsubCat = subscribeToCategories(
      user.uid,
      (data) => setCategories(data),
      (err) => console.error(err)
    )

    return () => {
      unsubAcc()
      unsubTx()
      unsubCat()
    }
  }, [user])

  const activeAccounts = useMemo(
    () => accounts.filter((a) => a.isActive),
    [accounts]
  )

  const accountMap = useMemo(() => {
    const map = new Map<string, string>()
    accounts.forEach((a) => map.set(a.id, a.name))
    return map
  }, [accounts])

  // Total balance across active accounts
  const totalBalance = useMemo(() => {
    return activeAccounts.reduce((sum, a) => sum + (a.currentBalance || 0), 0)
  }, [activeAccounts])

  // Current Month calculations
  const { currentMonthIncome, currentMonthExpense, currentMonthNet } =
    useMemo(() => {
      const now = new Date()
      const currentYear = now.getFullYear()
      const currentMonth = now.getMonth()

      let inc = 0
      let exp = 0

      transactions.forEach((tx) => {
        const txDate = new Date(tx.date)
        if (
          txDate.getFullYear() === currentYear &&
          txDate.getMonth() === currentMonth
        ) {
          if (tx.type === "income") inc += tx.amount
          else if (tx.type === "expense") exp += tx.amount
        }
      })

      return {
        currentMonthIncome: inc,
        currentMonthExpense: exp,
        currentMonthNet: inc - exp,
      }
    }, [transactions])

  // 6-Month Cash Flow Trend for Area Chart (ui.shadcn.com/charts/area)
  const cashFlowTrend = useMemo(() => {
    const now = new Date()
    const result: {
      month: string
      sortKey: string
      income: number
      expense: number
    }[] = []

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      const monthLabel = d.toLocaleString("default", { month: "short" })
      result.push({
        month: monthLabel,
        sortKey,
        income: 0,
        expense: 0,
      })
    }

    transactions.forEach((tx) => {
      const d = new Date(tx.date)
      const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      const found = result.find((r) => r.sortKey === sortKey)
      if (found) {
        if (tx.type === "income") found.income += tx.amount
        else if (tx.type === "expense") found.expense += tx.amount
      }
    })

    return result
  }, [transactions])

  // Category Expense Breakdown for Current Month
  const categoryData = useMemo(() => {
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonth = now.getMonth()

    const catMap: Record<string, number> = {}

    transactions.forEach((tx) => {
      const txDate = new Date(tx.date)
      if (
        tx.type === "expense" &&
        txDate.getFullYear() === currentYear &&
        txDate.getMonth() === currentMonth
      ) {
        const cat = tx.category || "Other"
        catMap[cat] = (catMap[cat] || 0) + tx.amount
      }
    })

    const items = Object.entries(catMap)
      .map(([name, value], index) => ({
        name,
        value,
        color: CATEGORY_PALETTE[index % CATEGORY_PALETTE.length],
      }))
      .sort((a, b) => b.value - a.value)

    return items
  }, [transactions])

  const categoryChartConfig = useMemo(() => {
    const cfg: ChartConfig = {}
    categoryData.forEach((item) => {
      cfg[item.name] = {
        label: item.name,
        color: item.color,
      }
    })
    return cfg
  }, [categoryData])

  const recentTransactions = useMemo(() => {
    return transactions.slice(0, 5)
  }, [transactions])

  const handleOpenAddTx = (type: TransactionType) => {
    if (activeAccounts.length === 0) {
      setAccDialogOpen(true)
      return
    }
    setTxToEdit(null)
    setTxDialogType(type)
    setTxDialogOpen(true)
  }

  return (
    <>
      <AppHeader
        title="Dashboard"
        action={
          <Button
            size="xs"
            onClick={() => handleOpenAddTx("expense")}
            className="hidden sm:inline-flex"
          >
            <Plus data-icon="inline-start" />
            New Transaction
          </Button>
        }
      />
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
        {/* Header & Quick Action Buttons */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
            <p className="text-sm text-muted-foreground">
              Overview of balances, cash flow trajectory, and recent activity.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenAddTx("expense")}
              className="text-rose-600 dark:text-rose-400"
            >
              <ArrowUpRight data-icon="inline-start" />
              Expense
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenAddTx("income")}
              className="text-emerald-600 dark:text-emerald-400"
            >
              <ArrowDownLeft data-icon="inline-start" />
              Income
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenAddTx("transfer")}
              className="text-blue-600 dark:text-blue-400"
            >
              <ArrowLeftRight data-icon="inline-start" />
              Transfer
            </Button>
          </div>
        </div>

        {/* 4 Hero Stat Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Net Balance
              </CardTitle>
              <Landmark className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="font-mono text-2xl font-bold tracking-tight tabular-nums">
                {loading ? (
                  <Skeleton className="h-8 w-28" />
                ) : (
                  formatCurrency(totalBalance)
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Across {activeAccounts.length} active account
                {activeAccounts.length === 1 ? "" : "s"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Income (This Month)
              </CardTitle>
              <ArrowDownLeft className="size-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="font-mono text-2xl font-bold tracking-tight text-emerald-600 tabular-nums dark:text-emerald-400">
                {loading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  formatCurrency(currentMonthIncome)
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Earned this calendar month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Expenses (This Month)
              </CardTitle>
              <ArrowUpRight className="size-4 text-rose-600" />
            </CardHeader>
            <CardContent>
              <div className="font-mono text-2xl font-bold tracking-tight text-rose-600 tabular-nums dark:text-rose-400">
                {loading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  formatCurrency(currentMonthExpense)
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Spent this calendar month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Net Monthly Savings
              </CardTitle>
              <Scale className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div
                className={`font-mono text-2xl font-bold tracking-tight tabular-nums ${
                  currentMonthNet >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {loading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  `${currentMonthNet >= 0 ? "+" : ""}${formatCurrency(currentMonthNet)}`
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {currentMonthNet >= 0 ? "Surplus savings" : "Net deficit"} this
                month
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row: Cash Flow Trend & Spending Donut */}
        <div className="grid gap-6 lg:grid-cols-7">
          {/* 6-Month Cash Flow Interactive Area Chart (lg:col-span-4) */}
          <Card className="flex flex-col justify-between lg:col-span-4">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-base">Cash Flow Trend</CardTitle>
                <CardDescription>
                  Income vs expenses over last 6 months
                </CardDescription>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="inline-block size-2 bg-emerald-600" /> Income
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="inline-block size-2 bg-rose-600" /> Expenses
                </span>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              {loading ? (
                <Skeleton className="h-64 w-full" />
              ) : (
                <ChartContainer
                  config={areaChartConfig}
                  className="h-64 w-full"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={cashFlowTrend}
                      margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="fillIncome"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#059669"
                            stopOpacity={0.4}
                          />
                          <stop
                            offset="95%"
                            stopColor="#059669"
                            stopOpacity={0.0}
                          />
                        </linearGradient>
                        <linearGradient
                          id="fillExpense"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#e11d48"
                            stopOpacity={0.4}
                          />
                          <stop
                            offset="95%"
                            stopColor="#e11d48"
                            stopOpacity={0.0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        opacity={0.2}
                      />
                      <XAxis
                        dataKey="month"
                        tickLine={false}
                        axisLine={false}
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        tick={{ fontSize: 10 }}
                        tickFormatter={(val) =>
                          `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`
                        }
                      />
                      <ChartTooltip
                        content={
                          <ChartTooltipContent
                            formatter={(val) => formatCurrency(Number(val))}
                          />
                        }
                      />
                      <Area
                        type="monotone"
                        dataKey="income"
                        stroke="#059669"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#fillIncome)"
                      />
                      <Area
                        type="monotone"
                        dataKey="expense"
                        stroke="#e11d48"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#fillExpense)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </ChartContainer>
              )}
            </CardContent>
          </Card>

          {/* Spending by Category Donut Chart (lg:col-span-3) */}
          <Card className="flex flex-col justify-between lg:col-span-3">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-base">
                  This Month's Spending
                </CardTitle>
                <CardDescription>Expenses grouped by category</CardDescription>
              </div>
              <Link
                href="/reports"
                className="flex items-center gap-0.5 text-xs font-medium text-primary hover:underline"
              >
                Reports <ChevronRight className="size-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center pt-2">
              {loading ? (
                <Skeleton className="my-2 size-52 rounded-full" />
              ) : categoryData.length === 0 ? (
                <div className="flex w-full flex-col items-center justify-center bg-muted/20 p-10 text-center">
                  <PieChartIcon className="mb-2 size-8 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">
                    No expense data recorded for this month.
                  </p>
                </div>
              ) : (
                <div className="flex w-full flex-col items-center justify-center gap-4 sm:flex-row">
                  <div className="size-44 shrink-0">
                    <ChartContainer
                      config={categoryChartConfig}
                      className="size-full"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <ChartTooltip
                            content={
                              <ChartTooltipContent
                                nameKey="name"
                                formatter={(val) => formatCurrency(Number(val))}
                              />
                            }
                          />
                          <Pie
                            data={categoryData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={48}
                            outerRadius={70}
                            paddingAngle={3}
                          >
                            {categoryData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </div>

                  {/* Legend list */}
                  <div className="flex max-h-44 w-full flex-1 flex-col gap-1.5 overflow-y-auto pr-1">
                    {categoryData.slice(0, 5).map((item) => {
                      const pct =
                        currentMonthExpense > 0
                          ? Math.round((item.value / currentMonthExpense) * 100)
                          : 0
                      return (
                        <div
                          key={item.name}
                          className="flex items-center justify-between border-b border-border/30 py-0.5 text-xs last:border-b-0"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="size-2 shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="truncate font-medium">
                              {item.name}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="text-muted-foreground">
                              {pct}%
                            </span>
                            <span className="font-mono font-semibold tabular-nums">
                              {formatCurrency(item.value)}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Dual Bottom Section: Accounts Overview & Recent Transactions */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Accounts Snapshot */}
          <Card className="flex flex-col justify-between">
            <CardHeader className="flex flex-row items-center justify-between border-b pb-3">
              <div>
                <CardTitle className="text-base">Accounts</CardTitle>
                <CardDescription>Your active liquid balances</CardDescription>
              </div>
              <Link
                href="/accounts"
                className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Manage <ChevronRight className="size-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-border/50 p-0">
              {loading ? (
                <div className="flex flex-col gap-3 p-4">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : activeAccounts.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-xs text-muted-foreground">
                    No accounts created yet.
                  </p>
                  <Button
                    variant="outline"
                    size="xs"
                    className="mt-3"
                    onClick={() => setAccDialogOpen(true)}
                  >
                    Add Account
                  </Button>
                </div>
              ) : (
                activeAccounts.map((acc) => (
                  <Link
                    key={acc.id}
                    href="/accounts"
                    className="flex items-center justify-between p-3.5 px-4 transition-colors hover:bg-muted/40"
                  >
                    <div className="flex items-center gap-3">
                      <AccountIcon
                        icon={acc.icon}
                        color={acc.color}
                        className="size-4"
                      />
                      <div className="flex flex-col">
                        <span className="text-sm leading-tight font-semibold">
                          {acc.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {acc.providerName || acc.type.toUpperCase()}
                          {acc.last4 ? ` •••• ${acc.last4}` : ""}
                        </span>
                      </div>
                    </div>
                    <div className="text-right font-mono text-sm font-bold tabular-nums">
                      {formatCurrency(acc.currentBalance, acc.currency)}
                    </div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          {/* Recent Transactions */}
          <Card className="flex flex-col justify-between">
            <CardHeader className="flex flex-row items-center justify-between border-b pb-3">
              <div>
                <CardTitle className="text-base">Recent Activity</CardTitle>
                <CardDescription>Latest transactions recorded</CardDescription>
              </div>
              <Link
                href="/transactions"
                className="flex items-center gap-0.5 text-xs font-medium text-primary hover:underline"
              >
                View All <ChevronRight className="size-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-border/50 p-0">
              {loading ? (
                <div className="flex flex-col gap-3 p-4">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : recentTransactions.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-xs text-muted-foreground">
                    No transactions recorded yet.
                  </p>
                  <Button
                    variant="outline"
                    size="xs"
                    className="mt-3"
                    onClick={() => handleOpenAddTx("expense")}
                  >
                    Record First Transaction
                  </Button>
                </div>
              ) : (
                recentTransactions.map((tx) => {
                  const accountDisplayName =
                    tx.type === "transfer"
                      ? `${(tx.fromAccountId && accountMap.get(tx.fromAccountId)) || tx.fromAccountName || "Account"} → ${(tx.toAccountId && accountMap.get(tx.toAccountId)) || tx.toAccountName || "Account"}`
                      : (tx.accountId && accountMap.get(tx.accountId)) ||
                        tx.accountName ||
                        "Account"

                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between p-3 px-4 transition-colors hover:bg-muted/40"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex size-8 shrink-0 items-center justify-center ${
                            tx.type === "income"
                              ? "bg-emerald-500/10 text-emerald-600"
                              : tx.type === "expense"
                                ? "bg-rose-500/10 text-rose-600"
                                : "bg-blue-500/10 text-blue-600"
                          }`}
                        >
                          {tx.type === "income" ? (
                            <ArrowDownLeft className="size-4" />
                          ) : tx.type === "expense" ? (
                            <ArrowUpRight className="size-4" />
                          ) : (
                            <ArrowLeftRight className="size-4" />
                          )}
                        </div>
                        <div className="flex min-w-0 flex-col">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-semibold">
                              {tx.description}
                            </span>
                            {tx.category && (
                              <Badge
                                variant="outline"
                                className="h-3.5 shrink-0 px-1 py-0 text-[9px]"
                              >
                                {tx.category}
                              </Badge>
                            )}
                          </div>
                          <span className="text-[11px] text-muted-foreground">
                            {formatDate(tx.date)} • {accountDisplayName}
                          </span>
                        </div>
                      </div>
                      <div
                        className={`shrink-0 text-right font-mono text-xs font-bold tabular-nums ${
                          tx.type === "income"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : tx.type === "expense"
                              ? "text-rose-600 dark:text-rose-400"
                              : ""
                        }`}
                      >
                        {tx.type === "income"
                          ? "+"
                          : tx.type === "expense"
                            ? "-"
                            : ""}
                        {formatCurrency(tx.amount)}
                      </div>
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Transaction Form Dialog */}
      {user && (
        <>
          <TransactionFormDialog
            open={txDialogOpen}
            onOpenChange={setTxDialogOpen}
            userId={user.uid}
            accounts={accounts}
            categories={categories}
            transactionToEdit={txToEdit}
            defaultType={txDialogType}
          />

          <TransactionDeleteDialog
            open={txDeleteOpen}
            onOpenChange={setTxDeleteOpen}
            userId={user.uid}
            transaction={txToDelete}
          />

          <AccountFormDialog
            open={accDialogOpen}
            onOpenChange={setAccDialogOpen}
            userId={user.uid}
          />
        </>
      )}
    </>
  )
}
