"use client"

import React, { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { AppHeader } from "@/components/app-header"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "archived"
  >("active")
  const [typeFilter, setTypeFilter] = useState<"all" | AccountType>("all")

  // Dialog States
  const [formOpen, setFormOpen] = useState(false)
  const [accountToEdit, setAccountToEdit] = useState<Account | null>(null)
  const [defaultAccountType, setDefaultAccountType] =
    useState<AccountType>("bank")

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
      <AppHeader
        title="Accounts"
        action={
          <Button
            size="xs"
            onClick={() => handleOpenAdd("bank")}
            className="hidden sm:inline-flex"
          >
            <Plus data-icon="inline-start" />
            Add Account
          </Button>
        }
      />
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
        {/* Header & Primary Action */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Accounts</h2>
            <p className="text-sm text-muted-foreground">
              Manage bank accounts, physical cash reserves, and digital wallets.
            </p>
          </div>
          <Button onClick={() => handleOpenAdd("bank")}>
            <Plus data-icon="inline-start" />
            Add Account
          </Button>
        </div>

        {/* Summary Overview Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Active Balance
              </CardTitle>
              <Scale className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="font-mono text-2xl font-bold tracking-tight tabular-nums">
                {loading ? (
                  <Skeleton className="h-8 w-28" />
                ) : (
                  formatCurrency(totalActiveBalance)
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Across {activeAccounts.length} active account
                {activeAccounts.length === 1 ? "" : "s"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Active Accounts
              </CardTitle>
              <Layers className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">
                {loading ? (
                  <Skeleton className="h-8 w-12" />
                ) : (
                  activeAccounts.length
                )}
              </div>
              <div className="mt-1 flex gap-2 text-xs text-muted-foreground">
                <span>
                  {
                    accounts.filter((a) => a.isActive && a.type === "bank")
                      .length
                  }{" "}
                  Banks
                </span>
                <span>•</span>
                <span>
                  {
                    accounts.filter((a) => a.isActive && a.type === "cash")
                      .length
                  }{" "}
                  Cash
                </span>
                <span>•</span>
                <span>
                  {
                    accounts.filter(
                      (a) => a.isActive && a.type === "upi_wallet"
                    ).length
                  }{" "}
                  Wallets
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Archived Accounts
              </CardTitle>
              <Archive className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">
                {loading ? (
                  <Skeleton className="h-8 w-12" />
                ) : (
                  archivedAccounts.length
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Hidden from total calculations
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filters & Search Controls */}
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          {/* Search bar */}
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search accounts or last 4 digits..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <div className="inline-flex border bg-muted/40 p-0.5">
              <button
                type="button"
                onClick={() => setStatusFilter("active")}
                className={`px-3 py-1 text-xs font-medium transition-all ${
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
                className={`px-3 py-1 text-xs font-medium transition-all ${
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
                className={`px-3 py-1 text-xs font-medium transition-all ${
                  statusFilter === "archived"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Archived ({archivedAccounts.length})
              </button>
            </div>

            {/* Type Filter */}
            <div className="inline-flex border bg-muted/40 p-0.5">
              <button
                type="button"
                onClick={() => setTypeFilter("all")}
                className={`px-2.5 py-1 text-xs font-medium transition-all ${
                  typeFilter === "all"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("bank")}
                className={`px-2.5 py-1 text-xs font-medium transition-all ${
                  typeFilter === "bank"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Banks
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("cash")}
                className={`px-2.5 py-1 text-xs font-medium transition-all ${
                  typeFilter === "cash"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Cash
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("upi_wallet")}
                className={`px-2.5 py-1 text-xs font-medium transition-all ${
                  typeFilter === "upi_wallet"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                UPI/Wallets
              </button>
            </div>
          </div>
        </div>

        {/* Content Area */}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="flex flex-col gap-3 p-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-6 w-24" />
              </Card>
            ))}
          </div>
        ) : accounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center border border-dashed bg-card p-10 text-center">
            <div className="mb-3 flex size-12 items-center justify-center bg-primary/10 text-primary">
              <Landmark className="size-6" />
            </div>
            <h3 className="text-base font-bold">No accounts yet</h3>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Add your bank accounts, cash balances, or UPI wallets to start
              tracking balances.
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button size="sm" onClick={() => handleOpenAdd("bank")}>
                <Landmark data-icon="inline-start" />
                Add Bank Account
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleOpenAdd("cash")}
              >
                <Wallet data-icon="inline-start" />
                Add Cash
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleOpenAdd("upi_wallet")}
              >
                <Smartphone data-icon="inline-start" />
                Add UPI / Wallet
              </Button>
            </div>
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center border bg-muted/20 p-10 text-center">
            <FilterX className="mb-2 size-6 text-muted-foreground" />
            <h4 className="text-sm font-semibold">No matching accounts</h4>
            <p className="mt-1 text-xs text-muted-foreground">
              No accounts match the current filter or search criteria.
            </p>
            <Button
              variant="outline"
              size="xs"
              className="mt-3"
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
