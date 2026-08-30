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
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { subscribeToAccounts } from "@/lib/services/account-service"
import { subscribeToTransactions } from "@/lib/services/transaction-service"
import { Account } from "@/types/account"
import { Transaction, TransactionType } from "@/types/transaction"
import {
  exportToCSV,
  exportToExcel,
  exportToJSON,
  exportToPDF,
} from "@/lib/services/import-export-service"
import { formatCurrency } from "@/lib/format"
import { toast } from "sonner"
import {
  Download,
  FileText,
  FileSpreadsheet,
  FileJson,
  FileDown,
  Filter,
} from "lucide-react"

export default function ExportPage() {
  const { user } = useAuth()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [accountFilter, setAccountFilter] = useState<string>("all")
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all")
  const [dateFilter, setDateFilter] = useState<
    "all" | "this_month" | "last_month" | "this_year"
  >("all")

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

  // Filtered Transactions for Export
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

      return true
    })
  }, [transactions, accountFilter, typeFilter, dateFilter])

  // Export handlers
  const handleExportCSV = () => {
    if (filteredTransactions.length === 0) {
      toast.error("No transactions to export")
      return
    }
    exportToCSV(filteredTransactions)
    toast.success("CSV file downloaded")
  }

  const handleExportExcel = () => {
    if (filteredTransactions.length === 0) {
      toast.error("No transactions to export")
      return
    }
    exportToExcel(filteredTransactions)
    toast.success("Excel spreadsheet downloaded")
  }

  const handleExportJSON = () => {
    exportToJSON(filteredTransactions, accounts)
    toast.success("JSON backup file downloaded")
  }

  const handleExportPDF = () => {
    if (filteredTransactions.length === 0) {
      toast.error("No transactions to export")
      return
    }
    exportToPDF(filteredTransactions, accounts)
    toast.success("PDF statement downloaded")
  }

  return (
    <>
      <AppHeader title="Export" />
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
        {/* Header */}
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Export Data</h2>
          <p className="text-sm text-muted-foreground">
            Download your financial records, transactions, and account
            statements.
          </p>
        </div>

        {/* Filter Selection Card */}
        <Card>
          <CardHeader className="border-b pb-3">
            <div className="flex items-center gap-2">
              <Filter className="size-4 text-primary" />
              <CardTitle className="text-sm font-semibold">
                Export Scope & Filters
              </CardTitle>
            </div>
            <CardDescription>
              Select which records to include in your export download
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-4 sm:grid-cols-3">
            {/* Account Filter */}
            <div className="flex flex-col gap-1.5">
              <Label>Account</Label>
              <Select
                items={[
                  { value: "all", label: `All Accounts (${accounts.length})` },
                  ...accounts.map((a) => ({ value: a.id, label: a.name })),
                ]}
                value={accountFilter}
                onValueChange={(val) => setAccountFilter(val ?? "all")}
              >
                <SelectTrigger className="h-8 w-full text-xs">
                  <SelectValue placeholder="All Accounts">
                    {(val) => {
                      if (val === "all")
                        return `All Accounts (${accounts.length})`
                      const a = accounts.find((x) => x.id === val)
                      return a ? a.name : val || "All Accounts"
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    All Accounts ({accounts.length})
                  </SelectItem>
                  {accounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Type Filter */}
            <div className="flex flex-col gap-1.5">
              <Label>Transaction Type</Label>
              <Select
                items={[
                  { value: "all", label: "All Types" },
                  { value: "expense", label: "Expenses Only" },
                  { value: "income", label: "Income Only" },
                  { value: "transfer", label: "Transfers Only" },
                ]}
                value={typeFilter}
                onValueChange={(val) => setTypeFilter((val as any) ?? "all")}
              >
                <SelectTrigger className="h-8 w-full text-xs">
                  <SelectValue placeholder="All Types">
                    {(val) => {
                      if (val === "expense") return "Expenses Only"
                      if (val === "income") return "Income Only"
                      if (val === "transfer") return "Transfers Only"
                      return "All Types"
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="expense">Expenses Only</SelectItem>
                  <SelectItem value="income">Income Only</SelectItem>
                  <SelectItem value="transfer">Transfers Only</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Date Filter */}
            <div className="flex flex-col gap-1.5">
              <Label>Date Range</Label>
              <Select
                items={[
                  { value: "all", label: "All Time" },
                  { value: "this_month", label: "This Month" },
                  { value: "last_month", label: "Last Month" },
                  { value: "this_year", label: "This Year" },
                ]}
                value={dateFilter}
                onValueChange={(val) => setDateFilter((val as any) ?? "all")}
              >
                <SelectTrigger className="h-8 w-full text-xs">
                  <SelectValue placeholder="All Time">
                    {(val) => {
                      if (val === "this_month") return "This Month"
                      if (val === "last_month") return "Last Month"
                      if (val === "this_year") return "This Year"
                      return "All Time"
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="this_month">This Month</SelectItem>
                  <SelectItem value="last_month">Last Month</SelectItem>
                  <SelectItem value="this_year">This Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
          <div className="flex items-center justify-between border-t bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
            <span>
              Matching:{" "}
              <strong className="font-mono text-foreground">
                {filteredTransactions.length}
              </strong>{" "}
              transaction(s)
            </span>
            {(accountFilter !== "all" ||
              typeFilter !== "all" ||
              dateFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setAccountFilter("all")
                  setTypeFilter("all")
                  setDateFilter("all")
                }}
                className="text-xs text-primary hover:underline"
              >
                Reset Filters
              </button>
            )}
          </div>
        </Card>

        {/* 4 Format Export Options Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* CSV */}
          <Card className="flex flex-col justify-between p-4 transition-colors hover:bg-muted/10">
            <div>
              <div className="mb-3 flex size-9 items-center justify-center bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <FileText className="size-5" />
              </div>
              <h3 className="text-sm font-semibold">CSV Format</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Standard comma-separated format compatible with any spreadsheet
                tool.
              </p>
            </div>
            <Button
              className="mt-4 w-full"
              variant="outline"
              size="xs"
              onClick={handleExportCSV}
              disabled={loading || filteredTransactions.length === 0}
            >
              <Download data-icon="inline-start" />
              Download CSV
            </Button>
          </Card>

          {/* Excel */}
          <Card className="flex flex-col justify-between p-4 transition-colors hover:bg-muted/10">
            <div>
              <div className="mb-3 flex size-9 items-center justify-center bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <FileSpreadsheet className="size-5" />
              </div>
              <h3 className="text-sm font-semibold">Excel Workbook</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Microsoft Excel (.xlsx) spreadsheet with structured columns.
              </p>
            </div>
            <Button
              className="mt-4 w-full"
              variant="outline"
              size="xs"
              onClick={handleExportExcel}
              disabled={loading || filteredTransactions.length === 0}
            >
              <Download data-icon="inline-start" />
              Download Excel
            </Button>
          </Card>

          {/* JSON */}
          <Card className="flex flex-col justify-between p-4 transition-colors hover:bg-muted/10">
            <div>
              <div className="mb-3 flex size-9 items-center justify-center bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <FileJson className="size-5" />
              </div>
              <h3 className="text-sm font-semibold">JSON Backup</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Structured JSON backup containing full accounts and transaction
                history.
              </p>
            </div>
            <Button
              className="mt-4 w-full"
              variant="outline"
              size="xs"
              onClick={handleExportJSON}
              disabled={loading}
            >
              <Download data-icon="inline-start" />
              Download JSON
            </Button>
          </Card>

          {/* PDF */}
          <Card className="flex flex-col justify-between p-4 transition-colors hover:bg-muted/10">
            <div>
              <div className="mb-3 flex size-9 items-center justify-center bg-rose-500/10 text-rose-600 dark:text-rose-400">
                <FileDown className="size-5" />
              </div>
              <h3 className="text-sm font-semibold">PDF Statement</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Printable financial summary report with header totals and
                statement ledger.
              </p>
            </div>
            <Button
              className="mt-4 w-full"
              variant="outline"
              size="xs"
              onClick={handleExportPDF}
              disabled={loading || filteredTransactions.length === 0}
            >
              <Download data-icon="inline-start" />
              Download PDF
            </Button>
          </Card>
        </div>
      </div>
    </>
  )
}
