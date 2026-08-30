"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import {
  LayoutDashboard,
  Landmark,
  ArrowLeftRight,
  Tags,
  Repeat,
  BarChart3,
  Upload,
  Download,
  Settings,
  LogOut,
  ChevronsUpDown,
  User,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
import { subscribeToAccounts } from "@/lib/services/account-service"
import { formatCurrency } from "@/lib/format"

const mainNavItems = [
  { title: "Dashboard", href: "/", icon: LayoutDashboard },
  { title: "Accounts", href: "/accounts", icon: Landmark },
  { title: "Transactions", href: "/transactions", icon: ArrowLeftRight },
]

const manageNavItems = [
  { title: "Categories", href: "/categories", icon: Tags },
  { title: "Recurring", href: "/recurring", icon: Repeat },
]

const toolsNavItems = [
  { title: "Reports", href: "/reports", icon: BarChart3 },
  { title: "Import", href: "/import", icon: Upload },
  { title: "Export", href: "/export", icon: Download },
]

export function SidebarNav() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, signOut } = useAuth()
  const [totalBalance, setTotalBalance] = useState<number | null>(null)

  useEffect(() => {
    if (!user) return
    const unsub = subscribeToAccounts(
      user.uid,
      (data) => {
        const bal = data
          .filter((a) => a.isActive)
          .reduce((sum, a) => sum + (a.currentBalance || 0), 0)
        setTotalBalance(bal)
      },
      () => {}
    )
    return () => unsub()
  }, [user])

  const displayName = user?.displayName || user?.email?.split("@")[0] || "User"
  const email = user?.email || ""
  const initials = displayName.slice(0, 2).toUpperCase()

  const [signOutOpen, setSignOutOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOutConfirm() {
    setSigningOut(true)
    try {
      await signOut()
      router.push("/login")
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <>
      <Sidebar variant="inset">
        <SidebarHeader className="p-3">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" render={<Link href="/" />}>
                <div className="flex size-8 items-center justify-center bg-primary text-primary-foreground">
                  <Landmark className="size-4" />
                </div>
                <div className="flex flex-col gap-0.5 leading-none">
                  <span className="text-sm font-semibold tracking-tight">
                    BankLog
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Personal Finance
                  </span>
                </div>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>

          {/* Live Balance Mini Stat */}
          {totalBalance !== null && (
            <div className="mt-2 flex items-center justify-between border border-border/40 bg-muted/50 px-3 py-2">
              <span className="text-[11px] font-medium text-muted-foreground">
                Total Net Worth
              </span>
              <span className="font-mono text-xs font-semibold tracking-tight tabular-nums">
                {formatCurrency(totalBalance)}
              </span>
            </div>
          )}
        </SidebarHeader>

        <SidebarSeparator />

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Platform</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {mainNavItems.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      render={<Link href={item.href} />}
                      isActive={
                        item.href === "/"
                          ? pathname === "/"
                          : pathname.startsWith(item.href)
                      }
                    >
                      <item.icon className="size-4" />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel>Manage</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {manageNavItems.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      render={<Link href={item.href} />}
                      isActive={pathname.startsWith(item.href)}
                    >
                      <item.icon className="size-4" />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel>Tools</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {toolsNavItems.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      render={<Link href={item.href} />}
                      isActive={pathname.startsWith(item.href)}
                    >
                      <item.icon className="size-4" />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="border-t p-2">
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger render={<SidebarMenuButton size="lg" />}>
                  <Avatar className="size-8">
                    {user?.photoURL && (
                      <AvatarImage
                        src={user.photoURL}
                        referrerPolicy="no-referrer"
                        alt={displayName}
                      />
                    )}
                    <AvatarFallback>
                      {user ? initials : <User className="size-4" />}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-col gap-0.5 leading-none">
                    <span className="truncate text-xs font-medium">
                      {displayName}
                    </span>
                    <span className="truncate text-[10px] text-muted-foreground">
                      {email}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-3.5 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top" align="start" className="w-56">
                  <DropdownMenuItem>
                    <Link
                      href="/settings"
                      className="flex w-full items-center gap-2"
                    >
                      <Settings className="size-4" />
                      <span>Settings</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setSignOutOpen(true)}
                    className="text-destructive focus:text-destructive"
                  >
                    <LogOut className="size-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>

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
