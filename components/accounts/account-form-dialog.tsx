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
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  ACCOUNT_ICONS,
  ACCOUNT_COLORS,
  createAccount,
  updateAccount,
} from "@/lib/services/account-service"
import { Account, AccountType } from "@/types/account"
import { getAccountIconComponent } from "@/components/account-icon"
import { toast } from "sonner"
import { Landmark, Wallet, Smartphone } from "lucide-react"

interface AccountFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  accountToEdit?: Account | null
  defaultType?: AccountType
  onSuccess?: () => void
}

export function AccountFormDialog({
  open,
  onOpenChange,
  userId,
  accountToEdit,
  defaultType = "bank",
  onSuccess,
}: AccountFormDialogProps) {
  const isEditing = Boolean(accountToEdit)

  const [name, setName] = useState("")
  const [providerName, setProviderName] = useState("")
  const [type, setType] = useState<AccountType>(defaultType)
  const [last4, setLast4] = useState("")
  const [openingBalance, setOpeningBalance] = useState("")
  const [currency, setCurrency] = useState("INR")
  const [icon, setIcon] = useState("landmark")
  const [color, setColor] = useState("#2563eb")
  const [notes, setNotes] = useState("")
  const [isActive, setIsActive] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (accountToEdit) {
      setName(accountToEdit.name)
      setProviderName(accountToEdit.providerName || "")
      setType(accountToEdit.type)
      setLast4(accountToEdit.last4 || "")
      setOpeningBalance(String(accountToEdit.openingBalance))
      setCurrency(accountToEdit.currency || "INR")
      setIcon(accountToEdit.icon || "landmark")
      setColor(accountToEdit.color || "#2563eb")
      setNotes(accountToEdit.notes || "")
      setIsActive(accountToEdit.isActive !== false)
    } else {
      setName("")
      setProviderName("")
      setType(defaultType)
      setLast4("")
      setOpeningBalance("0")
      setCurrency("INR")
      setIcon(
        defaultType === "bank"
          ? "landmark"
          : defaultType === "cash"
          ? "coins"
          : "smartphone"
      )
      setColor("#2563eb")
      setNotes("")
      setIsActive(true)
    }
  }, [accountToEdit, defaultType, open])

  const handleTypeChange = (newType: AccountType) => {
    setType(newType)
    if (!accountToEdit) {
      if (newType === "bank") setIcon("landmark")
      else if (newType === "cash") setIcon("coins")
      else if (newType === "upi_wallet") setIcon("smartphone")
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      toast.error("Please enter an account name")
      return
    }

    const numOpeningBalance = parseFloat(openingBalance)
    if (isNaN(numOpeningBalance)) {
      toast.error("Please enter a valid opening balance")
      return
    }

    if (last4 && last4.length > 4) {
      toast.error("Last 4 digits cannot exceed 4 characters")
      return
    }

    setSubmitting(true)
    try {
      if (isEditing && accountToEdit) {
        await updateAccount(userId, accountToEdit.id, {
          name: name.trim(),
          providerName: providerName.trim(),
          type,
          last4: last4.trim(),
          openingBalance: numOpeningBalance,
          currency: currency.trim() || "INR",
          icon,
          color,
          notes: notes.trim(),
          isActive,
        })
        toast.success("Account updated successfully")
      } else {
        await createAccount(userId, {
          name: name.trim(),
          providerName: providerName.trim(),
          type,
          last4: last4.trim(),
          openingBalance: numOpeningBalance,
          currency: currency.trim() || "INR",
          icon,
          color,
          notes: notes.trim(),
          isActive,
        })
        toast.success("Account created successfully")
      }

      onOpenChange(false)
      if (onSuccess) onSuccess()
    } catch (err: any) {
      toast.error(err.message || "Failed to save account")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Account" : "Add Account"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update your account details and preferences."
              : "Create a new financial account to track balances and transactions."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-2">
          {/* Account Type Selector */}
          <div className="flex flex-col gap-2">
            <Label>Account Type</Label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleTypeChange("bank")}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition-all ${
                  type === "bank"
                    ? "border-primary bg-primary/5 text-primary ring-2 ring-primary/20"
                    : "border-border hover:bg-muted/50 text-muted-foreground"
                }`}
              >
                <Landmark className="size-4" />
                <span>Bank</span>
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange("cash")}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition-all ${
                  type === "cash"
                    ? "border-primary bg-primary/5 text-primary ring-2 ring-primary/20"
                    : "border-border hover:bg-muted/50 text-muted-foreground"
                }`}
              >
                <Wallet className="size-4" />
                <span>Cash</span>
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange("upi_wallet")}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition-all ${
                  type === "upi_wallet"
                    ? "border-primary bg-primary/5 text-primary ring-2 ring-primary/20"
                    : "border-border hover:bg-muted/50 text-muted-foreground"
                }`}
              >
                <Smartphone className="size-4" />
                <span>UPI / Wallet</span>
              </button>
            </div>
          </div>

          {/* Account Name */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="account-name">
              Account Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="account-name"
              placeholder={
                type === "bank"
                  ? "e.g. Salary Account"
                  : type === "cash"
                  ? "e.g. Physical Cash / Petty Cash"
                  : "e.g. Google Pay / Paytm Wallet"
              }
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          {/* Bank / Provider Name & Last 4 Digits */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="provider-name">
                {type === "bank"
                  ? "Bank Name"
                  : type === "cash"
                  ? "Location / Tag (Optional)"
                  : "Provider (e.g. GPay, Paytm)"}
              </Label>
              <Input
                id="provider-name"
                placeholder={
                  type === "bank"
                    ? "e.g. HDFC Bank, SBI"
                    : type === "cash"
                    ? "e.g. Home Wallet"
                    : "e.g. PhonePe"
                }
                value={providerName}
                onChange={(e) => setProviderName(e.target.value)}
              />
            </div>

            {type === "bank" && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="last4">Last 4 Digits (Optional)</Label>
                <Input
                  id="last4"
                  maxLength={4}
                  placeholder="e.g. 5821"
                  value={last4}
                  onChange={(e) => setLast4(e.target.value.replace(/\D/g, ""))}
                />
              </div>
            )}
          </div>

          {/* Opening Balance & Currency */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="opening-balance">
                Opening Balance <span className="text-destructive">*</span>
              </Label>
              <Input
                id="opening-balance"
                type="number"
                step="any"
                placeholder="0.00"
                value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="currency">Currency</Label>
              <Input
                id="currency"
                placeholder="INR"
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
              />
            </div>
          </div>

          {/* Icon & Color Selection */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label>Icon</Label>
              <div className="grid grid-cols-4 gap-1.5">
                {ACCOUNT_ICONS.map((item) => {
                  const IconComp = getAccountIconComponent(item.id)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={item.label}
                      onClick={() => setIcon(item.id)}
                      className={`flex size-9 items-center justify-center rounded-lg border transition-all ${
                        icon === item.id
                          ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/20"
                          : "border-border hover:bg-muted text-muted-foreground"
                      }`}
                    >
                      <IconComp className="size-4" />
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label>Color</Label>
              <div className="grid grid-cols-4 gap-1.5">
                {ACCOUNT_COLORS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    title={item.name}
                    onClick={() => setColor(item.id)}
                    className={`flex size-9 items-center justify-center rounded-lg transition-transform ${
                      color === item.id
                        ? "ring-2 ring-foreground ring-offset-2 scale-105"
                        : "hover:opacity-80"
                    }`}
                    style={{ backgroundColor: item.id }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Additional details or reference notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          {/* Active / Inactive status */}
          <div className="flex items-center justify-between rounded-xl border p-3">
            <div className="flex flex-col gap-0.5">
              <Label htmlFor="is-active" className="font-medium cursor-pointer">
                Active Account
              </Label>
              <span className="text-xs text-muted-foreground">
                Inactive accounts are archived and hidden from quick selection.
              </span>
            </div>
            <Switch
              id="is-active"
              checked={isActive}
              onCheckedChange={setIsActive}
            />
          </div>

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? "Saving..."
                : isEditing
                ? "Save Changes"
                : "Create Account"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
