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
import { deleteAccount } from "@/lib/services/account-service"
import { Account } from "@/types/account"
import { toast } from "sonner"

interface AccountDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  account: Account | null
  onSuccess?: () => void
}

export function AccountDeleteDialog({
  open,
  onOpenChange,
  userId,
  account,
  onSuccess,
}: AccountDeleteDialogProps) {
  const [deleting, setDeleting] = useState(false)

  if (!account) return null

  async function handleDelete() {
    setDeleting(true)
    try {
      await deleteAccount(userId, account!.id)
      toast.success(`Account "${account!.name}" deleted`)
      onOpenChange(false)
      if (onSuccess) onSuccess()
    } catch (err: any) {
      toast.error(err.message || "Failed to delete account")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Account</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete{" "}
            <span className="font-semibold text-foreground">
              "{account.name}"
            </span>
            ? This action will permanently remove this account.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={deleting}
            className="text-destructive-foreground bg-destructive hover:bg-destructive/90"
          >
            {deleting ? "Deleting..." : "Delete Account"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
