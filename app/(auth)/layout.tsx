"use client"

import { useAuth } from "@/components/auth-provider"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { Landmark } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && user) {
      router.replace("/")
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background">
        <Skeleton className="h-8 w-32" />
      </div>
    )
  }

  if (user) {
    return null
  }

  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center bg-background p-4">
      {/* Brand Header */}
      <div className="z-10 mb-6 flex items-center gap-2.5">
        <div className="flex size-8 items-center justify-center bg-primary text-primary-foreground">
          <Landmark className="size-4" />
        </div>
        <div className="flex flex-col">
          <span className="text-lg font-bold tracking-tight">BankLog</span>
        </div>
      </div>

      <div className="z-10 w-full max-w-sm">{children}</div>

      <p className="z-10 mt-8 text-center text-xs text-muted-foreground">
        Personal Finance Tracker • Cloud Synchronized
      </p>
    </div>
  )
}
