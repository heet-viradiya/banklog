"use client"

import React, { useState, useEffect, useMemo } from "react"
import { useAuth } from "@/components/auth-provider"
import { AppHeader } from "@/components/app-header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { subscribeToAccounts } from "@/lib/services/account-service"
import { subscribeToTransactions } from "@/lib/services/transaction-service"
import { Account } from "@/types/account"
import { Transaction } from "@/types/transaction"
import { formatCurrency } from "@/lib/format"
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
  LineChart,
  Line,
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
    label: "Expense",
    color: "#e11d48",
  },
  net: {
    label: "Net Change",
    color: "#2563eb",
  },
}

export default function ReportsPage() {
  const { user } = useAuth()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<"6_months" | "12_months" | "all">("6_months")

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
      (err) => {
        console.error(err)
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
      (err) => {
        console.error(err)
        txLoaded = true
        check()
      }
    )

    return () => {
      unsubAcc()
      unsubTx()
    }
  }, [user])

  // Filtered transactions by selected time range
  const { filteredTransactions, monthsList } = useMemo(() => {
    const now = new Date()
    const monthsCount = timeRange === "6_months" ? 6 : timeRange === "12_months" ? 12 : 36
    const months: { label: string; year: number; month: number }[] = []

    for (let i = monthsCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const label = d.toLocaleString("en-IN", { month: "short", year: "2-digit" })
      months.push({ label, year: d.getFullYear(), month: d.getMonth() })
    }

    const earliestAllowed = new Date(
      now.getFullYear(),
      now.getMonth() - (monthsCount - 1),
      1
    ).getTime()

    const filtered = transactions.filter((tx) => {
      if (timeRange === "all") return true
      return tx.date >= earliestAllowed
    })

    return { filteredTransactions: filtered, monthsList: months }
  }, [transactions, timeRange])

  // Monthly data array for Bar / Line charts
  const monthlyData = useMemo(() => {
    return monthsList.map((m) => {
      let income = 0
      let expense = 0

      filteredTransactions.forEach((tx) => {
        const txDate = new Date(tx.date)
        if (txDate.getFullYear() === m.year && txDate.getMonth() === m.month) {
          if (tx.type === "income") income += tx.amount
          else if (tx.type === "expense") expense += tx.amount
        }
      })

      return {
        month: m.label,
        income,
        expense,
        net: income - expense,
      }
    })
  }, [monthsList, filteredTransactions])

  // Period Aggregate Metrics
  const { periodIncome, periodExpense, periodNet, periodSavingsRate } = useMemo(() => {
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
      periodSavingsRate: rate,
    }
  }, [filteredTransactions])

  // Category breakdown for selected period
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

  return (
    <>
      <AppHeader title="Reports" />
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
        {/* Header & Time Range Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Financial Reports</h2>
            <p className="text-sm text-muted-foreground">
              Analyze historical income, expenses, category spending, and account trends.
            </p>
          </div>

          {/* Time range pills */}
          <div className="inline-flex rounded-xl border bg-muted/40 p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setTimeRange("6_months")}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-all ${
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
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-all ${
                timeRange === "12_months"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              12 Months
            </button>
            <button
              type="button"
              onClick={() => setTimeRange("all")}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-all ${
                timeRange === "all"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All Time
            </button>
          </div>
        </div>

        {/* Period Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-emerald-500/5 border-emerald-500/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Period Income
              </CardDescription>
              <ArrowDownLeft className="size-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                {loading ? <Skeleton className="h-8 w-24" /> : formatCurrency(periodIncome)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Total earnings in period</p>
            </CardContent>
          </Card>

          <Card className="bg-rose-500/5 border-rose-500/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium text-rose-700 dark:text-rose-400">
                Period Expenses
              </CardDescription>
              <ArrowUpRight className="size-4 text-rose-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
                {loading ? <Skeleton className="h-8 w-24" /> : formatCurrency(periodExpense)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Total spending in period</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">Net Savings</CardDescription>
              <Scale className="size-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div
                className={`text-2xl font-bold tracking-tight ${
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
              <p className="text-xs text-muted-foreground mt-1">Income minus expenses</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">Savings Rate</CardDescription>
              <TrendingUp className="size-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">
                {loading ? <Skeleton className="h-8 w-16" /> : `${periodSavingsRate}%`}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Of total earned income</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row 1: Income vs Expense Bar Chart */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <BarChart3 className="size-5 text-primary" />
              <div>
                <CardTitle className="text-base">Income vs Expenses Comparison</CardTitle>
                <CardDescription>Monthly comparison of income and expenses</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            {loading ? (
              <Skeleton className="h-72 w-full rounded-xl" />
            ) : (
              <ChartContainer config={chartBarConfig} className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v) => `₹${v >= 1000 ? `${v / 1000}k` : v}`} />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(val) => formatCurrency(Number(val))}
                        />
                      }
                    />
                    <Bar dataKey="income" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={32} />
                    <Bar dataKey="expense" fill="#e11d48" radius={[6, 6, 0, 0]} maxBarSize={32} />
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
                <PieChartIcon className="size-5 text-primary" />
                <div>
                  <CardTitle className="text-base">Spending by Category</CardTitle>
                  <CardDescription>Period expense distribution</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 flex-1">
              {loading ? (
                <Skeleton className="h-64 w-full rounded-xl" />
              ) : categoryData.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 text-center bg-muted/20 rounded-2xl flex-1">
                  <p className="text-xs text-muted-foreground">No expense data in this period.</p>
                </div>
              ) : (
                <>
                  <div className="h-52 w-full">
                    <ChartContainer config={categoryChartConfig} className="h-full w-full">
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
                            outerRadius={80}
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
                  <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto border-t pt-2">
                    {categoryData.map((item) => {
                      const pct =
                        periodExpense > 0
                          ? Math.round((item.value / periodExpense) * 100)
                          : 0
                      return (
                        <div
                          key={item.name}
                          className="flex items-center justify-between text-xs py-1"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="size-2.5 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="font-medium">{item.name}</span>
                            <span className="text-muted-foreground">
                              ({item.count} tx)
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">{pct}%</span>
                            <span className="font-semibold">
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
                <Landmark className="size-5 text-primary" />
                <div>
                  <CardTitle className="text-base">Account Asset Distribution</CardTitle>
                  <CardDescription>Current balance proportion across accounts</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 flex-1">
              {loading ? (
                <Skeleton className="h-64 w-full rounded-xl" />
              ) : accountDistribution.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 text-center bg-muted/20 rounded-2xl flex-1">
                  <p className="text-xs text-muted-foreground">No active accounts available.</p>
                </div>
              ) : (
                <>
                  <div className="h-52 w-full">
                    <ChartContainer config={accountChartConfig} className="h-full w-full">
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
                            innerRadius={50}
                            outerRadius={80}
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

                  <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto border-t pt-2">
                    {accountDistribution.map((item) => {
                      const totalAccBal = accountDistribution.reduce((s, a) => s + a.value, 0)
                      const pct = totalAccBal > 0 ? Math.round((item.value / totalAccBal) * 100) : 0
                      return (
                        <div
                          key={item.name}
                          className="flex items-center justify-between text-xs py-1"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="size-2.5 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="font-medium">{item.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">{pct}%</span>
                            <span className="font-semibold">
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
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Calendar className="size-5 text-primary" />
              <div>
                <CardTitle className="text-base">Monthly Summary Breakdown</CardTitle>
                <CardDescription>Comprehensive historical view by month</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex flex-col gap-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-10 w-full rounded-xl" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="pb-3 font-medium">Month</th>
                      <th className="pb-3 font-medium text-right">Income</th>
                      <th className="pb-3 font-medium text-right">Expenses</th>
                      <th className="pb-3 font-medium text-right">Net Change</th>
                      <th className="pb-3 font-medium text-right">Savings Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {monthlyData.slice().reverse().map((row) => {
                      const rate =
                        row.income > 0
                          ? Math.round((row.net / row.income) * 100)
                          : 0

                      return (
                        <tr key={row.month} className="hover:bg-muted/30">
                          <td className="py-3 font-semibold">{row.month}</td>
                          <td className="py-3 text-right font-medium text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(row.income)}
                          </td>
                          <td className="py-3 text-right font-medium text-rose-600 dark:text-rose-400">
                            {formatCurrency(row.expense)}
                          </td>
                          <td
                            className={`py-3 text-right font-bold ${
                              row.net >= 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {row.net >= 0 ? "+" : ""}
                            {formatCurrency(row.net)}
                          </td>
                          <td className="py-3 text-right">
                            <Badge
                              variant={rate >= 0 ? "secondary" : "outline"}
                              className="text-[10px] px-1.5 py-0"
                            >
                              {rate}%
                            </Badge>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
