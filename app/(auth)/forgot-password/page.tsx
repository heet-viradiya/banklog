"use client"

import { useState } from "react"
import Link from "next/link"
import { useAuth } from "@/components/auth-provider"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, ArrowLeft, CheckCircle2 } from "lucide-react"

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth()
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setSuccess(false)
    setLoading(true)
    try {
      await resetPassword(email)
      setSuccess(true)
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to send reset email"
      if (message.includes("user-not-found")) {
        setError("No account found with this email.")
      } else if (message.includes("invalid-email")) {
        setError("Invalid email address format.")
      } else {
        setError(message)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full border-border/70 shadow-lg backdrop-blur-sm">
      <CardHeader className="space-y-1 pb-4">
        <CardTitle className="text-xl font-bold">Reset password</CardTitle>
        <CardDescription>
          Enter your email and we'll send you a link to reset your password.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {success ? (
          <div className="flex flex-col items-center justify-center border border-emerald-500/20 bg-emerald-500/10 p-4 text-center">
            <CheckCircle2 className="mb-2 size-6 text-emerald-600" />
            <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              Reset email sent!
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Check your inbox at{" "}
              <strong className="text-foreground">{email}</strong> for
              instructions.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>
            {error && (
              <div className="border border-destructive/20 bg-destructive/10 p-2.5 text-xs text-destructive">
                {error}
              </div>
            )}
            <Button
              type="submit"
              className="mt-1 w-full font-semibold"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Sending link...
                </>
              ) : (
                "Send Reset Link"
              )}
            </Button>
          </form>
        )}
      </CardContent>
      <CardFooter className="justify-center border-t bg-muted/20 py-3">
        <Button
          variant="ghost"
          size="sm"
          render={<Link href="/login" />}
          nativeButton={false}
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1 size-3.5" />
          Back to login
        </Button>
      </CardFooter>
    </Card>
  )
}
