"use client"

import type React from "react"
import { useMemo, useState } from "react"
import useSWR from "swr"
import Link from "next/link"
import { AppNavbar } from "@/components/app-navbar"
import { TrendingUp, Target, ThumbsUp, ThumbsDown, Filter } from "lucide-react"
import { ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Area, AreaChart } from "recharts"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

type Attempt = {
  id: string
  date: string // ISO
  type: "MCQ" | "SAQ" | "LAQ"
  score: number
}

type ProgressResponse = {
  totalQuizzes: number
  avgScore: number
  strengths: { topic: string; score: number }[]
  weaknesses: { topic: string; score: number }[]
  attempts: Attempt[]
}

export default function ProgressPage() {
  const { data, error, isLoading } = useSWR<ProgressResponse>("/api/progress", fetcher, {
    refreshInterval: 5000, // Refresh every 5 seconds
  })
  
  const [filter, setFilter] = useState<"All" | "MCQ" | "SAQ" | "LAQ">("All")

  // Log data for debugging
  useMemo(() => {
    if (data) {
      console.log('Progress data:', data);
    }
    if (error) {
      console.error('Progress error:', error);
    }
  }, [data, error]);

  const filteredAttempts = useMemo(() => {
    if (!data?.attempts) return []
    if (filter === "All") return data.attempts
    return data.attempts.filter((a) => a.type === filter)
  }, [data, filter])

  const chartData = useMemo(() => {
    if (!filteredAttempts || filteredAttempts.length === 0) return []
    
    return filteredAttempts.map((a) => ({
      date: new Date(a.date).toLocaleString('en-US', { 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      timestamp: new Date(a.date).getTime(),
      score: a.score,
    })).sort((a, b) => a.timestamp - b.timestamp)
  }, [filteredAttempts])

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-[radial-gradient(60%_60%_at_50%_0%,hsl(var(--primary)/0.08),transparent)]">
        <AppNavbar />
        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 md:py-10 mt-[40px]">
          {/* Stats Loading Shimmer */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
                <div className="animate-pulse">
                  <div className="h-4 bg-muted rounded w-1/2 mb-2"></div>
                  <div className="h-8 bg-muted rounded w-3/4 mt-2"></div>
                  <div className="ml-auto w-10 h-10 bg-muted rounded-lg mt-2"></div>
                </div>
              </div>
            ))}
          </section>

          {/* Chart Loading Shimmer */}
          <section className="mt-6 rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div className="h-6 bg-muted rounded w-1/4 animate-pulse"></div>
              <div className="flex gap-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-8 bg-muted rounded-full w-16 animate-pulse"></div>
                ))}
              </div>
            </div>
            <div className="h-64 flex items-center justify-center">
              <div className="animate-pulse text-muted-foreground">Loading chart data...</div>
            </div>
          </section>

          {/* Strengths/Weaknesses Loading Shimmer */}
          <section className="mt-6 grid gap-4 md:grid-cols-2">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
                <div className="h-6 bg-muted rounded w-1/3 mb-3 animate-pulse"></div>
                <div className="space-y-2">
                  {[...Array(3)].map((_, j) => (
                    <div key={j} className="h-12 bg-muted rounded-lg animate-pulse"></div>
                  ))}
                </div>
              </div>
            ))}
          </section>

          {/* Table Loading Shimmer */}
          <section className="mt-6 rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
            <div className="h-6 bg-muted rounded w-1/4 mb-3 animate-pulse"></div>
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex gap-4">
                  <div className="h-4 bg-muted rounded flex-1 animate-pulse"></div>
                  <div className="h-4 bg-muted rounded flex-1 animate-pulse"></div>
                  <div className="h-4 bg-muted rounded flex-1 animate-pulse"></div>
                  <div className="h-4 bg-muted rounded flex-1 animate-pulse"></div>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-dvh bg-[radial-gradient(60%_60%_at_50%_0%,hsl(var(--primary)/0.08),transparent)]">
        <AppNavbar />
        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 md:py-10 mt-[40px]">
          <div className="text-center text-destructive">Error loading progress data</div>
        </main>
      </div>
    )
  }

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
            value={data?.avgScore != null ? `${data.avgScore}%` : "—"}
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
          
          {chartData && chartData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="scoreGradient" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#ef4444" />
                      <stop offset="50%" stopColor="#eab308" />
                      <stop offset="100%" stopColor="#22c55e" />
                    </linearGradient>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="url(#scoreGradient)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="url(#scoreGradient)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="date" tickLine={false} axisLine={true} tick={false}/>
                  <YAxis domain={[0, 100]} tickLine={false} axisLine={true} />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="score" 
                    stroke="url(#scoreGradient)" 
                    fill="url(#g1)" 
                    strokeWidth={3} 
                    dot={{ r: 4, fill: "url(#scoreGradient)", strokeWidth: 2, stroke: '#fff' }}
                    activeDot={{ r: 6, fill: "url(#scoreGradient)", strokeWidth: 2, stroke: '#fff' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-muted-foreground">
              No quiz data available. Take a quiz to see your progress!
            </div>
          )}
        </section>

        {/* Strengths / Weaknesses */}
        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
            <h3 className="font-medium mb-3">Strengths</h3>
            <div className="grid gap-2">
              {data?.strengths && data.strengths.length > 0 ? (
                data.strengths.map((s) => (
                  <div
                    key={s.topic}
                    className="rounded-lg bg-emerald-500/10 ring-1 ring-emerald-500/40 p-3 flex items-center justify-between"
                  >
                    <span className="text-sm font-medium">{s.topic}</span>
                    <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                      {s.score}%
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  Complete quizzes to identify your strengths!
                </p>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
            <h3 className="font-medium mb-3">Weaknesses</h3>
            <div className="grid gap-2">
              {data?.weaknesses && data.weaknesses.length > 0 ? (
                data.weaknesses.map((s) => (
                  <div
                    key={s.topic}
                    className="rounded-lg bg-rose-500/10 ring-1 ring-rose-500/40 p-3 flex items-center justify-between"
                  >
                    <span className="text-sm font-medium">{s.topic}</span>
                    <span className="text-sm font-semibold text-rose-600 dark:text-rose-400">
                      {s.score}%
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  {data?.strengths && data.strengths.length > 0 
                    ? "Great job! No weaknesses found." 
                    : "Complete quizzes to identify areas for improvement."}
                </p>
              )}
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
                  <th className="text-left py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {data?.attempts && data.attempts.length > 0 ? (
                  data.attempts.slice(0, 10).map((a) => (
                    <tr key={a.id} className="border-b border-border/60 last:border-0">
                      <td className="py-3 pr-4">
                        {new Date(a.date).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                      <td className="py-3 pr-4">
                        <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-1 text-xs font-medium">
                          {a.type}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <span className={[
                          "font-semibold",
                          a.score >= 70 ? "text-emerald-600 dark:text-emerald-400" :
                          a.score >= 50 ? "text-yellow-600 dark:text-yellow-400" :
                          "text-rose-600 dark:text-rose-400"
                        ].join(" ")}>
                          {a.score}%
                        </span>
                      </td>
                      <td className="py-3">
                        <span className={[
                          "inline-flex items-center rounded-full px-2 py-1 text-xs font-medium",
                          a.score >= 70 ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" :
                          a.score >= 50 ? "bg-yellow-500/10 text-yellow-700 dark:text-yellow-300" :
                          "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                        ].join(" ")}>
                          {a.score >= 70 ? "Excellent" : a.score >= 50 ? "Good" : "Needs Work"}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="py-6 text-center text-sm text-muted-foreground" colSpan={4}>
                      No quiz attempts yet. <Link href="/quiz" className="text-primary hover:underline">Take your first quiz!</Link>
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
  gradient: string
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