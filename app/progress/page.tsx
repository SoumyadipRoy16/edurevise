"use client"

import type React from "react"

import useSWR from "swr"
import { AppNavbar } from "@/components/app-navbar"
import { TrendingUp, Target, ThumbsUp, ThumbsDown, Filter } from "lucide-react"
import { ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Area, AreaChart } from "recharts"
import { useMemo, useState } from "react"
import Link from "next/link"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

type Attempt = {
  id: string
  date: string // ISO
  type: "MCQ" | "SAQ" | "LAQ"
  score: number
  strengths?: { topic: string; score: number }[]
  weaknesses?: { topic: string; score: number }[]
}

type ProgressResponse = {
  totalQuizzes: number
  avgScore: number
  strengths: { topic: string; score: number }[]
  weaknesses: { topic: string; score: number }[]
  attempts: Attempt[]
}

export default function ProgressPage() {
  const { data } = useSWR<ProgressResponse>("/api/progress", fetcher)
  const [filter, setFilter] = useState<"All" | "MCQ" | "SAQ" | "LAQ">("All")

  const filteredAttempts = useMemo(() => {
    if (!data?.attempts) return []
    if (filter === "All") return data.attempts
    return data.attempts.filter((a) => a.type === filter)
  }, [data, filter])

  const chartData = useMemo(
    () =>
      (filteredAttempts || []).map((a) => ({
        date: new Date(a.date).toLocaleDateString(),
        score: a.score,
      })),
    [filteredAttempts],
  )

  return (
    <div className="min-h-dvh bg-[radial-gradient(60%_60%_at_50%_0%,hsl(var(--primary)/0.08),transparent)]">
      <AppNavbar />

      {/* Top Stats */}
      <main className="mx-auto w-full max-w-[1200px] px-4 py-6 md:py-10 mt-[40px]">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Quizzes"
            value={data?.totalQuizzes ?? 0}
            icon={<TrendingUp className="h-5 w-5" />}
            gradient="from-sky-500 to-cyan-500"
          />
          <StatCard
            title="Average Score"
            value={data?.avgScore != null ? `${data?.avgScore}%` : "—"}
            icon={<Target className="h-5 w-5" />}
            gradient="from-emerald-500 to-lime-500"
          />
          <StatCard
            title="Strengths"
            value={data?.strengths?.length ?? 0}
            icon={<ThumbsUp className="h-5 w-5" />}
            gradient="from-indigo-500 to-sky-500"
          />
          <StatCard
            title="Weaknesses"
            value={data?.weaknesses?.length ?? 0}
            icon={<ThumbsDown className="h-5 w-5" />}
            gradient="from-rose-500 to-orange-500"
          />
        </section>

        {/* Main Chart */}
        <section className="mt-6 rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-medium">Scores Over Time</h3>
            <div className="inline-flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              {(["All", "MCQ", "SAQ", "LAQ"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={[
                    "rounded-full px-3 py-1 text-xs ring-1 transition",
                    filter === f
                      ? "bg-primary text-primary-foreground ring-primary"
                      : "bg-background text-foreground ring-border",
                  ].join(" ")}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="score" stroke="hsl(var(--primary))" fill="url(#g1)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Strengths / Weaknesses */}
        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
            <h3 className="font-medium mb-3">Strengths</h3>
            <div className="grid gap-2">
              {(data?.strengths || []).map((s) => (
                <div
                  key={s.topic}
                  className="rounded-lg bg-emerald-500/10 ring-1 ring-emerald-500/40 p-3 flex items-center justify-between"
                >
                  <span className="text-sm">{s.topic}</span>
                  <span className="text-sm font-medium">{s.score}%</span>
                </div>
              ))}
              {!data?.strengths?.length && <p className="text-sm text-muted-foreground">No data.</p>}
            </div>
          </div>

          <div className="rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
            <h3 className="font-medium mb-3">Weaknesses</h3>
            <div className="grid gap-2">
              {(data?.weaknesses || []).map((s) => (
                <div
                  key={s.topic}
                  className="rounded-lg bg-rose-500/10 ring-1 ring-rose-500/40 p-3 flex items-center justify-between"
                >
                  <span className="text-sm">{s.topic}</span>
                  <span className="text-sm font-medium">{s.score}%</span>
                </div>
              ))}
              {!data?.weaknesses?.length && <p className="text-sm text-muted-foreground">No data.</p>}
            </div>
          </div>
        </section>

        {/* Recent Attempts Table */}
        <section className="mt-6 rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
          <h3 className="font-medium mb-3">Recent Attempts</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="text-left py-2 pr-4">Date</th>
                  <th className="text-left py-2 pr-4">Type</th>
                  <th className="text-left py-2 pr-4">Score</th>
                  <th className="text-left py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {(data?.attempts || []).slice(0, 10).map((a) => (
                  <tr key={a.id} className="border-b border-border/60 last:border-0">
                    <td className="py-2 pr-4">{new Date(a.date).toLocaleString()}</td>
                    <td className="py-2 pr-4">{a.type}</td>
                    <td className="py-2 pr-4">{a.score}%</td>
                    <td className="py-2">
                      <Link href={`/progress?id=${a.id}`} className="text-primary hover:underline">
                        View details
                      </Link>
                    </td>
                  </tr>
                ))}
                {!data?.attempts?.length && (
                  <tr>
                    <td className="py-3 text-sm text-muted-foreground" colSpan={4}>
                      No attempts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  )
}

function StatCard({
  title,
  value,
  icon,
  gradient,
}: {
  title: string
  value: string | number
  icon: React.ReactNode
  gradient: string // tailwind from-... to-...
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
      <div className={`absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gradient-to-br ${gradient} opacity-20`} />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className="mt-2 text-2xl font-semibold">{value}</p>
        </div>
        <div className="rounded-lg bg-muted p-2 text-muted-foreground">{icon}</div>
      </div>
    </div>
  )
}
