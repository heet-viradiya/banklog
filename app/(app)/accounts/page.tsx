"use client"

import React, { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { AppHeader } from "@/components/app-header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  subscribeToAccounts,
  toggleAccountStatus,
} from "@/lib/services/account-service"
import { Account, AccountType } from "@/types/account"
import { formatCurrency } from "@/lib/format"
import { AccountCard } from "@/components/accounts/account-card"
import { AccountFormDialog } from "@/components/accounts/account-form-dialog"
import { AccountAdjustDialog } from "@/components/accounts/account-adjust-dialog"
import { AccountDetailsDialog } from "@/components/accounts/account-details-dialog"
import { AccountDeleteDialog } from "@/components/accounts/account-delete-dialog"
import { toast } from "sonner"
import {
  Plus,
  Landmark,
  Wallet,
  Smartphone,
  Search,
  Scale,
  Archive,
  Layers,
  FilterX,
} from "lucide-react"

export default function AccountsPage() {
  const { user } = useAuth()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [loading, setLoading] = useState(true)

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "archived">("active")
  const [typeFilter, setTypeFilter] = useState<"all" | AccountType>("all")

  // Dialog States
  const [formOpen, setFormOpen] = useState(false)
  const [accountToEdit, setAccountToEdit] = useState<Account | null>(null)
  const [defaultAccountType, setDefaultAccountType] = useState<AccountType>("bank")

  const [adjustOpen, setAdjustOpen] = useState(false)
  const [accountToAdjust, setAccountToAdjust] = useState<Account | null>(null)

  const [detailsOpen, setDetailsOpen] = useState(false)
  const [accountDetails, setAccountDetails] = useState<Account | null>(null)

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [accountToDelete, setAccountToDelete] = useState<Account | null>(null)

  useEffect(() => {
    if (!user) return

    setLoading(true)
    const unsubscribe = subscribeToAccounts(
      user.uid,
      (data) => {
        setAccounts(data)
        setLoading(false)
      },
      (err) => {
        toast.error("Failed to load accounts: " + err.message)
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [user])

  // Calculated Metrics
  const activeAccounts = accounts.filter((a) => a.isActive)
  const archivedAccounts = accounts.filter((a) => !a.isActive)
  const totalActiveBalance = activeAccounts.reduce(
    (sum, a) => sum + (a.currentBalance || 0),
    0
  )

  // Filtered Accounts
  const filteredAccounts = accounts.filter((acc) => {
    // Status Filter
    if (statusFilter === "active" && !acc.isActive) return false
    if (statusFilter === "archived" && acc.isActive) return false

    // Type Filter
    if (typeFilter !== "all" && acc.type !== typeFilter) return false

    // Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const matchesName = acc.name.toLowerCase().includes(q)
      const matchesProvider = acc.providerName?.toLowerCase().includes(q)
      const matchesLast4 = acc.last4?.includes(q)
      if (!matchesName && !matchesProvider && !matchesLast4) return false
    }

    return true
  })

  // Handlers
  const handleOpenAdd = (type: AccountType = "bank") => {
    setAccountToEdit(null)
    setDefaultAccountType(type)
    setFormOpen(true)
  }

  const handleEdit = (account: Account) => {
    setAccountToEdit(account)
    setFormOpen(true)
  }

  const handleAdjust = (account: Account) => {
    setAccountToAdjust(account)
    setAdjustOpen(true)
  }

  const handleView = (account: Account) => {
    setAccountDetails(account)
    setDetailsOpen(true)
  }

  const handleDelete = (account: Account) => {
    setAccountToDelete(account)
    setDeleteOpen(true)
  }

  const handleToggleStatus = async (account: Account) => {
    if (!user) return
    try {
      const newStatus = !account.isActive
      await toggleAccountStatus(user.uid, account.id, newStatus)
      toast.success(
        newStatus
          ? `"${account.name}" unarchived`
          : `"${account.name}" archived`
      )
    } catch (err: any) {
      toast.error(err.message || "Failed to update account status")
    }
  }

  return (
    <>
      <AppHeader title="Accounts" />
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
        {/* Header & Primary Action */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Financial Accounts</h2>
            <p className="text-sm text-muted-foreground">
              Manage your bank accounts, cash reserves, and digital wallets.
            </p>
          </div>
          <Button onClick={() => handleOpenAdd("bank")}>
            <Plus data-icon="inline-start" />
            Add Account
          </Button>
        </div>

        {/* Summary Overview Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="bg-gradient-to-br from-card to-muted/30">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">
                Total Active Balance
              </CardDescription>
              <Scale className="size-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">
                {loading ? (
                  <Skeleton className="h-8 w-28" />
                ) : (
                  formatCurrency(totalActiveBalance)
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Across {activeAccounts.length} active account
                {activeAccounts.length === 1 ? "" : "s"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">
                Active Accounts
              </CardDescription>
              <Layers className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">
                {loading ? <Skeleton className="h-8 w-12" /> : activeAccounts.length}
              </div>
              <div className="flex gap-2 mt-1 text-xs text-muted-foreground">
                <span>
                  {accounts.filter((a) => a.isActive && a.type === "bank").length} Banks
                </span>
                <span>•</span>
                <span>
                  {accounts.filter((a) => a.isActive && a.type === "cash").length} Cash
                </span>
                <span>•</span>
                <span>
                  {
                    accounts.filter((a) => a.isActive && a.type === "upi_wallet").length
                  }{" "}
                  Wallets
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">
                Archived Accounts
              </CardDescription>
              <Archive className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">
                {loading ? <Skeleton className="h-8 w-12" /> : archivedAccounts.length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Inactive accounts kept for record-keeping
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filters & Search Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2">
          {/* Search bar */}
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search accounts or last 4 digits..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <div className="inline-flex rounded-xl border bg-muted/40 p-1">
              <button
                type="button"
                onClick={() => setStatusFilter("active")}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition-all ${
                  statusFilter === "active"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Active ({activeAccounts.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition-all ${
                  statusFilter === "all"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All ({accounts.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("archived")}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition-all ${
                  statusFilter === "archived"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Archived ({archivedAccounts.length})
              </button>
            </div>

            {/* Type Filter */}
            <div className="inline-flex rounded-xl border bg-muted/40 p-1">
              <button
                type="button"
                onClick={() => setTypeFilter("all")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  typeFilter === "all"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All Types
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("bank")}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  typeFilter === "bank"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Landmark className="size-3" />
                <span>Banks</span>
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("cash")}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  typeFilter === "cash"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Wallet className="size-3" />
                <span>Cash</span>
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("upi_wallet")}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  typeFilter === "upi_wallet"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Smartphone className="size-3" />
                <span>UPI/Wallets</span>
              </button>
            </div>
          </div>
        </div>

        {/* Content Area */}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-5 flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="size-10 rounded-xl" />
                  <div className="flex flex-col gap-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
                <div className="pt-4 border-t flex justify-between">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-4 w-16" />
                </div>
              </Card>
            ))}
          </div>
        ) : accounts.length === 0 ? (
          /* Empty state when no accounts exist */
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed p-10 text-center bg-card">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4">
              <Landmark className="size-7" />
            </div>
            <h3 className="text-lg font-bold">No accounts yet</h3>
            <p className="text-sm text-muted-foreground max-w-sm mt-1">
              Add your bank accounts, cash balances, or UPI wallets to start tracking your net worth and transactions.
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={() => handleOpenAdd("bank")}>
                <Landmark data-icon="inline-start" />
                Add Bank Account
              </Button>
              <Button variant="outline" onClick={() => handleOpenAdd("cash")}>
                <Wallet data-icon="inline-start" />
                Add Cash
              </Button>
              <Button variant="outline" onClick={() => handleOpenAdd("upi_wallet")}>
                <Smartphone data-icon="inline-start" />
                Add UPI / Wallet
              </Button>
            </div>
          </div>
        ) : filteredAccounts.length === 0 ? (
          /* Empty state when filters return nothing */
          <div className="flex flex-col items-center justify-center rounded-2xl border p-12 text-center bg-muted/20">
            <FilterX className="size-8 text-muted-foreground mb-2" />
            <h4 className="font-semibold text-base">No matching accounts</h4>
            <p className="text-xs text-muted-foreground mt-1">
              No accounts match the current filter or search criteria.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setSearchQuery("")
                setStatusFilter("all")
                setTypeFilter("all")
              }}
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          /* Account cards grid */
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAccounts.map((account) => (
              <AccountCard
                key={account.id}
                account={account}
                onView={handleView}
                onEdit={handleEdit}
                onAdjust={handleAdjust}
                onToggleStatus={handleToggleStatus}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      {/* Dialog Modals */}
      {user && (
        <>
          <AccountFormDialog
            open={formOpen}
            onOpenChange={setFormOpen}
            userId={user.uid}
            accountToEdit={accountToEdit}
            defaultType={defaultAccountType}
          />

          <AccountAdjustDialog
            open={adjustOpen}
            onOpenChange={setAdjustOpen}
            userId={user.uid}
            account={accountToAdjust}
          />

          <AccountDetailsDialog
            open={detailsOpen}
            onOpenChange={setDetailsOpen}
            account={accountDetails}
            onEdit={handleEdit}
            onAdjust={handleAdjust}
            onToggleStatus={handleToggleStatus}
            onDelete={handleDelete}
          />

          <AccountDeleteDialog
            open={deleteOpen}
            onOpenChange={setDeleteOpen}
            userId={user.uid}
            account={accountToDelete}
          />
        </>
      )}
    </>
  )
}
