"use client"

import React, { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { AppHeader } from "@/components/app-header"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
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
} from "lucide-react"

export default function SettingsPage() {
  const router = useRouter()
  const { user, signOut, resetPassword } = useAuth()
  const { theme, setTheme } = useTheme()

  const [displayName, setDisplayName] = useState("")
  const [savingProfile, setSavingProfile] = useState(false)
  const [sendingReset, setSendingReset] = useState(false)

  const [signOutOpen, setSignOutOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const [accounts, setAccounts] = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [categories, setCategories] = useState<Category[]>([])

  const handleSignOutConfirm = async () => {
    setSigningOut(true)
    try {
      await signOut()
      router.push("/login")
    } finally {
      setSigningOut(false)
    }
  }

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || "")

      const unsubAcc = subscribeToAccounts(user.uid, (data) =>
        setAccounts(data)
      )
      const unsubTx = subscribeToTransactions(user.uid, (data) =>
        setTransactions(data)
      )
      const unsubCat = subscribeToCategories(user.uid, (data) =>
        setCategories(data)
      )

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
      <div className="flex max-w-4xl flex-1 flex-col gap-6 p-4 md:p-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
          <p className="text-sm text-muted-foreground">
            Manage your personal profile, appearance, security, and usage
            overview.
          </p>
        </div>

        {/* Profile Settings Card */}
        <Card>
          <form onSubmit={handleUpdateProfile}>
            <CardHeader className="border-b pb-3">
              <div className="flex items-center gap-2">
                <User className="size-4 text-primary" />
                <CardTitle className="text-sm font-semibold">
                  Profile Information
                </CardTitle>
              </div>
              <CardDescription>
                Update your display name and review account details
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="display-name">Display Name</Label>
                  <Input
                    id="display-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your Name"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Input
                      id="email"
                      value={user?.email || ""}
                      disabled
                      className="bg-muted/50 pr-20 text-muted-foreground"
                    />
                    {user?.emailVerified && (
                      <Badge
                        variant="secondary"
                        className="absolute top-1/2 right-2 -translate-y-1/2 gap-1 text-[9px] text-emerald-600"
                      >
                        <CheckCircle2 className="size-3" /> Verified
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-between border-t pt-3">
              <p className="text-xs text-muted-foreground">
                UID: <span className="font-mono">{user?.uid}</span>
              </p>
              <Button type="submit" size="xs" disabled={savingProfile}>
                {savingProfile ? "Saving..." : "Save Profile"}
              </Button>
            </CardFooter>
          </form>
        </Card>

        {/* Appearance & Theme Card */}
        <Card>
          <CardHeader className="border-b pb-3">
            <div className="flex items-center gap-2">
              <Palette className="size-4 text-primary" />
              <CardTitle className="text-sm font-semibold">
                Appearance & Theme
              </CardTitle>
            </div>
            <CardDescription>Customize color theme preferences</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 pt-4">
            <Label>Theme Preference</Label>
            <div className="grid max-w-sm grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`flex flex-col items-center justify-center gap-1.5 border p-3 text-xs font-medium transition-all ${
                  theme === "light"
                    ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                    : "border-border text-muted-foreground hover:bg-muted/50"
                }`}
              >
                <Sun className="size-4" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`flex flex-col items-center justify-center gap-1.5 border p-3 text-xs font-medium transition-all ${
                  theme === "dark"
                    ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                    : "border-border text-muted-foreground hover:bg-muted/50"
                }`}
              >
                <Moon className="size-4" />
                <span>Dark</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme("system")}
                className={`flex flex-col items-center justify-center gap-1.5 border p-3 text-xs font-medium transition-all ${
                  theme === "system"
                    ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                    : "border-border text-muted-foreground hover:bg-muted/50"
                }`}
              >
                <Laptop className="size-4" />
                <span>System</span>
              </button>
            </div>
          </CardContent>
          <CardFooter className="border-t pt-3 text-xs text-muted-foreground">
            <span>
              Tip: Press the{" "}
              <kbd className="border bg-muted px-1 py-0.5 font-mono text-[10px]">
                d
              </kbd>{" "}
              key anywhere to toggle dark mode.
            </span>
          </CardFooter>
        </Card>

        {/* Security & Authentication */}
        <Card>
          <CardHeader className="border-b pb-3">
            <div className="flex items-center gap-2">
              <Shield className="size-4 text-primary" />
              <CardTitle className="text-sm font-semibold">
                Security & Password
              </CardTitle>
            </div>
            <CardDescription>
              Manage password updates and active sessions
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 pt-4">
            <div className="flex items-center justify-between border p-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-semibold">Change Password</span>
                <span className="text-[11px] text-muted-foreground">
                  Send a password reset email link to {user?.email}
                </span>
              </div>
              <Button
                variant="outline"
                size="xs"
                onClick={handleSendPasswordReset}
                disabled={sendingReset}
              >
                <Key data-icon="inline-start" />
                {sendingReset ? "Sending..." : "Send Reset Email"}
              </Button>
            </div>

            <div className="flex items-center justify-between border p-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-semibold">Sign Out</span>
                <span className="text-[11px] text-muted-foreground">
                  Sign out of this device session
                </span>
              </div>
              <Button
                variant="destructive"
                size="xs"
                onClick={() => setSignOutOpen(true)}
              >
                <LogOut data-icon="inline-start" />
                Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Storage Summary */}
        <Card>
          <CardHeader className="border-b pb-3">
            <div className="flex items-center gap-2">
              <Database className="size-4 text-primary" />
              <CardTitle className="text-sm font-semibold">
                Usage Summary
              </CardTitle>
            </div>
            <CardDescription>
              Total records stored under your account
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="border bg-muted/20 p-3">
                <span className="font-mono text-xl font-bold">
                  {accounts.length}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Accounts
                </span>
              </div>
              <div className="border bg-muted/20 p-3">
                <span className="font-mono text-xl font-bold">
                  {transactions.length}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Transactions
                </span>
              </div>
              <div className="border bg-muted/20 p-3">
                <span className="font-mono text-xl font-bold">
                  {categories.length}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Categories
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={signOutOpen} onOpenChange={setSignOutOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sign Out of BankLog?</AlertDialogTitle>
            <AlertDialogDescription>
              You will be returned to the login screen and will need to sign
              back in to access your financial records.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={signingOut}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSignOutConfirm}
              disabled={signingOut}
              className="text-destructive-foreground bg-destructive hover:bg-destructive/90"
            >
              {signingOut ? "Signing Out..." : "Sign Out"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
