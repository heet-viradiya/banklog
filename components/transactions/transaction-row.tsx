"use client"

import React from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Transaction } from "@/types/transaction"
import { formatCurrency, formatDate } from "@/lib/format"
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  MoreVertical,
  Pencil,
  Trash2,
} from "lucide-react"

interface TransactionRowProps {
  transaction: Transaction
  onEdit: (tx: Transaction) => void
  onDelete: (tx: Transaction) => void
}

export function TransactionRow({
  transaction,
  onEdit,
  onDelete,
}: TransactionRowProps) {
  const isIncome = transaction.type === "income"
  const isExpense = transaction.type === "expense"
  const isTransfer = transaction.type === "transfer"

  return (
    <div className="group flex items-center justify-between gap-3 rounded-2xl border bg-card p-3.5 transition-all hover:bg-muted/20 sm:p-4">
      {/* Left: Type Icon & Details */}
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
            isIncome
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : isExpense
              ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
              : "bg-blue-500/10 text-blue-600 dark:text-blue-400"
          }`}
        >
          {isIncome ? (
            <ArrowDownLeft className="size-5" />
          ) : isExpense ? (
            <ArrowUpRight className="size-5" />
          ) : (
            <ArrowLeftRight className="size-5" />
          )}
        </div>

        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm truncate">
              {transaction.description}
            </span>
            {transaction.category && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                {transaction.category}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
            <span>{formatDate(transaction.date)}</span>
            <span>•</span>
            {isTransfer ? (
              <span className="truncate">
                {transaction.fromAccountName || "Account"} →{" "}
                {transaction.toAccountName || "Account"}
              </span>
            ) : (
              <span className="truncate">
                {transaction.accountName || "Account"}
              </span>
            )}
            {transaction.paymentMethod && (
              <>
                <span>•</span>
                <span>{transaction.paymentMethod}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Right: Amount & Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="text-right">
          <span
            className={`font-bold text-sm sm:text-base tracking-tight ${
              isIncome
                ? "text-emerald-600 dark:text-emerald-400"
                : isExpense
                ? "text-rose-600 dark:text-rose-400"
                : "text-foreground"
            }`}
          >
            {isIncome ? "+" : isExpense ? "-" : ""}
            {formatCurrency(transaction.amount)}
          </span>
          {isTransfer && (
            <span className="block text-[10px] text-muted-foreground">
              Transfer
            </span>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon-sm" />}
          >
            <MoreVertical className="size-4" />
            <span className="sr-only">Actions</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(transaction)}>
              <Pencil className="size-4" />
              <span>Edit</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onDelete(transaction)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="size-4" />
              <span>Delete</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
