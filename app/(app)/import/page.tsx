"use client"

import React, { useState, useEffect, useRef } from "react"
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
import { Label } from "@/components/ui/label"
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
  CheckCircle2,
  AlertCircle,
  Download,
  Trash2,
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

    const unsubCat = subscribeToCategories(user.uid, (data) =>
      setCategories(data)
    )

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
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Import Transactions
            </h2>
            <p className="text-sm text-muted-foreground">
              Import transactions from CSV or Excel (.xlsx) files with instant
              preview.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={handleDownloadSample}>
            <Download data-icon="inline-start" />
            Download Sample CSV
          </Button>
        </div>

        {/* Step 1 & 2: Account Selection & Upload */}
        {!importSuccess && (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Target Account Selector */}
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-sm font-semibold">
                  1. Destination Account
                </CardTitle>
                <CardDescription>
                  Select the account to assign imported records
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <Label>Target Account</Label>
                <Select
                  items={activeAccounts.map((a) => ({
                    value: a.id,
                    label: `${a.name} (${formatCurrency(a.currentBalance, a.currency)})`,
                  }))}
                  value={targetAccountId}
                  onValueChange={(val) => setTargetAccountId(val ?? "")}
                >
                  <SelectTrigger className="h-8 w-full text-xs">
                    <SelectValue placeholder="Select Destination Account">
                      {(val) => {
                        const a = activeAccounts.find((x) => x.id === val)
                        return a
                          ? `${a.name} (${formatCurrency(a.currentBalance, a.currency)})`
                          : val || "Select Destination Account"
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {activeAccounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.name} (
                        {formatCurrency(acc.currentBalance, acc.currency)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="mt-1 text-xs text-muted-foreground">
                  Imported income and expenses will automatically update this
                  account's balance.
                </p>
              </CardContent>
            </Card>

            {/* Upload Zone */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-sm font-semibold">
                  2. Upload Spreadsheet File
                </CardTitle>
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
                    className="flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed p-8 text-center transition-colors hover:bg-muted/30"
                  >
                    <div className="flex size-10 items-center justify-center bg-primary/10 text-primary">
                      <Upload className="size-5" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold">
                        Click to select CSV or Excel spreadsheet
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Automatic column mapping for Date, Amount, Description,
                        and Category
                      </p>
                    </div>
                  </label>
                ) : (
                  <div className="flex items-center justify-between border p-3">
                    <div className="flex items-center gap-2.5">
                      <FileSpreadsheet className="size-5 text-primary" />
                      <div>
                        <p className="text-xs font-medium">{file.name}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {(file.size / 1024).toFixed(1)} KB •{" "}
                          {parsedRows.length} rows parsed
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={handleReset}
                    >
                      <Trash2 className="size-3.5 text-destructive" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Success Banner */}
        {importSuccess && (
          <Card className="flex flex-col items-center justify-center p-8 text-center">
            <div className="mb-3 flex size-10 items-center justify-center bg-emerald-500/10 text-emerald-600">
              <CheckCircle2 className="size-5" />
            </div>
            <h3 className="text-base font-bold text-emerald-700 dark:text-emerald-400">
              Import Completed
            </h3>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              Successfully created {importedCount} transactions and adjusted the
              account balance.
            </p>
            <div className="mt-5 flex gap-2">
              <Button
                size="sm"
                render={<Link href="/transactions" />}
                nativeButton={false}
              >
                View Transactions
              </Button>
              <Button size="sm" variant="outline" onClick={handleReset}>
                Import Another File
              </Button>
            </div>
          </Card>
        )}

        {/* Preview Table */}
        {!importSuccess && parsedRows.length > 0 && (
          <Card className="overflow-hidden">
            <CardHeader className="flex flex-col gap-3 border-b pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">
                  Preview & Validation
                </CardTitle>
                <CardDescription>
                  Review rows before finalizing import to account
                </CardDescription>
              </div>

              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="gap-1 border-emerald-500/30 text-emerald-600"
                >
                  <CheckCircle2 className="size-3" /> {validRowsCount} Valid
                </Badge>
                {invalidRowsCount > 0 && (
                  <Badge variant="destructive" className="gap-1">
                    <AlertCircle className="size-3" /> {invalidRowsCount}{" "}
                    Invalid
                  </Badge>
                )}
                <Button
                  onClick={handleExecuteImport}
                  disabled={importing || validRowsCount === 0}
                  size="xs"
                  className="ml-2"
                >
                  {importing
                    ? "Importing..."
                    : `Confirm Import (${validRowsCount} Rows)`}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">#</TableHead>
                    <TableHead className="w-[110px]">Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="w-[90px]">Type</TableHead>
                    <TableHead className="w-[140px]">Category</TableHead>
                    <TableHead className="w-[120px] text-right">
                      Amount
                    </TableHead>
                    <TableHead className="w-[90px] text-center">
                      Status
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedRows.slice(0, 50).map((row, index) => (
                    <TableRow
                      key={index}
                      className={
                        !row.isValid
                          ? "bg-rose-500/5 text-rose-700 hover:bg-rose-500/10"
                          : "hover:bg-muted/40"
                      }
                    >
                      <TableCell className="font-mono text-[11px] text-muted-foreground">
                        {row.index}
                      </TableCell>
                      <TableCell className="font-mono text-[11px] text-muted-foreground">
                        {row.date}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate text-xs font-medium">
                        {row.description}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-block px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                            row.type === "income"
                              ? "bg-emerald-500/10 text-emerald-600"
                              : "bg-rose-500/10 text-rose-600"
                          }`}
                        >
                          {row.type}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs">
                        <span className="inline-block max-w-[120px] truncate">
                          {row.category}
                        </span>
                      </TableCell>
                      <TableCell
                        className={`text-right font-mono text-xs font-bold tabular-nums ${
                          row.type === "income"
                            ? "text-emerald-600"
                            : "text-rose-600"
                        }`}
                      >
                        {row.amount !== null ? formatCurrency(row.amount) : "-"}
                      </TableCell>
                      <TableCell className="text-center">
                        {row.isValid ? (
                          <CheckCircle2 className="inline size-3.5 text-emerald-600" />
                        ) : (
                          <span className="text-[10px] font-medium text-rose-600">
                            {row.error}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {parsedRows.length > 50 && (
                <p className="border-t py-2.5 text-center text-xs text-muted-foreground">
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
