"use client"

import React, { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { useAuth } from "@/components/auth-provider"
import { AppHeader } from "@/components/app-header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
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
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts"
import {
  Landmark,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Scale,
  Plus,
  ChevronRight,
  PieChart as PieChartIcon,
  Wallet,
} from "lucide-react"

const CATEGORY_PALETTE = [
  "#2563eb", // blue
  "#e11d48", // rose
  "#059669", // emerald
  "#d97706", // amber
  "#7c3aed", // violet
  "#0891b2", // cyan
  "#ea580c", // orange
  "#4f46e5", // indigo
  "#64748b", // slate
]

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

  const activeAccounts = useMemo(() => accounts.filter((a) => a.isActive), [accounts])

  // Total balance across all active accounts
  const totalBalance = useMemo(() => {
    return activeAccounts.reduce((sum, a) => sum + (a.currentBalance || 0), 0)
  }, [activeAccounts])

  // Current Month calculations
  const { currentMonthIncome, currentMonthExpense, currentMonthNet } = useMemo(() => {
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

  const chartConfig = useMemo(() => {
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
      <AppHeader title="Dashboard" />
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
        {/* Header & Quick Action Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Financial Overview</h2>
            <p className="text-sm text-muted-foreground">
              Summary of your net balances, monthly cash flow, and spending.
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

        {/* Top 4 Metrics Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-gradient-to-br from-card to-muted/40">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">Total Balance</CardDescription>
              <Landmark className="size-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">
                {loading ? <Skeleton className="h-8 w-28" /> : formatCurrency(totalBalance)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Across {activeAccounts.length} active account{activeAccounts.length === 1 ? "" : "s"}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-emerald-500/5 border-emerald-500/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                This Month's Income
              </CardDescription>
              <ArrowDownLeft className="size-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                {loading ? <Skeleton className="h-8 w-24" /> : formatCurrency(currentMonthIncome)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Total earnings this month</p>
            </CardContent>
          </Card>

          <Card className="bg-rose-500/5 border-rose-500/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium text-rose-700 dark:text-rose-400">
                This Month's Expenses
              </CardDescription>
              <ArrowUpRight className="size-4 text-rose-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
                {loading ? <Skeleton className="h-8 w-24" /> : formatCurrency(currentMonthExpense)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Total spending this month</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">Monthly Net Change</CardDescription>
              <Scale className="size-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div
                className={`text-2xl font-bold tracking-tight ${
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
              <p className="text-xs text-muted-foreground mt-1">
                {currentMonthNet >= 0 ? "Net savings" : "Net deficit"} this month
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Accounts Snapshot Row */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Your Accounts</h3>
            <Link
              href="/accounts"
              className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
            >
              Manage Accounts <ChevronRight className="size-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20 rounded-2xl" />
              ))}
            </div>
          ) : activeAccounts.length === 0 ? (
            <Card className="border-dashed p-6 text-center">
              <p className="text-sm text-muted-foreground">No accounts created yet.</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => setAccDialogOpen(true)}
              >
                <Plus data-icon="inline-start" />
                Add Your First Account
              </Button>
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {activeAccounts.map((acc) => (
                <Link key={acc.id} href="/accounts">
                  <Card className="group p-4 transition-all hover:shadow-md hover:border-primary/50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <AccountIcon icon={acc.icon} color={acc.color} className="size-4" />
                        <div className="flex flex-col">
                          <span className="font-semibold text-sm group-hover:underline">
                            {acc.name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {acc.providerName || acc.type}
                            {acc.last4 ? ` •••• ${acc.last4}` : ""}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-sm">
                          {formatCurrency(acc.currentBalance, acc.currency)}
                        </span>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Dual Section: Recent Transactions & Spending by Category */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Recent Transactions */}
          <Card className="flex flex-col justify-between">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base">Recent Transactions</CardTitle>
                <CardDescription>Latest activity across accounts</CardDescription>
              </div>
              <Link
                href="/transactions"
                className="text-xs font-medium text-primary hover:underline flex items-center gap-0.5"
              >
                View All <ChevronRight className="size-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5">
              {loading ? (
                <div className="flex flex-col gap-2">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-14 rounded-xl" />
                  ))}
                </div>
              ) : recentTransactions.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 text-center bg-muted/20 rounded-2xl">
                  <p className="text-xs text-muted-foreground">No transactions recorded yet.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => handleOpenAddTx("expense")}
                  >
                    Record First Transaction
                  </Button>
                </div>
              ) : (
                recentTransactions.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    transaction={tx}
                    onEdit={(t) => {
                      setTxToEdit(t)
                      setTxDialogOpen(true)
                    }}
                    onDelete={(t) => {
                      setTxToDelete(t)
                      setTxDeleteOpen(true)
                    }}
                  />
                ))
              )}
            </CardContent>
          </Card>

          {/* Spending by Category Chart */}
          <Card className="flex flex-col justify-between">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base">This Month's Spending</CardTitle>
                <CardDescription>Expenses grouped by category</CardDescription>
              </div>
              <Link
                href="/reports"
                className="text-xs font-medium text-primary hover:underline flex items-center gap-0.5"
              >
                Full Reports <ChevronRight className="size-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center">
              {loading ? (
                <Skeleton className="size-56 rounded-full my-4" />
              ) : categoryData.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 text-center bg-muted/20 rounded-2xl w-full">
                  <PieChartIcon className="size-8 text-muted-foreground mb-2" />
                  <p className="text-xs text-muted-foreground">
                    No expense data recorded for this month.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-6 w-full py-2">
                  <div className="size-48 shrink-0">
                    <ChartContainer config={chartConfig} className="size-full">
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
                            innerRadius={50}
                            outerRadius={75}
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

                  {/* Legend breakdown list */}
                  <div className="flex flex-col gap-2 flex-1 w-full max-h-48 overflow-y-auto pr-1">
                    {categoryData.slice(0, 6).map((item) => {
                      const pct =
                        currentMonthExpense > 0
                          ? Math.round((item.value / currentMonthExpense) * 100)
                          : 0
                      return (
                        <div
                          key={item.name}
                          className="flex items-center justify-between text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="size-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="truncate font-medium">{item.name}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-muted-foreground">{pct}%</span>
                            <span className="font-semibold">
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
