"use client"

import { useEffect, useMemo, useState } from "react"
import useSWR, { mutate } from "swr"
import Link from "next/link"
import { AppNavbar } from "@/components/app-navbar"
import { Brain, Upload, BarChart3, ChevronDown } from "lucide-react"
import FileUpload from "@/components/ui/file-upload"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

// Update PdfItem type to match your MongoDB schema
type PdfItem = { 
  _id: string;  // MongoDB uses _id, not id
  filename: string;  // Your API returns filename, not name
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

// Helper function to safely extract PDFs array from API response
const extractPdfsArray = (data: any): PdfItem[] => {
  if (!data) return []
  
  // If data is already an array, return it
  if (Array.isArray(data)) return data
  
  // If data has a pdfs property that's an array, return that
  if (data.pdfs && Array.isArray(data.pdfs)) return data.pdfs
  
  // If data has a data property that's an array, return that
  if (data.data && Array.isArray(data.data)) return data.data
  
  // Otherwise return empty array
  return []
}

export default function DashboardPage() {
  const [showUpload, setShowUpload] = useState(false)
  const [selectedPdfId, setSelectedPdfId] = useState<string | "all">("all")

  // Update the SWR call to handle the nested response
  const { data: pdfsResponse } = useSWR<any>("/api/upload", fetcher)
  const { data: progress } = useSWR<ProgressResponse>("/api/progress", fetcher)

  // Extract PDFs array from the response
  const pdfs = useMemo(() => extractPdfsArray(pdfsResponse), [pdfsResponse])

  // Debug: log the data to see what's happening
  useEffect(() => {
    console.log("PDFs API Response:", pdfsResponse)
    console.log("Extracted PDFs:", pdfs)
  }, [pdfsResponse, pdfs])

  // hydrate selected from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("selectedPdfId")
    if (saved) setSelectedPdfId(saved)
  }, [])
  
  useEffect(() => {
    localStorage.setItem("selectedPdfId", selectedPdfId)
  }, [selectedPdfId])

  const selectedPdf = useMemo(() => {
    if (!pdfs || selectedPdfId === "all") return undefined
    return pdfs.find((p) => p._id === selectedPdfId)
  }, [pdfs, selectedPdfId])

  const onUploaded = () => {
    setShowUpload(false)
    mutate("/api/upload")
  }

  return (
    <div className="min-h-dvh bg-[radial-gradient(60%_60%_at_50%_0%,hsl(var(--primary)/0.08),transparent)]">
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
                onChange={(e) => setSelectedPdfId(e.target.value)}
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
            className="group rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-6 shadow-sm hover:shadow-md transition-all"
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
            className="group rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-6 text-left shadow-sm hover:shadow-md transition-all"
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
          <div className="rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">Total Quizzes</p>
            <p className="mt-2 text-2xl font-semibold">{progress?.totalQuizzes ?? 0}</p>
          </div>
          <div className="rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">Average Score</p>
            <p className="mt-2 text-2xl font-semibold">{progress?.avgScore != null ? `${progress.avgScore}%` : "—"}</p>
          </div>
          <div className="rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
            <p className="text-xs text-muted-foreground flex items-center gap-2">
              Recent Scores <BarChart3 className="h-4 w-4" />
            </p>
            <div className="mt-2 h-24">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={progress?.recent || []}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Bar dataKey="score" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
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