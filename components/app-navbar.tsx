"use client"

import Image from "next/image"
import Link from "next/link"
import { LogOut, LayoutGrid, BarChart3, MessageSquare, Brain } from "lucide-react"
import { NavBar } from "@/components/ui/tubelight-navbar"
import { cn } from "@/lib/utils"

const navItems = [
  { name: "Dashboard", url: "/dashboard", icon: LayoutGrid },
  { name: "Quiz", url: "/quiz", icon: Brain },
  { name: "Progress", url: "/progress", icon: BarChart3 },
  { name: "Chat", url: "/chat", icon: MessageSquare },
]

export function AppNavbar({ className }: { className?: string }) {
  return (
    <header className={cn("fixed top-0 left-0 right-0 z-40", className)}>
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <div className="mt-3 h-14 flex items-center justify-between rounded-full border border-border bg-background/60 backdrop-blur supports-[backdrop-filter]:bg-background/40 shadow-sm">
          {/* Left: Logo (no text) */}
          <Link href="/dashboard" className="flex items-center h-full pl-3" aria-label="Home">
            <Image
              src="/edurevise-mark.jpg"
              alt="Edurevise mark"
              width={40}
              height={40}
              className="h-10 w-auto"
              priority
            />
          </Link>

          {/* Center: Nav items in tubelight style (inline) */}
          <div className="flex-1 flex justify-center">
            <NavBar items={navItems} inline />
          </div>

          {/* Right: Logout icon */}
          <div className="pr-3">
            <Link
              href="/"
              aria-label="Logout"
              className="inline-flex items-center justify-center rounded-full p-2 bg-background/70 border border-border hover:bg-muted transition"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}
