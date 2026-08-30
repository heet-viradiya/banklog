"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { useTheme } from "next-themes"
import { Moon, Sun, ChevronRight } from "lucide-react"

interface AppHeaderProps {
  title: string
  action?: React.ReactNode
}

export function AppHeader({ title, action }: AppHeaderProps) {
  const pathname = usePathname()
  const { theme, setTheme } = useTheme()

  const isHome = pathname === "/"

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-background/95 px-4 backdrop-blur-xs md:px-6">
      {/* Left: Sidebar trigger & Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2.5">
        <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground" />
        <Separator orientation="vertical" className="h-4" />

        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <Link
            href="/"
            className="font-medium transition-colors hover:text-foreground"
          >
            BankLog
          </Link>
          {!isHome && (
            <>
              <ChevronRight className="size-3 shrink-0 text-muted-foreground/60" />
              <span className="truncate font-medium text-foreground">
                {title}
              </span>
            </>
          )}
        </nav>
      </div>

      {/* Right: Custom Action + Theme Switcher */}
      <div className="flex items-center gap-2">
        {action}
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          title="Toggle Theme"
          className="text-muted-foreground hover:text-foreground"
        >
          <Sun className="size-4 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
          <Moon className="absolute size-4 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </div>
    </header>
  )
}
