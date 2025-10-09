"use client"

import { useEffect, useMemo, useState } from "react"
import useSWR, { mutate } from "swr"
import Link from "next/link"
import { AppNavbar } from "@/components/app-navbar"
import { Brain, Upload, BarChart3, ChevronDown } from "lucide-react"
import FileUpload from "@/components/ui/file-upload"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

type PdfItem = { 
  _id: string;
  filename: string;
  numPages?: number;
  uploadedAt?: string;
  size?: number;
  url?: string;
}

type ProgressPoint = { date: string; score: number; type?: string }
type ProgressResponse = {
  totalQuizzes: number
  avgScore: number
  recent: ProgressPoint[]
}

const extractPdfsArray = (data: any): PdfItem[] => {
  if (!data) return []
  if (Array.isArray(data)) return data
  if (data.pdfs && Array.isArray(data.pdfs)) return data.pdfs
  if (data.data && Array.isArray(data.data)) return data.data
  return []
}

export default function DashboardPage() {
  const [showUpload, setShowUpload] = useState(false)
  const [selectedPdfId, setSelectedPdfId] = useState<string | "all">("all")
  const [showAllPdfWarning, setShowAllPdfWarning] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 1000)
    return () => clearTimeout(timer)
  }, [])

  const { data: pdfsResponse } = useSWR<any>("/api/upload", fetcher)
  const { data: progress } = useSWR<ProgressResponse>("/api/progress", fetcher)

  const pdfs = useMemo(() => extractPdfsArray(pdfsResponse), [pdfsResponse])

  useEffect(() => {
    const saved = localStorage.getItem("selectedPdfId")
    if (saved && saved !== "all") {
      setSelectedPdfId(saved)
    }
  }, [])
  
  useEffect(() => {
    localStorage.setItem("selectedPdfId", selectedPdfId)
  }, [selectedPdfId])

  useEffect(() => {
    console.log("Progress data:", progress)
    console.log("Recent scores data:", progress?.recent)
  }, [progress])

  const selectedPdf = useMemo(() => {
    if (!pdfs || selectedPdfId === "all") return undefined
    return pdfs.find((p) => p._id === selectedPdfId)
  }, [pdfs, selectedPdfId])

  const onUploaded = () => {
    setShowUpload(false)
    mutate("/api/upload")
  }

  const LoadingShimmer = () => (
    <div className="min-h-dvh bg-gradient-to-br from-background via-background to-muted/20">
      <AppNavbar />
      <main className="mx-auto w-full max-w-[1200px] px-4 py-6 md:py-10 mt-[40px]">
        {/* Header shimmer */}
        <div className="mb-8 animate-pulse">
          <div className="h-8 bg-muted rounded w-1/3 mb-2"></div>
          <div className="h-4 bg-muted rounded w-1/2"></div>
        </div>
        
        {/* Action buttons shimmer */}
        <div className="grid gap-4 md:grid-cols-2 mb-6">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-2xl bg-muted/50 p-6 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-muted p-3 h-12 w-12"></div>
                <div className="space-y-2">
                  <div className="h-5 bg-muted rounded w-32"></div>
                  <div className="h-4 bg-muted rounded w-48"></div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Stats shimmer */}
        <div className="grid gap-4 md:grid-cols-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl bg-muted/50 p-4 h-32">
              <div className="h-4 bg-muted rounded w-24 mb-4"></div>
              <div className="h-8 bg-muted rounded w-16"></div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )

  if (isLoading) {
    return <LoadingShimmer />
  }

  return (
    <div className="min-h-dvh bg-gradient-to-br from-background via-background to-muted/20">
      <AppNavbar />

      {/* increase top margin under navbar to 40px */}
      <main className="mx-auto w-full max-w-[1200px] px-4 py-6 md:py-10 mt-[40px]">
        {/* Header with title + PDF selector */}
        <header className="mb-6 md:mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold text-balance">EduRevise</h1>
            <p className="text-sm text-muted-foreground">Upload textbooks, generate quizzes, and track progress.</p>
          </div>

          <div className="inline-flex items-center gap-2">
            <div className="relative">
              <select
                value={selectedPdfId}
                onChange={(e) => {
                  if (e.target.value === "all") {
                    setShowAllPdfWarning(true)
                  } else {
                    setSelectedPdfId(e.target.value)
                  }
                }}
                className="appearance-none rounded-xl bg-background/80 ring-1 ring-border px-4 py-2 pr-10 text-sm text-foreground shadow-sm backdrop-blur"
              >
                <option value="all">All PDFs</option>
                {pdfs.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.filename}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            </div>
          </div>
        </header>

        {/* Hero actions */}
        <section className="grid gap-4 md:grid-cols-2">
          <Link
            href="/quiz"
            className="group rounded-2xl bg-background/60 backdrop-blur-lg ring-1 ring-border p-6 shadow-sm hover:shadow-md transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-primary/10 p-3 text-primary">
                <Brain className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-medium">Start Quiz</h3>
                <p className="text-sm text-muted-foreground">Generate questions with explanations from your PDFs.</p>
              </div>
            </div>
          </Link>

          <button
            onClick={() => setShowUpload(true)}
            className="group rounded-2xl bg-background/60 backdrop-blur-lg ring-1 ring-border p-6 text-left shadow-sm hover:shadow-md transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-primary/10 p-3 text-primary">
                <Upload className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-medium">Upload PDF</h3>
                <p className="text-sm text-muted-foreground">Add new textbooks and study materials.</p>
              </div>
            </div>
          </button>
        </section>

        {/* Stats + chart */}
        <section className="mt-6 grid gap-4 md:grid-cols-3">
          {/* Total Quizzes Card */}
          <div className="rounded-2xl bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/30 dark:to-blue-900/20 backdrop-blur-lg ring-1 ring-blue-200 dark:ring-blue-800 p-6 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-2">Total Quizzes</p>
                <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">{progress?.totalQuizzes ?? 0}</p>
              </div>
              <div className="rounded-xl bg-blue-500/10 p-3">
                <Brain className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-blue-200 dark:border-blue-800">
              <p className="text-xs text-blue-600 dark:text-blue-400">Knowledge sessions completed</p>
            </div>
          </div>

          {/* Average Score Card */}
          <div className="rounded-2xl bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950/30 dark:to-green-900/20 backdrop-blur-lg ring-1 ring-green-200 dark:ring-green-800 p-6 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-600 dark:text-green-400 mb-2">Average Score</p>
                <p className="text-3xl font-bold text-green-900 dark:text-green-100">
                  {progress?.avgScore != null ? `${progress.avgScore}%` : "—"}
                </p>
              </div>
              <div className="rounded-xl bg-green-500/10 p-3">
                <BarChart3 className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-green-200 dark:border-green-800">
              <p className="text-xs text-green-600 dark:text-green-400">Overall performance</p>
            </div>
          </div>

          {/* Recent Scores Chart Card */}
          <div className="rounded-2xl bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950/30 dark:to-purple-900/20 backdrop-blur-lg ring-1 ring-purple-200 dark:ring-purple-800 p-6 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium text-purple-600 dark:text-purple-400 flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Recent Scores
              </p>
              <div className="text-xs text-purple-600 dark:text-purple-400 bg-purple-500/10 px-2 py-1 rounded-full">
                {progress?.recent?.length || 0} attempts
              </div>
            </div>
            <div className="h-32">
              {progress?.recent && progress.recent.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={progress.recent}
                    margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.1} vertical={false} />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 10 }} 
                      tickLine={false} 
                      axisLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis 
                      domain={[0, 100]} 
                      tick={{ fontSize: 10 }} 
                      tickLine={false} 
                      axisLine={false}
                      width={25}
                    />
                    <Tooltip 
                      cursor={{ fill: 'hsl(var(--muted))', opacity: 0.3 }}
                      contentStyle={{ 
                        backgroundColor: 'white',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                        fontSize: '12px',
                        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
                      }}
                      formatter={(value: number) => [`${value}%`, 'Score']}
                      labelFormatter={(label) => `Date: ${label}`}
                    />
                    <Bar 
                      dataKey="score" 
                      fill="hsl(262, 83%, 58%)" 
                      radius={[4, 4, 0, 0]}
                      opacity={0.8}
                      name="Score"
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-sm">
                  <BarChart3 className="h-8 w-8 mb-2 opacity-50" />
                  <p>No quiz data yet</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mt-6">
          <Link
            href="/progress"
            className="inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm shadow hover:opacity-95 transition"
          >
            View Detailed Progress
          </Link>
        </section>
      </main>

      {/* All PDF Warning Modal */}
      {showAllPdfWarning && (
        <div
          className="fixed inset-0 z-[70] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-background p-6 ring-1 ring-border shadow-xl">
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-amber-600 mb-2">Selection Required</h2>
              <p className="text-sm text-muted-foreground">
                Please choose an existing PDF or upload a new one. Kindly refrain from selecting "All PDFs".
              </p>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setShowAllPdfWarning(false)}
                className="rounded-lg bg-amber-600 text-white px-4 py-2 text-sm hover:bg-amber-700 transition-colors"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUpload && (
        <div
          className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowUpload(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-background p-6 ring-1 ring-border shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4">
              <h2 className="text-lg font-semibold">Upload a PDF</h2>
              <p className="text-sm text-muted-foreground">Supported format: PDF</p>
            </div>
            <FileUpload onUploaded={onUploaded} />
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setShowUpload(false)}
                className="rounded-lg px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}