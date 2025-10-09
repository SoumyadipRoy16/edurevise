"use client"

import { useRouter } from "next/navigation"
import { Github, Chrome, User } from "lucide-react"

export default function LoginPage() {
  const router = useRouter()

  const handleGuest = () => {
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem("edurevise_guest", "1")
      }
    } catch {}
    router.push("/dashboard")
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-[radial-gradient(800px_400px_at_50%_-10%,hsl(var(--primary)/0.06),transparent_60%)]">
      <div className="w-full max-w-md rounded-2xl border border-border bg-background/70 backdrop-blur-xl shadow-lg p-6">
        <div className="text-center">
          <h1 className="text-2xl font-semibold tracking-tight">Welcome to EduRevise</h1>
          <p className="text-muted-foreground mt-1">Continue as guest or connect an account.</p>
        </div>

        <div className="mt-6 space-y-3">
          <button
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 bg-primary text-primary-foreground hover:opacity-90 transition shadow cursor-pointer"
            onClick={handleGuest}
          >
            <User className="w-4 h-4" />
            Login as Guest
          </button>

          <button
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 bg-muted text-muted-foreground cursor-not-allowed opacity-60"
            disabled
            aria-disabled="true"
            title="Coming soon"
          >
            <Chrome className="w-4 h-4" />
            Login with Google
          </button>

          <button
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 bg-muted text-muted-foreground cursor-not-allowed opacity-60"
            disabled
            aria-disabled="true"
            title="Coming soon"
          >
            <Github className="w-4 h-4" />
            Login with GitHub
          </button>
        </div>

        <p className="text-xs text-center text-muted-foreground mt-4">By continuing, you agree to our terms.</p>
      </div>
    </main>
  )
}
