"use client"

import React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Account } from "@/types/account"
import { formatCurrency, formatDate } from "@/lib/format"
import { AccountIcon } from "@/components/account-icon"
import {
  Pencil,
  Scale,
  Archive,
  ArchiveRestore,
  Trash2,
  Calendar,
  Building2,
  Hash,
  Coins,
} from "lucide-react"

interface AccountDetailsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  account: Account | null
  onEdit: (account: Account) => void
  onAdjust: (account: Account) => void
  onToggleStatus: (account: Account) => void
  onDelete: (account: Account) => void
}

export function AccountDetailsDialog({
  open,
  onOpenChange,
  account,
  onEdit,
  onAdjust,
  onToggleStatus,
  onDelete,
}: AccountDetailsDialogProps) {
  if (!account) return null

  const typeLabels = {
    bank: "Bank Account",
    cash: "Cash",
    upi_wallet: "UPI / Wallet",
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <AccountIcon icon={account.icon} color={account.color} className="size-5" />
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <DialogTitle>{account.name}</DialogTitle>
                <Badge variant={account.isActive ? "secondary" : "outline"}>
                  {account.isActive ? "Active" : "Archived"}
                </Badge>
              </div>
              <span className="text-xs text-muted-foreground">
                {typeLabels[account.type] || account.type}
              </span>
            </div>
          </div>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          {/* Main Balance Card */}
          <div className="rounded-2xl border bg-muted/20 p-4 text-center">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Current Balance
            </span>
            <div className="mt-1 text-3xl font-bold tracking-tight">
              {formatCurrency(account.currentBalance, account.currency)}
            </div>
            <div className="mt-2 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <span>Opening: {formatCurrency(account.openingBalance, account.currency)}</span>
              <span>•</span>
              <span>Currency: {account.currency}</span>
            </div>
          </div>

          {/* Details list */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            {account.providerName && (
              <div className="flex flex-col rounded-xl border p-3">
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Building2 className="size-3.5" /> Provider
                </span>
                <span className="mt-1 font-medium">{account.providerName}</span>
              </div>
            )}

            {account.last4 && (
              <div className="flex flex-col rounded-xl border p-3">
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Hash className="size-3.5" /> Account Last 4
                </span>
                <span className="mt-1 font-medium font-mono">•••• {account.last4}</span>
              </div>
            )}

            <div className="flex flex-col rounded-xl border p-3">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="size-3.5" /> Created Date
              </span>
              <span className="mt-1 font-medium">{formatDate(account.createdAt)}</span>
            </div>

            <div className="flex flex-col rounded-xl border p-3">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Coins className="size-3.5" /> Type
              </span>
              <span className="mt-1 font-medium">{typeLabels[account.type]}</span>
            </div>
          </div>

          {account.notes && (
            <div className="rounded-xl border p-3 text-sm">
              <span className="text-xs font-medium text-muted-foreground">Notes</span>
              <p className="mt-1 text-muted-foreground whitespace-pre-wrap">{account.notes}</p>
            </div>
          )}

          <Separator />

          {/* Action buttons */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onOpenChange(false)
                onAdjust(account)
              }}
              className="justify-start"
            >
              <Scale className="size-4" />
              Adjust Balance
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onOpenChange(false)
                onEdit(account)
              }}
              className="justify-start"
            >
              <Pencil className="size-4" />
              Edit Account
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onOpenChange(false)
                onToggleStatus(account)
              }}
              className="justify-start"
            >
              {account.isActive ? (
                <>
                  <Archive className="size-4" />
                  Archive
                </>
              ) : (
                <>
                  <ArchiveRestore className="size-4" />
                  Unarchive
                </>
              )}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                onOpenChange(false)
                onDelete(account)
              }}
              className="justify-start"
            >
              <Trash2 className="size-4" />
              Delete Account
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
