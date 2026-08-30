"use client"

import React, { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { useAuth } from "@/components/auth-provider"
import { AppHeader } from "@/components/app-header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { subscribeToAccounts } from "@/lib/services/account-service"
import { subscribeToCategories } from "@/lib/services/category-service"
import { Account } from "@/types/account"
import { Category } from "@/types/category"
import {
  ParsedImportRow,
  parseFileToRawRows,
  normalizeImportRows,
  executeBatchImport,
} from "@/lib/services/import-export-service"
import { formatCurrency } from "@/lib/format"
import { toast } from "sonner"
import {
  Upload,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Download,
  Trash2,
  RefreshCw,
} from "lucide-react"

export default function ImportPage() {
  const { user } = useAuth()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [targetAccountId, setTargetAccountId] = useState("")

  const [file, setFile] = useState<File | null>(null)
  const [parsedRows, setParsedRows] = useState<ParsedImportRow[]>([])
  const [parsing, setParsing] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importSuccess, setImportSuccess] = useState(false)
  const [importedCount, setImportedCount] = useState(0)

  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!user) return

    const unsubAcc = subscribeToAccounts(user.uid, (data) => {
      setAccounts(data)
      const active = data.filter((a) => a.isActive)
      if (active.length > 0 && !targetAccountId) {
        setTargetAccountId(active[0].id)
      }
    })

    const unsubCat = subscribeToCategories(user.uid, (data) => setCategories(data))

    return () => {
      unsubAcc()
      unsubCat()
    }
  }, [user])

  const activeAccounts = accounts.filter((a) => a.isActive)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    setFile(selectedFile)
    setParsing(true)
    setImportSuccess(false)

    try {
      const rawRows = await parseFileToRawRows(selectedFile)
      if (rawRows.length === 0) {
        toast.error("No data rows found in the selected file")
        setParsedRows([])
      } else {
        const normalized = normalizeImportRows(rawRows)
        setParsedRows(normalized)
        toast.success(`Parsed ${normalized.length} rows successfully`)
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to parse file")
      setParsedRows([])
    } finally {
      setParsing(false)
    }
  }

  const validRowsCount = parsedRows.filter((r) => r.isValid).length
  const invalidRowsCount = parsedRows.filter((r) => !r.isValid).length

  const handleDownloadSample = () => {
    const sampleCSV = `Date,Description,Category,Type,Amount\n2026-08-01,Monthly Salary,Salary,income,65000\n2026-08-05,Supermarket Groceries,Groceries,expense,3200\n2026-08-10,Electricity Bill,Bills,expense,1850\n2026-08-15,Dinner with Friends,Food,expense,950\n2026-08-20,Freelance Project,Freelance,income,15000`

    const blob = new Blob([sampleCSV], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.setAttribute("href", url)
    link.setAttribute("download", "banklog-sample-import.csv")
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleExecuteImport = async () => {
    if (!user) return
    if (!targetAccountId) {
      toast.error("Please select a target account for the import")
      return
    }
    if (validRowsCount === 0) {
      toast.error("No valid rows to import")
      return
    }

    const selectedAcc = accounts.find((a) => a.id === targetAccountId)

    setImporting(true)
    try {
      const result = await executeBatchImport(
        user.uid,
        targetAccountId,
        selectedAcc?.name || "Account",
        parsedRows
      )

      setImportedCount(result.successCount)
      setImportSuccess(true)
      toast.success(
        `Successfully imported ${result.successCount} transactions into ${selectedAcc?.name}`
      )
    } catch (err: any) {
      toast.error(err.message || "Import failed")
    } finally {
      setImporting(false)
    }
  }

  const handleReset = () => {
    setFile(null)
    setParsedRows([])
    setImportSuccess(false)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  return (
    <>
      <AppHeader title="Import" />
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Import Data</h2>
            <p className="text-sm text-muted-foreground">
              Import transactions from CSV or Excel (.xlsx) files with instant preview.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={handleDownloadSample}>
            <Download data-icon="inline-start" />
            Download Sample CSV
          </Button>
        </div>

        {/* Step 1: Account Selection & File Upload */}
        {!importSuccess && (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Target Account Selector */}
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-base">1. Destination Account</CardTitle>
                <CardDescription>
                  Select the account to assign imported records
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <Label htmlFor="import-target-acc">Target Account</Label>
                <select
                  id="import-target-acc"
                  value={targetAccountId}
                  onChange={(e) => setTargetAccountId(e.target.value)}
                  className="flex h-10 w-full rounded-2xl border border-transparent bg-input/50 px-3 py-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {activeAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({formatCurrency(acc.currentBalance, acc.currency)})
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground mt-1">
                  Imported income and expenses will automatically update this account's balance.
                </p>
              </CardContent>
            </Card>

            {/* Upload Zone */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">2. Upload Spreadsheet File</CardTitle>
                <CardDescription>
                  Supports .csv and .xlsx spreadsheet formats
                </CardDescription>
              </CardHeader>
              <CardContent>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv, .xlsx, .xls"
                  onChange={handleFileChange}
                  className="hidden"
                  id="import-file-input"
                />

                {!file ? (
                  <label
                    htmlFor="import-file-input"
                    className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-8 text-center cursor-pointer hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Upload className="size-6" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm">
                        Click to upload CSV or Excel spreadsheet
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Automatic column mapping for Date, Amount, Description, and Category
                      </p>
                    </div>
                  </label>
                ) : (
                  <div className="flex items-center justify-between rounded-2xl border bg-muted/20 p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <FileSpreadsheet className="size-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{file.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {(file.size / 1024).toFixed(1)} KB • {parsedRows.length} rows parsed
                        </p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon-sm" onClick={handleReset}>
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Success Banner */}
        {importSuccess && (
          <Card className="border-emerald-500/30 bg-emerald-500/5 p-8 text-center flex flex-col items-center justify-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 mb-3">
              <CheckCircle2 className="size-6" />
            </div>
            <h3 className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
              Import Completed!
            </h3>
            <p className="text-sm text-muted-foreground max-w-md mt-1">
              Successfully created {importedCount} transactions and adjusted the
              account balance.
            </p>
            <div className="mt-6 flex gap-3">
              <Button
                render={<Link href="/transactions" />}
                nativeButton={false}
              >
                View Transactions
              </Button>
              <Button variant="outline" onClick={handleReset}>
                Import Another File
              </Button>
            </div>
          </Card>
        )}

        {/* Preview Table */}
        {!importSuccess && parsedRows.length > 0 && (
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3">
              <div>
                <CardTitle className="text-base">Preview & Validation</CardTitle>
                <CardDescription>
                  Review rows before finalizing import to account
                </CardDescription>
              </div>

              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="gap-1 text-emerald-600 bg-emerald-500/10">
                  <CheckCircle2 className="size-3" /> {validRowsCount} Valid
                </Badge>
                {invalidRowsCount > 0 && (
                  <Badge variant="outline" className="gap-1 text-rose-600 border-rose-500/30">
                    <AlertCircle className="size-3" /> {invalidRowsCount} Invalid
                  </Badge>
                )}
                <Button
                  onClick={handleExecuteImport}
                  disabled={importing || validRowsCount === 0}
                  size="sm"
                  className="ml-2"
                >
                  {importing
                    ? "Importing..."
                    : `Confirm Import (${validRowsCount} Rows)`}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="pb-2.5 font-medium">#</th>
                      <th className="pb-2.5 font-medium">Date</th>
                      <th className="pb-2.5 font-medium">Description</th>
                      <th className="pb-2.5 font-medium">Type</th>
                      <th className="pb-2.5 font-medium">Category</th>
                      <th className="pb-2.5 font-medium text-right">Amount</th>
                      <th className="pb-2.5 font-medium text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {parsedRows.slice(0, 50).map((row, index) => (
                      <tr
                        key={index}
                        className={!row.isValid ? "bg-rose-500/5 text-rose-700" : ""}
                      >
                        <td className="py-2.5 text-muted-foreground">{row.index}</td>
                        <td className="py-2.5">{row.date}</td>
                        <td className="py-2.5 font-medium max-w-[200px] truncate">
                          {row.description}
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${
                              row.type === "income"
                                ? "bg-emerald-500/10 text-emerald-600"
                                : "bg-rose-500/10 text-rose-600"
                            }`}
                          >
                            {row.type}
                          </span>
                        </td>
                        <td className="py-2.5">
                          <span className="truncate max-w-[120px] inline-block">
                            {row.category}
                          </span>
                        </td>
                        <td
                          className={`py-2.5 text-right font-semibold ${
                            row.type === "income" ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {row.amount !== null ? formatCurrency(row.amount) : "-"}
                        </td>
                        <td className="py-2.5 text-center">
                          {row.isValid ? (
                            <CheckCircle2 className="size-4 text-emerald-600 inline" />
                          ) : (
                            <span className="text-[10px] text-rose-600 font-medium">
                              {row.error}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {parsedRows.length > 50 && (
                <p className="text-xs text-muted-foreground text-center pt-3 border-t">
                  Showing first 50 rows of {parsedRows.length} total rows.
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </>
  )
}
