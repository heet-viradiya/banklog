"use client"

import React, { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { adjustAccountBalance } from "@/lib/services/account-service"
import { Account } from "@/types/account"
import { formatCurrency } from "@/lib/format"
import { AccountIcon } from "@/components/account-icon"
import { toast } from "sonner"
import { Scale } from "lucide-react"

interface AccountAdjustDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  account: Account | null
  onSuccess?: () => void
}

export function AccountAdjustDialog({
  open,
  onOpenChange,
  userId,
  account,
  onSuccess,
}: AccountAdjustDialogProps) {
  const [actualBalance, setActualBalance] = useState("")
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (account) {
      setActualBalance(String(account.currentBalance))
    }
  }, [account, open])

  if (!account) return null

  const parsedActual = parseFloat(actualBalance)
  const isValidNumber = !isNaN(parsedActual)
  const difference = isValidNumber ? parsedActual - account.currentBalance : 0

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault()
    if (!isValidNumber) {
      toast.error("Please enter a valid balance amount")
      return
    }

    setSubmitting(true)
    try {
      await adjustAccountBalance(userId, account!.id, parsedActual)
      toast.success("Account balance adjusted successfully")
      onOpenChange(false)
      if (onSuccess) onSuccess()
    } catch (err: any) {
      toast.error(err.message || "Failed to adjust balance")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-8 items-center justify-center bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Scale className="size-4" />
            </div>
            <div>
              <DialogTitle>Adjust Balance</DialogTitle>
              <DialogDescription>
                Synchronize recorded balance with your real-world balance.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleAdjust} className="flex flex-col gap-4 py-2">
          {/* Account Summary Card */}
          <div className="flex items-center justify-between border bg-muted/30 p-3">
            <div className="flex items-center gap-2.5">
              <AccountIcon
                icon={account.icon}
                color={account.color}
                className="size-4"
              />
              <div>
                <p className="text-xs font-semibold">{account.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {account.providerName || account.type.toUpperCase()}
                  {account.last4 ? ` •••• ${account.last4}` : ""}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-muted-foreground uppercase">
                Recorded
              </p>
              <p className="font-mono text-xs font-semibold tabular-nums">
                {formatCurrency(account.currentBalance, account.currency)}
              </p>
            </div>
          </div>

          {/* New Balance Input */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="actual-balance">
              Actual / Real-world Balance{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              id="actual-balance"
              type="number"
              step="any"
              placeholder="0.00"
              value={actualBalance}
              onChange={(e) => setActualBalance(e.target.value)}
              required
              autoFocus
            />
          </div>

          {/* Difference Calculation */}
          {isValidNumber && difference !== 0 && (
            <div className="flex items-center justify-between border bg-card p-2.5 text-xs">
              <span className="text-muted-foreground">
                Calculated Adjustment:
              </span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  difference > 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {difference > 0 ? "+" : ""}
                {formatCurrency(difference, account.currency)}
              </span>
            </div>
          )}

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={submitting || !isValidNumber}
            >
              {submitting ? "Updating..." : "Confirm Adjustment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
