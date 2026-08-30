import * as XLSX from "xlsx"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import { Transaction } from "@/types/transaction"
import { Account } from "@/types/account"
import { formatCurrency, formatDate } from "@/lib/format"
import { createTransaction } from "@/lib/services/transaction-service"

export interface ParsedImportRow {
  index: number
  date: string
  dateTimestamp: number | null
  description: string
  amount: number | null
  type: "income" | "expense" | "transfer"
  category: string
  isValid: boolean
  error?: string
}

export function parseFileToRawRows(file: File): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = e.target?.result
        const workbook = XLSX.read(data, { type: "binary", cellDates: true })
        const firstSheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[firstSheetName]
        const json = XLSX.utils.sheet_to_json(worksheet, { defval: "" })
        resolve(json)
      } catch (err) {
        reject(
          new Error(
            "Failed to parse spreadsheet file. Please verify file format."
          )
        )
      }
    }
    reader.onerror = () => reject(new Error("Failed to read file"))
    reader.readAsBinaryString(file)
  })
}

export function normalizeImportRows(rawRows: any[]): ParsedImportRow[] {
  return rawRows.map((row, idx) => {
    // Look for common column name variants (case-insensitive)
    const keys = Object.keys(row)
    const findKey = (candidates: string[]) =>
      keys.find((k) => candidates.includes(k.toLowerCase().trim()))

    const dateKey = findKey([
      "date",
      "transaction date",
      "tx date",
      "value date",
      "posted date",
      "time",
    ])
    const descKey = findKey([
      "description",
      "narrative",
      "narration",
      "details",
      "remarks",
      "memo",
      "title",
      "particulars",
    ])
    const amountKey = findKey(["amount", "total", "net", "value", "amt"])
    const debitKey = findKey(["debit", "withdrawal", "dr", "expense", "spent"])
    const creditKey = findKey(["credit", "deposit", "cr", "income", "received"])
    const typeKey = findKey([
      "type",
      "transaction type",
      "tx type",
      "dr/cr",
      "d/c",
    ])
    const catKey = findKey(["category", "tag", "expense type", "head"])

    let rawDate = dateKey ? row[dateKey] : ""
    let rawDesc = descKey ? String(row[descKey]).trim() : ""
    let rawCat = catKey ? String(row[catKey]).trim() : "Other"
    let rawType: "income" | "expense" | "transfer" = "expense"
    let rawAmount: number | null = null

    // Determine amount and type
    if (debitKey && row[debitKey] && Number(row[debitKey]) > 0) {
      rawAmount = Math.abs(Number(row[debitKey]))
      rawType = "expense"
    } else if (creditKey && row[creditKey] && Number(row[creditKey]) > 0) {
      rawAmount = Math.abs(Number(row[creditKey]))
      rawType = "income"
    } else if (amountKey && row[amountKey] !== "") {
      const parsed = parseFloat(
        String(row[amountKey]).replace(/[^0-9.-]+/g, "")
      )
      if (!isNaN(parsed)) {
        if (parsed < 0) {
          rawAmount = Math.abs(parsed)
          rawType = "expense"
        } else {
          rawAmount = parsed
          // Check type column if present
          if (typeKey && String(row[typeKey]).toLowerCase().includes("in")) {
            rawType = "income"
          } else if (
            typeKey &&
            String(row[typeKey]).toLowerCase().includes("cr")
          ) {
            rawType = "income"
          } else if (
            typeKey &&
            String(row[typeKey]).toLowerCase().includes("tr")
          ) {
            rawType = "transfer"
          } else {
            rawType = "expense"
          }
        }
      }
    }

    // Parse date
    let dateTimestamp: number | null = null
    let formattedDate = ""

    if (rawDate instanceof Date && !isNaN(rawDate.getTime())) {
      dateTimestamp = rawDate.getTime()
      formattedDate = rawDate.toISOString().split("T")[0]
    } else if (rawDate) {
      const parsed = Date.parse(String(rawDate))
      if (!isNaN(parsed)) {
        dateTimestamp = parsed
        formattedDate = new Date(parsed).toISOString().split("T")[0]
      }
    }

    if (!formattedDate) {
      formattedDate = new Date().toISOString().split("T")[0]
      dateTimestamp = Date.now()
    }

    // Validation
    let isValid = true
    let error: string | undefined

    if (!rawDesc) {
      rawDesc = "Imported Transaction"
    }

    if (rawAmount === null || isNaN(rawAmount) || rawAmount <= 0) {
      isValid = false
      error = "Invalid or missing amount"
    }

    return {
      index: idx + 1,
      date: formattedDate,
      dateTimestamp,
      description: rawDesc,
      amount: rawAmount,
      type: rawType,
      category: rawCat || "Other",
      isValid,
      error,
    }
  })
}

export async function executeBatchImport(
  userId: string,
  targetAccountId: string,
  targetAccountName: string,
  rows: ParsedImportRow[]
): Promise<{ successCount: number; failCount: number }> {
  let successCount = 0
  let failCount = 0

  const validRows = rows.filter(
    (r) => r.isValid && r.amount !== null && r.amount > 0
  )

  for (const row of validRows) {
    try {
      await createTransaction(
        userId,
        {
          type: row.type,
          amount: row.amount!,
          date: row.dateTimestamp || Date.now(),
          description: row.description,
          accountId: targetAccountId,
          category: row.category,
        },
        {
          accountName: targetAccountName,
        }
      )
      successCount++
    } catch {
      failCount++
    }
  }

  return { successCount, failCount }
}

