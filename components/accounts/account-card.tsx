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
    upi_wallet: "UPI / Wallet",
  }

  return (
    <Card
      className={`group relative overflow-hidden transition-all hover:bg-muted/10 ${
        !account.isActive ? "bg-muted/20 opacity-60" : ""
      }`}
    >
      {/* Top Color Accent Bar */}
      <div
        className="h-1 w-full"
        style={{ backgroundColor: account.color || "#2563eb" }}
      />

      <CardContent className="flex flex-col justify-between gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <AccountIcon
              icon={account.icon}
              color={account.color}
              className="size-4"
            />
            <div className="flex min-w-0 flex-col">
              <div className="flex items-center gap-1.5">
                <h3
                  onClick={() => onView(account)}
                  className="cursor-pointer truncate text-sm leading-tight font-semibold hover:underline"
                >
                  {account.name}
                </h3>
                {!account.isActive && (
                  <Badge
                    variant="outline"
                    className="h-3.5 shrink-0 px-1 py-0 text-[9px]"
                  >
                    Archived
                  </Badge>
                )}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                <span>{typeLabels[account.type] || account.type}</span>
                {account.providerName && (
                  <>
                    <span>•</span>
                    <span className="max-w-[120px] truncate">
                      {account.providerName}
                    </span>
                  </>
                )}
                {account.last4 && (
                  <>
                    <span>•</span>
                    <span className="font-mono text-[11px]">
                      •••• {account.last4}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Action Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="text-muted-foreground hover:text-foreground"
                />
              }
            >
              <MoreVertical className="size-3.5" />
              <span className="sr-only">Account actions</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onClick={() => onView(account)}>
                <Eye className="size-3.5" />
                <span>View Details</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit(account)}>
                <Pencil className="size-3.5" />
                <span>Edit Account</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onAdjust(account)}>
                <Scale className="size-3.5" />
                <span>Adjust Balance</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onToggleStatus(account)}>
                {account.isActive ? (
                  <>
                    <Archive className="size-3.5" />
                    <span>Archive Account</span>
                  </>
                ) : (
                  <>
                    <ArchiveRestore className="size-3.5" />
                    <span>Unarchive Account</span>
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onDelete(account)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="size-3.5" />
                <span>Delete Account</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Balance Display */}
        <div className="flex items-baseline justify-between border-t border-border/40 pt-2">
          <div className="flex flex-col">
            <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
              Current Balance
            </span>
            <span className="font-mono text-lg font-bold tracking-tight tabular-nums">
              {formatCurrency(account.currentBalance, account.currency)}
            </span>
          </div>

          <div className="text-right">
            <span className="block text-[10px] text-muted-foreground uppercase">
              Opening
            </span>
            <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
              {formatCurrency(account.openingBalance, account.currency)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
