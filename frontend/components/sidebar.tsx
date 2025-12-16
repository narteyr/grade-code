"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { FileText, Users, ListChecks, BarChart3, Settings } from "lucide-react"
import { cn } from "@/lib/utils"

const routes = [
  {
    label: "Assignments",
    icon: FileText,
    href: "/assignments",
  },
  {
    label: "Students",
    icon: Users,
    href: "/students",
  },
  {
    label: "Grading",
    icon: ListChecks,
    href: "/grading",
  },
  {
    label: "Analytics",
    icon: BarChart3,
    href: "/analytics",
  },
  {
    label: "Settings",
    icon: Settings,
    href: "/settings",
  },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <div className="flex h-full w-64 flex-col border-r bg-secondary/10">
      <div className="flex h-16 items-center border-b px-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <ListChecks className="h-5 w-5" />
          </div>
          <span className="text-lg font-semibold">Grade Code</span>
        </Link>
      </div>
      <nav className="flex-1 space-y-1 p-4">
        {routes.map((route) => (
          <Link
            key={route.href}
            href={route.href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              pathname === route.href
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
            )}
          >
            <route.icon className="h-4 w-4" />
            {route.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