// ---------------- EXPORT HANDLERS ----------------

export function exportToCSV(
  transactions: Transaction[],
  filename: string = "banklog-transactions.csv"
) {
  const headers = [
    "Date",
    "Type",
    "Description",
    "Category",
    "Account",
    "Amount (INR)",
    "Payment Method",
  ]
  const rows = transactions.map((tx) => [
    formatDate(tx.date),
    tx.type.toUpperCase(),
    `"${tx.description.replace(/"/g, '""')}"`,
    `"${(tx.category || "").replace(/"/g, '""')}"`,
    `"${(tx.type === "transfer" ? `${tx.fromAccountName} -> ${tx.toAccountName}` : tx.accountName || "").replace(/"/g, '""')}"`,
    tx.type === "expense" ? -tx.amount : tx.amount,
    `"${(tx.paymentMethod || "").replace(/"/g, '""')}"`,
  ])

  const csvContent =
    "data:text/csv;charset=utf-8," +
    [headers.join(","), ...rows.map((r) => r.join(","))].join("\n")
  const encodedUri = encodeURI(csvContent)
  const link = document.createElement("a")
  link.setAttribute("href", encodedUri)
  link.setAttribute("download", filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export function exportToExcel(
  transactions: Transaction[],
  filename: string = "banklog-transactions.xlsx"
) {
  const data = transactions.map((tx) => ({
    Date: formatDate(tx.date),
    Type: tx.type.toUpperCase(),
    Description: tx.description,
    Category: tx.category || "-",
    Account:
      tx.type === "transfer"
        ? `${tx.fromAccountName} → ${tx.toAccountName}`
        : tx.accountName || "-",
    Amount: tx.type === "expense" ? -tx.amount : tx.amount,
    "Payment Method": tx.paymentMethod || "-",
  }))

  const worksheet = XLSX.utils.json_to_sheet(data)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, "Transactions")
  XLSX.writeFile(workbook, filename)
}

export function exportToJSON(
  transactions: Transaction[],
  accounts: Account[],
  filename: string = "banklog-export.json"
) {
  const exportData = {
    app: "BankLog",
    exportedAt: new Date().toISOString(),
    totalAccounts: accounts.length,
    totalTransactions: transactions.length,
    accounts: accounts.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      providerName: a.providerName,
      last4: a.last4,
      openingBalance: a.openingBalance,
      currentBalance: a.currentBalance,
      currency: a.currency,
      isActive: a.isActive,
    })),
    transactions: transactions.map((t) => ({
      id: t.id,
      date: new Date(t.date).toISOString(),
      type: t.type,
      description: t.description,
      amount: t.amount,
      category: t.category,
      accountName: t.accountName,
      fromAccountName: t.fromAccountName,
      toAccountName: t.toAccountName,
      paymentMethod: t.paymentMethod,
    })),
  }

  const jsonStr =
    "data:text/json;charset=utf-8," +
    encodeURIComponent(JSON.stringify(exportData, null, 2))
  const link = document.createElement("a")
  link.setAttribute("href", jsonStr)
  link.setAttribute("download", filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export function exportToPDF(
  transactions: Transaction[],
  accounts: Account[],
  title: string = "BankLog Financial Statement"
) {
  const doc = new jsPDF()

  // Header
  doc.setFontSize(18)
  doc.setTextColor(37, 99, 235) // primary blue
  doc.text("BankLog", 14, 20)

  doc.setFontSize(11)
  doc.setTextColor(100)
  doc.text(title, 14, 28)
  doc.text(
    `Generated on: ${new Date().toLocaleDateString("en-IN", { dateStyle: "long" })}`,
    14,
    34
  )

  // Account Balances Summary
  const totalBalance = accounts
    .filter((a) => a.isActive)
    .reduce((s, a) => s + a.currentBalance, 0)
  doc.setFontSize(12)
  doc.setTextColor(20)
  doc.text(`Total Net Balance: ${formatCurrency(totalBalance)}`, 14, 44)

  let totalIncome = 0
  let totalExpense = 0
  transactions.forEach((tx) => {
    if (tx.type === "income") totalIncome += tx.amount
    else if (tx.type === "expense") totalExpense += tx.amount
  })

  doc.setFontSize(10)
  doc.setTextColor(80)
  doc.text(
    `Income: ${formatCurrency(totalIncome)}   |   Expenses: ${formatCurrency(totalExpense)}   |   Net: ${formatCurrency(
      totalIncome - totalExpense
    )}`,
    14,
    51
  )

  // Transactions Table
  const tableRows = transactions
    .slice(0, 200)
    .map((tx) => [
      formatDate(tx.date),
      tx.type.toUpperCase(),
      tx.description,
      tx.category || "-",
      tx.type === "transfer"
        ? `${tx.fromAccountName} → ${tx.toAccountName}`
        : tx.accountName || "-",
      (tx.type === "expense" ? "-" : tx.type === "income" ? "+" : "") +
        formatCurrency(tx.amount),
    ])

  autoTable(doc, {
    startY: 58,
    head: [["Date", "Type", "Description", "Category", "Account", "Amount"]],
    body: tableRows,
    theme: "striped",
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: 255,
      fontSize: 9,
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
    },
  })

  doc.save("banklog-statement.pdf")
}
