"use client"

import React from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Account } from "@/types/account"
import { formatCurrency } from "@/lib/format"
import { AccountIcon } from "@/components/account-icon"
import {
  MoreVertical,
  Pencil,
  Scale,
  Archive,
  ArchiveRestore,
  Trash2,
  Eye,
} from "lucide-react"

interface AccountCardProps {
  account: Account
  onView: (account: Account) => void
  onEdit: (account: Account) => void
  onAdjust: (account: Account) => void
  onToggleStatus: (account: Account) => void
  onDelete: (account: Account) => void
}

export function AccountCard({
  account,
  onView,
  onEdit,
  onAdjust,
  onToggleStatus,
  onDelete,
}: AccountCardProps) {
  const typeLabels = {
    bank: "Bank",
    cash: "Cash",
    upi_wallet: "UPI/Wallet",
  }

  return (
    <Card
      className={`group relative overflow-hidden transition-all hover:shadow-md ${
        !account.isActive ? "opacity-70 bg-muted/30" : ""
      }`}
    >
      {/* Top Color Accent Line */}
      <div
        className="h-1 w-full"
        style={{ backgroundColor: account.color || "#2563eb" }}
      />

      <CardContent className="flex flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <AccountIcon icon={account.icon} color={account.color} className="size-5" />
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <h3
                  onClick={() => onView(account)}
                  className="font-semibold text-base leading-tight hover:underline cursor-pointer"
                >
                  {account.name}
                </h3>
                {!account.isActive && (
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">
                    Archived
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                <span>{typeLabels[account.type] || account.type}</span>
                {account.providerName && (
                  <>
                    <span>•</span>
                    <span className="truncate max-w-[120px]">{account.providerName}</span>
                  </>
                )}
                {account.last4 && (
                  <>
                    <span>•</span>
                    <span className="font-mono">•••• {account.last4}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Action Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" size="icon-sm" />}
            >
              <MoreVertical className="size-4" />
              <span className="sr-only">Account actions</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onView(account)}>
                <Eye className="size-4" />
                <span>View Details</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit(account)}>
                <Pencil className="size-4" />
                <span>Edit Account</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onAdjust(account)}>
                <Scale className="size-4" />
                <span>Adjust Balance</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onToggleStatus(account)}>
                {account.isActive ? (
                  <>
                    <Archive className="size-4" />
                    <span>Archive Account</span>
                  </>
                ) : (
                  <>
                    <ArchiveRestore className="size-4" />
                    <span>Unarchive Account</span>
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onDelete(account)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="size-4" />
                <span>Delete Account</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Balance Display */}
        <div className="mt-5 flex items-baseline justify-between pt-3 border-t border-border/50">
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground font-medium">Balance</span>
            <span className="text-xl font-bold tracking-tight">
              {formatCurrency(account.currentBalance, account.currency)}
            </span>
          </div>

          <div className="text-right">
            <span className="text-[11px] text-muted-foreground block">Opening</span>
            <span className="text-xs font-medium text-muted-foreground">
              {formatCurrency(account.openingBalance, account.currency)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
