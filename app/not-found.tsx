import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-4">
      <div className="text-center">
        <h1 className="text-4xl font-bold">404</h1>
        <p className="mt-2 text-muted-foreground">
          This page doesn&apos;t exist.
        </p>
      </div>
      <Button render={<Link href="/" />} nativeButton={false}>
        Back to Dashboard
      </Button>
    </div>
  )
}
