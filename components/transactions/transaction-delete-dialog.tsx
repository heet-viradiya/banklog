"use client"

import React, { useState } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { deleteTransactionRecord } from "@/lib/services/transaction-service"
import { Transaction } from "@/types/transaction"
import { formatCurrency } from "@/lib/format"
import { toast } from "sonner"

interface TransactionDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  transaction: Transaction | null
  onSuccess?: () => void
}

export function TransactionDeleteDialog({
  open,
  onOpenChange,
  userId,
  transaction,
  onSuccess,
}: TransactionDeleteDialogProps) {
  const [deleting, setDeleting] = useState(false)

  if (!transaction) return null

  async function handleDelete() {
    setDeleting(true)
    try {
      await deleteTransactionRecord(userId, transaction!)
      toast.success("Transaction deleted and balance reverted")
      onOpenChange(false)
      if (onSuccess) onSuccess()
    } catch (err: any) {
      toast.error(err.message || "Failed to delete transaction")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Transaction</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete{" "}
            <span className="font-semibold text-foreground">
              "{transaction.description}"
            </span>{" "}
            ({formatCurrency(transaction.amount)})?
            <br />
            <br />
            This will automatically revert the balance change on affected
            account(s).
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={deleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deleting ? "Deleting..." : "Delete Transaction"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
