"use client"

import React, { useState, useEffect, useMemo } from "react"
import { useAuth } from "@/components/auth-provider"
import { AppHeader } from "@/components/app-header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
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
  CheckCircle2,
} from "lucide-react"

export default function ExportPage() {
  const { user } = useAuth()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [accountFilter, setAccountFilter] = useState<string>("all")
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all")
  const [dateFilter, setDateFilter] = useState<"all" | "this_month" | "last_month" | "this_year">("all")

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
            Download your transactions, account balances, and financial records in
            standard formats.
          </p>
        </div>

        {/* Filter Selection Card */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Filter className="size-4 text-primary" />
              <CardTitle className="text-base">Export Scope & Filters</CardTitle>
            </div>
            <CardDescription>
              Select which records to include in your export download
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            {/* Account Filter */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="exp-account">Account</Label>
              <select
                id="exp-account"
                value={accountFilter}
                onChange={(e) => setAccountFilter(e.target.value)}
                className="flex h-9 rounded-2xl border border-transparent bg-input/50 px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">All Accounts ({accounts.length})</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Type Filter */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="exp-type">Transaction Type</Label>
              <select
                id="exp-type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as any)}
                className="flex h-9 rounded-2xl border border-transparent bg-input/50 px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">All Types (Income, Expense, Transfer)</option>
                <option value="expense">Expenses Only</option>
                <option value="income">Income Only</option>
                <option value="transfer">Transfers Only</option>
              </select>
            </div>

            {/* Date Filter */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="exp-date">Date Range</Label>
              <select
                id="exp-date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value as any)}
                className="flex h-9 rounded-2xl border border-transparent bg-input/50 px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">All Time</option>
                <option value="this_month">This Month</option>
                <option value="last_month">Last Month</option>
                <option value="this_year">This Year</option>
              </select>
            </div>
          </CardContent>
          <div className="flex items-center justify-between border-t px-6 py-3 bg-muted/20 text-xs text-muted-foreground">
            <span>
              Matching:{" "}
              <strong className="text-foreground">
                {filteredTransactions.length} transaction(s)
              </strong>
            </span>
            {(accountFilter !== "all" || typeFilter !== "all" || dateFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setAccountFilter("all")
                  setTypeFilter("all")
                  setDateFilter("all")
                }}
                className="text-primary hover:underline"
              >
                Reset to All Data
              </button>
            )}
          </div>
        </Card>

        {/* 4 Format Export Options Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* CSV */}
          <Card className="flex flex-col justify-between p-5 hover:border-primary/50 transition-colors">
            <div>
              <div className="flex size-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 mb-3">
                <FileText className="size-6" />
              </div>
              <h3 className="font-semibold text-base">CSV Format</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Standard comma-separated format compatible with any spreadsheet program.
              </p>
            </div>
            <Button
              className="mt-5 w-full"
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              disabled={loading || filteredTransactions.length === 0}
            >
              <Download data-icon="inline-start" />
              Download CSV
            </Button>
          </Card>

          {/* Excel */}
          <Card className="flex flex-col justify-between p-5 hover:border-primary/50 transition-colors">
            <div>
              <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-3">
                <FileSpreadsheet className="size-6" />
              </div>
              <h3 className="font-semibold text-base">Excel Workbook</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Formatted Microsoft Excel (.xlsx) spreadsheet with structured columns.
              </p>
            </div>
            <Button
              className="mt-5 w-full"
              variant="outline"
              size="sm"
              onClick={handleExportExcel}
              disabled={loading || filteredTransactions.length === 0}
            >
              <Download data-icon="inline-start" />
              Download Excel
            </Button>
          </Card>

          {/* JSON */}
          <Card className="flex flex-col justify-between p-5 hover:border-primary/50 transition-colors">
            <div>
              <div className="flex size-11 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 mb-3">
                <FileJson className="size-6" />
              </div>
              <h3 className="font-semibold text-base">JSON Backup</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Machine-readable structured backup containing accounts and transaction history.
              </p>
            </div>
            <Button
              className="mt-5 w-full"
              variant="outline"
              size="sm"
              onClick={handleExportJSON}
              disabled={loading}
            >
              <Download data-icon="inline-start" />
              Download JSON
            </Button>
          </Card>

          {/* PDF */}
          <Card className="flex flex-col justify-between p-5 hover:border-primary/50 transition-colors">
            <div>
              <div className="flex size-11 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 mb-3">
                <FileDown className="size-6" />
              </div>
              <h3 className="font-semibold text-base">PDF Statement</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Printable financial summary report with header totals and statement ledger.
              </p>
            </div>
            <Button
              className="mt-5 w-full"
              variant="outline"
              size="sm"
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
