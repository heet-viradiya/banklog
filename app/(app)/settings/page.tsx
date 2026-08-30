"use client"

import React, { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { AppHeader } from "@/components/app-header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { useTheme } from "next-themes"
import { updateProfile } from "firebase/auth"
import { subscribeToAccounts } from "@/lib/services/account-service"
import { subscribeToTransactions } from "@/lib/services/transaction-service"
import { subscribeToCategories } from "@/lib/services/category-service"
import { Account } from "@/types/account"
import { Transaction } from "@/types/transaction"
import { Category } from "@/types/category"
import { toast } from "sonner"
import {
  User,
  Shield,
  Palette,
  Key,
  LogOut,
  Moon,
  Sun,
  Laptop,
  CheckCircle2,
  Database,
  AlertTriangle,
} from "lucide-react"

export default function SettingsPage() {
  const { user, signOut, resetPassword } = useAuth()
  const { theme, setTheme } = useTheme()

  const [displayName, setDisplayName] = useState("")
  const [savingProfile, setSavingProfile] = useState(false)
  const [sendingReset, setSendingReset] = useState(false)

  const [accounts, setAccounts] = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [categories, setCategories] = useState<Category[]>([])

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || "")

      const unsubAcc = subscribeToAccounts(user.uid, (data) => setAccounts(data))
      const unsubTx = subscribeToTransactions(user.uid, (data) => setTransactions(data))
      const unsubCat = subscribeToCategories(user.uid, (data) => setCategories(data))

      return () => {
        unsubAcc()
        unsubTx()
        unsubCat()
      }
    }
  }, [user])

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    setSavingProfile(true)
    try {
      await updateProfile(user, {
        displayName: displayName.trim(),
      })
      toast.success("Profile updated successfully")
    } catch (err: any) {
      toast.error(err.message || "Failed to update profile")
    } finally {
      setSavingProfile(false)
    }
  }

  const handleSendPasswordReset = async () => {
    if (!user?.email) return

    setSendingReset(true)
    try {
      await resetPassword(user.email)
      toast.success(`Password reset email sent to ${user.email}`)
    } catch (err: any) {
      toast.error(err.message || "Failed to send reset email")
    } finally {
      setSendingReset(false)
    }
  }

  return (
    <>
      <AppHeader title="Settings" />
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6 max-w-4xl">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
          <p className="text-sm text-muted-foreground">
            Manage your profile, application theme, security, and account preferences.
          </p>
        </div>

        {/* Profile Settings Card */}
        <Card>
          <form onSubmit={handleUpdateProfile}>
            <CardHeader>
              <div className="flex items-center gap-2">
                <User className="size-5 text-primary" />
                <CardTitle className="text-base">Profile Information</CardTitle>
              </div>
              <CardDescription>
                Update your display name and review account details
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="display-name">Display Name</Label>
                  <Input
                    id="display-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your Name"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Input
                      id="email"
                      value={user?.email || ""}
                      disabled
                      className="bg-muted/50 text-muted-foreground pr-20"
                    />
                    {user?.emailVerified && (
                      <Badge
                        variant="secondary"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-emerald-600 gap-1"
                      >
                        <CheckCircle2 className="size-3" /> Verified
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter className="border-t pt-4 flex justify-between">
              <p className="text-xs text-muted-foreground">
                UID: <span className="font-mono">{user?.uid}</span>
              </p>
              <Button type="submit" size="sm" disabled={savingProfile}>
                {savingProfile ? "Saving..." : "Save Profile"}
              </Button>
            </CardFooter>
          </form>
        </Card>

        {/* Appearance & Theme Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Palette className="size-5 text-primary" />
              <CardTitle className="text-base">Appearance & Theme</CardTitle>
            </div>
            <CardDescription>
              Customize how BankLog looks on your device
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label>Color Mode</Label>
              <div className="grid grid-cols-3 gap-3 max-w-sm">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`flex flex-col items-center justify-center gap-2 rounded-2xl border p-3.5 text-xs font-medium transition-all ${
                    theme === "light"
                      ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/20"
                      : "border-border hover:bg-muted/50 text-muted-foreground"
                  }`}
                >
                  <Sun className="size-5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`flex flex-col items-center justify-center gap-2 rounded-2xl border p-3.5 text-xs font-medium transition-all ${
                    theme === "dark"
                      ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/20"
                      : "border-border hover:bg-muted/50 text-muted-foreground"
                  }`}
                >
                  <Moon className="size-5" />
                  <span>Dark</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("system")}
                  className={`flex flex-col items-center justify-center gap-2 rounded-2xl border p-3.5 text-xs font-medium transition-all ${
                    theme === "system"
                      ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/20"
                      : "border-border hover:bg-muted/50 text-muted-foreground"
                  }`}
                >
                  <Laptop className="size-5" />
                  <span>System</span>
                </button>
              </div>
            </div>
          </CardContent>
          <CardFooter className="border-t pt-4 text-xs text-muted-foreground">
            <span>Tip: Press the <kbd className="rounded border px-1.5 py-0.5 font-mono text-[10px] bg-muted">d</kbd> key anywhere to quickly toggle dark mode.</span>
          </CardFooter>
        </Card>

        {/* Security & Authentication */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="size-5 text-primary" />
              <CardTitle className="text-base">Security & Password</CardTitle>
            </div>
            <CardDescription>
              Manage your password and active sign-in sessions
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center justify-between rounded-xl border p-4">
              <div className="flex flex-col gap-0.5">
                <span className="font-semibold text-sm">Change Password</span>
                <span className="text-xs text-muted-foreground">
                  Send a password reset email link to {user?.email}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSendPasswordReset}
                disabled={sendingReset}
              >
                <Key data-icon="inline-start" />
                {sendingReset ? "Sending..." : "Send Reset Email"}
              </Button>
            </div>

            <div className="flex items-center justify-between rounded-xl border p-4">
              <div className="flex flex-col gap-0.5">
                <span className="font-semibold text-sm">Sign Out</span>
                <span className="text-xs text-muted-foreground">
                  Sign out of your account on this device
                </span>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => signOut()}
              >
                <LogOut data-icon="inline-start" />
                Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Database & Usage Stats */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Database className="size-5 text-primary" />
              <CardTitle className="text-base">Storage & Usage Summary</CardTitle>
            </div>
            <CardDescription>
              Overview of data stored under your account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl border bg-muted/20 p-3">
                <span className="text-2xl font-bold">{accounts.length}</span>
                <span className="text-xs text-muted-foreground block mt-0.5">
                  Accounts
                </span>
              </div>
              <div className="rounded-2xl border bg-muted/20 p-3">
                <span className="text-2xl font-bold">{transactions.length}</span>
                <span className="text-xs text-muted-foreground block mt-0.5">
                  Transactions
                </span>
              </div>
              <div className="rounded-2xl border bg-muted/20 p-3">
                <span className="text-2xl font-bold">{categories.length}</span>
                <span className="text-xs text-muted-foreground block mt-0.5">
                  Categories
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
