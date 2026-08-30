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
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { subscribeToAccounts } from "@/lib/services/account-service"
import { subscribeToTransactions } from "@/lib/services/transaction-service"
import { Account } from "@/types/account"
import { Transaction } from "@/types/transaction"
import { formatCurrency } from "@/lib/format"
import { exportToPDF } from "@/lib/services/import-export-service"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import {
  ArrowDownLeft,
  ArrowUpRight,
  Scale,
  TrendingUp,
  PieChart as PieChartIcon,
  BarChart3,
  Calendar,
  Landmark,
  Download,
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
  "#14b8a6",
  "#f43f5e",
  "#8b5cf6",
]

const chartBarConfig: ChartConfig = {
  income: {
    label: "Income",
    color: "#059669",
  },
  expense: {
    label: "Expenses",
    color: "#e11d48",
  },
}

export default function ReportsPage() {
  const { user } = useAuth()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<
    "6_months" | "12_months" | "all_time"
  >("6_months")

  useEffect(() => {
    if (!user) return

    setLoading(true)
    let accLoaded = false
    let txLoaded = false

    const check = () => {
      if (accLoaded && txLoaded) setLoading(false)
    }

    const unsubAcc = subscribeToAccounts(
      user.uid,
      (data) => {
        setAccounts(data)
        accLoaded = true
        check()
      },
      () => {
        accLoaded = true
        check()
      }
    )

    const unsubTx = subscribeToTransactions(
      user.uid,
      (data) => {
        setTransactions(data)
        txLoaded = true
        check()
      },
      () => {
        txLoaded = true
        check()
      }
    )

    return () => {
      unsubAcc()
      unsubTx()
    }
  }, [user])

  // Filter transactions according to selected range
  const filteredTransactions = useMemo(() => {
    if (timeRange === "all_time") return transactions

    const now = new Date()
    const monthsLimit = timeRange === "6_months" ? 6 : 12
    const cutoff = new Date(
      now.getFullYear(),
      now.getMonth() - monthsLimit + 1,
      1
    ).getTime()

    return transactions.filter((tx) => tx.date >= cutoff)
  }, [transactions, timeRange])

  // Aggregate monthly data
  const monthlyData = useMemo(() => {
    const monthsMap: Record<
      string,
      {
        month: string
        sortKey: string
        income: number
        expense: number
        net: number
      }
    > = {}

    const now = new Date()
    const numMonths =
      timeRange === "6_months" ? 6 : timeRange === "12_months" ? 12 : 24

    for (let i = numMonths - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      const monthLabel = d.toLocaleString("default", {
        month: "short",
        year: "2-digit",
      })
      monthsMap[sortKey] = {
        month: monthLabel,
        sortKey,
        income: 0,
        expense: 0,
        net: 0,
      }
    }

    filteredTransactions.forEach((tx) => {
      const d = new Date(tx.date)
      const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      if (monthsMap[sortKey]) {
        if (tx.type === "income") {
          monthsMap[sortKey].income += tx.amount
        } else if (tx.type === "expense") {
          monthsMap[sortKey].expense += tx.amount
        }
      }
    })

    const list = Object.values(monthsMap).sort((a, b) =>
      a.sortKey.localeCompare(b.sortKey)
    )
    list.forEach((m) => {
      m.net = m.income - m.expense
    })

    return list
  }, [filteredTransactions, timeRange])

  // Period Summary Metrics
  const { periodIncome, periodExpense, periodNet, savingsRate } =
    useMemo(() => {
      let inc = 0
      let exp = 0

      filteredTransactions.forEach((tx) => {
        if (tx.type === "income") inc += tx.amount
        else if (tx.type === "expense") exp += tx.amount
      })

      const net = inc - exp
      const rate = inc > 0 ? Math.round((net / inc) * 100) : 0

      return {
        periodIncome: inc,
        periodExpense: exp,
        periodNet: net,
        savingsRate: rate,
      }
    }, [filteredTransactions])

  // Category Breakdown Data
  const categoryData = useMemo(() => {
    const map: Record<string, { total: number; count: number }> = {}

    filteredTransactions.forEach((tx) => {
      if (tx.type === "expense") {
        const cat = tx.category || "Other"
        if (!map[cat]) map[cat] = { total: 0, count: 0 }
        map[cat].total += tx.amount
        map[cat].count += 1
      }
    })

    const items = Object.entries(map)
      .map(([name, stat], idx) => ({
        name,
        value: stat.total,
        count: stat.count,
        color: CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length],
      }))
      .sort((a, b) => b.value - a.value)

    return items
  }, [filteredTransactions])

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

  // Account Distribution Data
  const accountDistribution = useMemo(() => {
    const active = accounts.filter((a) => a.isActive)
    return active
      .map((acc) => ({
        name: acc.name,
        value: Math.max(0, acc.currentBalance),
        color: acc.color || "#2563eb",
      }))
      .sort((a, b) => b.value - a.value)
  }, [accounts])

  const accountChartConfig = useMemo(() => {
    const cfg: ChartConfig = {}
    accountDistribution.forEach((item) => {
      cfg[item.name] = {
        label: item.name,
        color: item.color,
      }
    })
    return cfg
  }, [accountDistribution])

  const handleExportPDF = () => {
    if (filteredTransactions.length === 0) return
    exportToPDF(
      filteredTransactions,
      accounts,
      `BankLog Financial Report (${timeRange.replace("_", " ")})`
    )
  }

  return (
    <>
      <AppHeader
        title="Reports"
        action={
          <Button
            size="xs"
            variant="outline"
            onClick={handleExportPDF}
            disabled={loading || filteredTransactions.length === 0}
            className="hidden sm:inline-flex"
          >
            <Download data-icon="inline-start" />
            Export PDF
          </Button>
        }
      />
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
        {/* Header & Time Range Filter */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Reports</h2>
            <p className="text-sm text-muted-foreground">
              Analyze historical cash flow, spending distribution, and savings
              rate.
            </p>
          </div>

          {/* Time range tabs */}
          <div className="inline-flex self-start border bg-muted/40 p-0.5 sm:self-auto">
            <button
              type="button"
              onClick={() => setTimeRange("6_months")}
              className={`px-3 py-1 text-xs font-medium transition-all ${
                timeRange === "6_months"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Last 6 Months
            </button>
            <button
              type="button"
              onClick={() => setTimeRange("12_months")}
              className={`px-3 py-1 text-xs font-medium transition-all ${
                timeRange === "12_months"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              12 Months
            </button>
            <button
              type="button"
              onClick={() => setTimeRange("all_time")}
              className={`px-3 py-1 text-xs font-medium transition-all ${
                timeRange === "all_time"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All Time
            </button>
          </div>
        </div>

        {/* Period Summary Metric Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Period Income
              </CardTitle>
              <ArrowDownLeft className="size-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="font-mono text-2xl font-bold tracking-tight text-emerald-600 tabular-nums dark:text-emerald-400">
                {loading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  formatCurrency(periodIncome)
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Total revenue recorded
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Period Expenses
              </CardTitle>
              <ArrowUpRight className="size-4 text-rose-600" />
            </CardHeader>
            <CardContent>
              <div className="font-mono text-2xl font-bold tracking-tight text-rose-600 tabular-nums dark:text-rose-400">
                {loading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  formatCurrency(periodExpense)
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Total outflow recorded
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Net Period Savings
              </CardTitle>
              <Scale className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div
                className={`font-mono text-2xl font-bold tracking-tight tabular-nums ${
                  periodNet >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {loading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  `${periodNet >= 0 ? "+" : ""}${formatCurrency(periodNet)}`
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Income minus expenses
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Savings Rate
              </CardTitle>
              <TrendingUp className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div
                className={`font-mono text-2xl font-bold tracking-tight tabular-nums ${
                  savingsRate >= 20
                    ? "text-emerald-600 dark:text-emerald-400"
                    : savingsRate >= 0
                      ? "text-foreground"
                      : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {loading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  `${savingsRate}%`
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Retained income percentage
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row 1: Monthly Income vs Expenses Comparison */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-base">
                Monthly Income vs Expenses
              </CardTitle>
              <CardDescription>
                Historical comparison of earnings and outlays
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
            ) : monthlyData.length === 0 ? (
              <div className="flex flex-col items-center justify-center bg-muted/20 p-10 text-center">
                <p className="text-xs text-muted-foreground">
                  No transaction history in this period.
                </p>
              </div>
            ) : (
              <ChartContainer config={chartBarConfig} className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlyData}
                    margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
                  >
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
                    <Bar dataKey="income" fill="#059669" maxBarSize={28} />
                    <Bar dataKey="expense" fill="#e11d48" maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        {/* Charts Row 2: Category Breakdown & Account Balances */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Spending by Category */}
          <Card className="flex flex-col">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <PieChartIcon className="size-4 text-primary" />
                <div>
                  <CardTitle className="text-sm font-semibold">
                    Spending by Category
                  </CardTitle>
                  <CardDescription>Period expense distribution</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              {loading ? (
                <Skeleton className="h-56 w-full" />
              ) : categoryData.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center bg-muted/20 p-10 text-center">
                  <p className="text-xs text-muted-foreground">
                    No expense data in this period.
                  </p>
                </div>
              ) : (
                <>
                  <div className="h-48 w-full">
                    <ChartContainer
                      config={categoryChartConfig}
                      className="h-full w-full"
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
                            innerRadius={46}
                            outerRadius={72}
                            paddingAngle={3}
                          >
                            {categoryData.map((entry, index) => (
                              <Cell key={`cat-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </div>

                  {/* Category Table */}
                  <div className="flex max-h-44 flex-col gap-1 overflow-y-auto border-t pt-2">
                    {categoryData.map((item) => {
                      const pct =
                        periodExpense > 0
                          ? Math.round((item.value / periodExpense) * 100)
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
                            <span className="shrink-0 text-muted-foreground">
                              ({item.count} tx)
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
                </>
              )}
            </CardContent>
          </Card>

          {/* Account Balance Distribution */}
          <Card className="flex flex-col">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Landmark className="size-4 text-primary" />
                <div>
                  <CardTitle className="text-sm font-semibold">
                    Account Asset Distribution
                  </CardTitle>
                  <CardDescription>
                    Current balance proportion across accounts
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              {loading ? (
                <Skeleton className="h-56 w-full" />
              ) : accountDistribution.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center bg-muted/20 p-10 text-center">
                  <p className="text-xs text-muted-foreground">
                    No active accounts available.
                  </p>
                </div>
              ) : (
                <>
                  <div className="h-48 w-full">
                    <ChartContainer
                      config={accountChartConfig}
                      className="h-full w-full"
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
                            data={accountDistribution}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={46}
                            outerRadius={72}
                            paddingAngle={3}
                          >
                            {accountDistribution.map((entry, index) => (
                              <Cell key={`acc-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </div>

                  <div className="flex max-h-44 flex-col gap-1 overflow-y-auto border-t pt-2">
                    {accountDistribution.map((item) => {
                      const totalAccBal = accountDistribution.reduce(
                        (s, a) => s + a.value,
                        0
                      )
                      const pct =
                        totalAccBal > 0
                          ? Math.round((item.value / totalAccBal) * 100)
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
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Monthly Summary Breakdown Table */}
        <Card className="overflow-hidden">
          <CardHeader className="border-b pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="size-4 text-primary" />
              <div>
                <CardTitle className="text-sm font-semibold">
                  Monthly Breakdown
                </CardTitle>
                <CardDescription>
                  Comprehensive historical view by calendar month
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex flex-col gap-2 p-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Month</TableHead>
                    <TableHead className="text-right">Income</TableHead>
                    <TableHead className="text-right">Expenses</TableHead>
                    <TableHead className="text-right">Net Change</TableHead>
                    <TableHead className="text-right">Savings Rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {monthlyData
                    .slice()
                    .reverse()
                    .map((row) => {
                      const rate =
                        row.income > 0
                          ? Math.round((row.net / row.income) * 100)
                          : 0

                      return (
                        <TableRow key={row.month} className="hover:bg-muted/40">
                          <TableCell className="text-xs font-medium">
                            {row.month}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs text-emerald-600 tabular-nums dark:text-emerald-400">
                            {formatCurrency(row.income)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs text-rose-600 tabular-nums dark:text-rose-400">
                            {formatCurrency(row.expense)}
                          </TableCell>
                          <TableCell
                            className={`text-right font-mono text-xs font-bold tabular-nums ${
                              row.net >= 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {row.net >= 0 ? "+" : ""}
                            {formatCurrency(row.net)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge
                              variant={rate >= 0 ? "outline" : "secondary"}
                              className="px-1.5 py-0 text-[10px]"
                            >
                              {rate}%
                            </Badge>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
