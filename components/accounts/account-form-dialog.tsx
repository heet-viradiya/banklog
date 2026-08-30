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
      setIsActive(accountToEdit.isActive ?? true)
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
            ? "wallet"
            : "smartphone"
      )
      setColor(
        defaultType === "bank"
          ? "#2563eb"
          : defaultType === "cash"
            ? "#059669"
            : "#7c3aed"
      )
      setNotes("")
      setIsActive(true)
    }
  }, [accountToEdit, defaultType, open])

  const handleTypeChange = (newType: AccountType) => {
    setType(newType)
    if (!accountToEdit) {
      if (newType === "bank") {
        setIcon("landmark")
        setColor("#2563eb")
      } else if (newType === "cash") {
        setIcon("wallet")
        setColor("#059669")
      } else {
        setIcon("smartphone")
        setColor("#7c3aed")
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim()) {
      toast.error("Please enter an account name")
      return
    }

    const numOpeningBalance = parseFloat(openingBalance)
    if (isNaN(numOpeningBalance)) {
      toast.error("Please enter a valid numeric opening balance")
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Account" : "Add Account"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update your account details and preferences."
              : "Create a new financial account to track balances."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-2">
          {/* Account Type Selector */}
          <div className="flex flex-col gap-1.5">
            <Label>Account Type</Label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleTypeChange("bank")}
                className={`flex flex-col items-center justify-center gap-1 border p-2.5 text-xs font-medium transition-all ${
                  type === "bank"
                    ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                    : "border-border text-muted-foreground hover:bg-muted/50"
                }`}
              >
                <Landmark className="size-4" />
                <span>Bank</span>
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange("cash")}
                className={`flex flex-col items-center justify-center gap-1 border p-2.5 text-xs font-medium transition-all ${
                  type === "cash"
                    ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                    : "border-border text-muted-foreground hover:bg-muted/50"
                }`}
              >
                <Wallet className="size-4" />
                <span>Cash</span>
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange("upi_wallet")}
                className={`flex flex-col items-center justify-center gap-1 border p-2.5 text-xs font-medium transition-all ${
                  type === "upi_wallet"
                    ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                    : "border-border text-muted-foreground hover:bg-muted/50"
                }`}
              >
                <Smartphone className="size-4" />
                <span>UPI/Wallet</span>
              </button>
            </div>
          </div>

          {/* Account Name */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="acc-name">
              Account Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="acc-name"
              placeholder={
                type === "bank"
                  ? "e.g. HDFC Salary Account"
                  : type === "cash"
                    ? "e.g. Physical Wallet, Emergency Cash"
                    : "e.g. Google Pay, Paytm, Amazon Pay"
              }
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
          </div>

          {/* Provider / Institution Name */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="acc-provider">Institution / Provider</Label>
              <Input
                id="acc-provider"
                placeholder={
                  type === "bank"
                    ? "e.g. HDFC Bank, SBI"
                    : type === "cash"
                      ? "e.g. Cash in Hand"
                      : "e.g. GPay, PhonePe"
                }
                value={providerName}
                onChange={(e) => setProviderName(e.target.value)}
              />
            </div>

            {/* Last 4 digits */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="acc-last4">Last 4 Digits</Label>
              <Input
                id="acc-last4"
                placeholder="e.g. 4821"
                maxLength={4}
                value={last4}
                onChange={(e) => setLast4(e.target.value.replace(/\D/g, ""))}
              />
            </div>
          </div>

          {/* Opening Balance (only when creating) */}
          {!isEditing && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="acc-opening-bal">
                  Opening Balance <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="acc-opening-bal"
                  type="number"
                  step="any"
                  placeholder="0.00"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="acc-currency">Currency</Label>
                <Input
                  id="acc-currency"
                  placeholder="INR"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                />
              </div>
            </div>
          )}

          {/* Color & Icon Picker */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Color */}
            <div className="flex flex-col gap-1.5">
              <Label>Accent Color</Label>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {ACCOUNT_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColor(c.id)}
                    title={c.name}
                    className={`size-6 border transition-transform ${
                      color === c.id ? "scale-110 ring-2 ring-foreground" : ""
                    }`}
                    style={{ backgroundColor: c.id }}
                  />
                ))}
              </div>
            </div>

            {/* Icon */}
            <div className="flex flex-col gap-1.5">
              <Label>Icon</Label>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {ACCOUNT_ICONS.map((ic) => {
                  const IconComp = getAccountIconComponent(ic.id)
                  return (
                    <button
                      key={ic.id}
                      type="button"
                      onClick={() => setIcon(ic.id)}
                      title={ic.label}
                      className={`flex size-7 items-center justify-center border transition-all ${
                        icon === ic.id
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      <IconComp className="size-3.5" />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="acc-notes">Notes (Optional)</Label>
            <Textarea
              id="acc-notes"
              placeholder="e.g. Primary salary account linked with debit card"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* Status Toggle */}
          {isEditing && (
            <div className="flex items-center justify-between border p-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium">Active Account</span>
                <span className="text-[11px] text-muted-foreground">
                  Archived accounts are excluded from total balance
                </span>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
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
            <Button type="submit" size="sm" disabled={submitting}>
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
