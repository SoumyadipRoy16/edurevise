"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import useSWR from "swr"
import { AppNavbar } from "@/components/app-navbar"
import { FileText, BrainCircuit, ListChecks, Type, BookOpenCheck, RefreshCw } from "lucide-react"
import dynamic from "next/dynamic"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

// react-pdf is client-only; load dynamically
const Document = dynamic(
  async () => {
    const mod = await import("react-pdf");
    // Match the worker version to the API version (5.3.93)
    mod.pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@5.3.93/build/pdf.worker.min.mjs`;
    return mod.Document;
  },
  { ssr: false }
);
const Page = dynamic(
  async () => {
    const mod = await import("react-pdf");
    return mod.Page;
  },
  { ssr: false }
);

// Update PdfItem type to match your MongoDB schema
type PdfItem = { 
  _id: string;  // MongoDB uses _id, not id
  filename: string;  // Your API returns filename, not name
  numPages?: number;
  uploadedAt?: string;
  size?: number;
  url?: string;
}

type QuestionBase = { id: string; prompt: string; type: "MCQ" | "SAQ" | "LAQ"; explanation?: string }
type MCQ = QuestionBase & { type: "MCQ"; options: string[]; correctIndex?: number }
type SAQ = QuestionBase & { type: "SAQ" }
type LAQ = QuestionBase & { type: "LAQ" }
type Question = MCQ | SAQ | LAQ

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

export default function QuizPage() {
  const { data: pdfsResponse } = useSWR<any>("/api/upload", fetcher)
  const [questionType, setQuestionType] = useState<"MCQ" | "SAQ" | "LAQ">("MCQ")
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [answers, setAnswers] = useState<Record<string, any>>({})
  const [submitting, setSubmitting] = useState(false)
  const [resultOpen, setResultOpen] = useState(false)
  const [results, setResults] = useState<{
    score: number
    breakdown: { id: string; correct: boolean; explanation?: string }[]
  } | null>(null)
  const [numPages, setNumPages] = useState<number>(1)

  // Extract PDFs array from the response
  const pdfs = useMemo(() => extractPdfsArray(pdfsResponse), [pdfsResponse])

  const selectedPdfId = useMemo(
    () => (typeof window !== "undefined" ? localStorage.getItem("selectedPdfId") || "all" : "all"),
    [],
  )

  const currentPdf = useMemo(() => {
    if (!pdfs || pdfs.length === 0) return undefined
    const pdf = selectedPdfId === "all" ? pdfs[0] : pdfs.find((p) => p._id === selectedPdfId) || pdfs[0]
    
    // Construct the URL if it doesn't exist
    if (pdf && !pdf.url) {
      return {
        ...pdf,
        url: `/api/pdf/${pdf._id}` // Construct URL from _id
      }
    }
    return pdf
  }, [pdfs, selectedPdfId])

  const onGenerate = async () => {
    if (!currentPdf?._id) return
    setQuestions(null)
    setAnswers({})
    setResults(null)
    
    try {
      const res = await fetch("/api/quiz/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pdfId: currentPdf._id, questionType }),
      })
      
      // Check if response is OK before parsing JSON
      if (!res.ok) {
        throw new Error(`API error: ${res.status} ${res.statusText}`)
      }
      
      const text = await res.text() // Get raw text first
      console.log('Raw API response:', text)
      
      if (!text) {
        throw new Error('Empty response from server')
      }
      
      const json = JSON.parse(text) // Parse manually
      console.log('Parsed JSON:', json)
      
      // Expecting json.questions: Question[]
      setQuestions(json?.questions || [])
    } catch (error) {
      console.error('Error generating quiz:', error)
      // You can set an error state here or show a toast notification
      alert('Failed to generate quiz. Please try again.')
    }
  }

  const onSubmit = async () => {
    if (!currentPdf?._id || !questions?.length) return
    setSubmitting(true)
    try {
      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pdfId: currentPdf._id,
          answers,
        }),
      })
      const json = await res.json()
      setResults(json)
      setResultOpen(true)
    } finally {
      setSubmitting(false)
    }
  }

  const setAnswer = (qid: string, value: any) => setAnswers((prev) => ({ ...prev, [qid]: value }))

  const qIndex = Object.keys(answers).length || 0
  const totalQ = questions?.length || 0

  return (
    <div className="min-h-dvh bg-[radial-gradient(60%_60%_at_50%_0%,hsl(var(--primary)/0.08),transparent)]">
      <AppNavbar />

      {/* Increase top margin under navbar to 40px */}
      <main className="mx-auto w-full max-w-[1200px] px-4 py-6 md:py-8 mt-[40px]">
        {/* Mobile tabs: PDF / Quiz */}
        <div className="md:hidden mb-4 grid grid-cols-2 gap-2">
          <button
            className="rounded-lg px-3 py-2 text-sm bg-background ring-1 ring-border shadow"
            onClick={() => document.getElementById("pdf-panel")?.scrollIntoView({ behavior: "smooth" })}
          >
            <span className="inline-flex items-center gap-2">
              <FileText className="h-4 w-4" /> PDF
            </span>
          </button>
          <button
            className="rounded-lg px-3 py-2 text-sm bg-background ring-1 ring-border shadow"
            onClick={() => document.getElementById("quiz-panel")?.scrollIntoView({ behavior: "smooth" })}
          >
            <span className="inline-flex items-center gap-2">
              <BrainCircuit className="h-4 w-4" /> Quiz
            </span>
          </button>
        </div>

        <section className="grid gap-4 md:grid-cols-5">
          {/* Left: PDF viewer */}
          <div
            id="pdf-panel"
            className="md:col-span-3 rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-3 md:p-4 shadow-sm"
          >
            {currentPdf?.url ? (
              <div className="h-[60vh] md:h-[72vh] overflow-auto rounded-lg bg-muted/40">
                {/* Prefer react-pdf */}
                <Document
                  file={currentPdf.url}
                  onLoadSuccess={({ numPages }) => {
                    console.log('PDF loaded successfully, pages:', numPages);
                    setNumPages(numPages);
                  }}
                  onLoadError={(error) => {
                    console.error('PDF load error:', error);
                    // You might want to set an error state here
                  }}
                  onError={(error) => {
                    console.error('PDF error:', error);
                  }}
                  loading={<div className="p-8 text-center text-sm text-muted-foreground">Loading PDF…</div>}
                  error={
                    <div className="p-8 text-center">
                      <div className="text-sm text-destructive mb-2">Failed to load PDF</div>
                      <button 
                        onClick={() => window.location.reload()}
                        className="text-xs text-muted-foreground hover:text-foreground"
                      >
                        Try refreshing
                      </button>
                    </div>
                  }
                >
                  {Array.from(new Array(numPages), (_, idx) => (
                    <Page
                      key={idx + 1}
                      pageNumber={idx + 1}
                      width={800}
                      renderTextLayer={false}
                      renderAnnotationLayer={false}
                    />
                  ))}
                </Document>
              </div>
            ) : (
              <div className="h-[60vh] md:h-[72vh] grid place-items-center text-sm text-muted-foreground">
                {pdfs && pdfs.length > 0 ? "No PDF URL available" : "No PDF found. Upload one from Dashboard."}
              </div>
            )}
          </div>

          {/* Right: Controls + Questions */}
          <div id="quiz-panel" className="md:col-span-2 flex flex-col gap-3">
            <div className="rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setQuestionType("MCQ")}
                  className={[
                    "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ring-1",
                    questionType === "MCQ"
                      ? "bg-primary text-primary-foreground ring-primary"
                      : "bg-background ring-border",
                  ].join(" ")}
                  title="Multiple Choice Questions"
                >
                  <ListChecks className="h-4 w-4" /> MCQ
                </button>
                <button
                  onClick={() => setQuestionType("SAQ")}
                  className={[
                    "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ring-1",
                    questionType === "SAQ"
                      ? "bg-primary text-primary-foreground ring-primary"
                      : "bg-background ring-border",
                  ].join(" ")}
                  title="Short Answer Questions"
                >
                  <Type className="h-4 w-4" /> SAQ
                </button>
                <button
                  onClick={() => setQuestionType("LAQ")}
                  className={[
                    "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ring-1",
                    questionType === "LAQ"
                      ? "bg-primary text-primary-foreground ring-primary"
                      : "bg-background ring-border",
                  ].join(" ")}
                  title="Long Answer Questions"
                >
                  <BookOpenCheck className="h-4 w-4" /> LAQ
                </button>

                <div className="ml-auto">
                  <button
                    onClick={onGenerate}
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground shadow hover:opacity-95"
                    title="Generate Quiz"
                    disabled={!currentPdf}
                  >
                    <BrainCircuit className="h-4 w-4" /> Generate Quiz
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
              {questions?.length ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Questions</span>
                    <span>
                      {Math.min(qIndex, questions.length)}/{questions.length}
                    </span>
                  </div>

                  {questions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="rounded-xl ring-1 ring-border bg-background p-3 md:p-4 shadow-sm transition hover:shadow"
                    >
                      <p className="font-medium">
                        {idx + 1}. {q.prompt}
                      </p>

                      {q.type === "MCQ" && "options" in q && (
                        <div className="mt-3 grid gap-2">
                          {q.options.map((opt, i) => {
                            const name = `q_${q.id}`
                            return (
                              <label
                                key={i}
                                className="inline-flex items-center gap-2 rounded-md ring-1 ring-border px-3 py-2 text-sm hover:bg-muted/50"
                              >
                                <input
                                  type="radio"
                                  name={name}
                                  className="accent-primary"
                                  checked={answers[q.id] === i}
                                  onChange={() => setAnswer(q.id, i)}
                                />
                                <span>{opt}</span>
                              </label>
                            )
                          })}
                        </div>
                      )}

                      {q.type === "SAQ" && (
                        <textarea
                          value={answers[q.id] || ""}
                          onChange={(e) => setAnswer(q.id, e.target.value)}
                          className="mt-3 w-full rounded-md border-0 ring-1 ring-border bg-muted/40 p-3 text-sm"
                          rows={3}
                          placeholder="Type your short answer..."
                        />
                      )}

                      {q.type === "LAQ" && (
                        <textarea
                          value={answers[q.id] || ""}
                          onChange={(e) => setAnswer(q.id, e.target.value)}
                          className="mt-3 w-full rounded-md border-0 ring-1 ring-border bg-muted/40 p-3 text-sm"
                          rows={6}
                          placeholder="Write your detailed answer..."
                        />
                      )}
                    </div>
                  ))}

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      disabled={!questions?.length || submitting}
                      onClick={onSubmit}
                      className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground shadow disabled:opacity-60"
                    >
                      Submit Quiz
                    </button>
                    <button
                      onClick={() => {
                        setQuestions(null)
                        setAnswers({})
                        setResults(null)
                      }}
                      className="inline-flex items-center gap-2 rounded-lg ring-1 ring-border bg-background px-4 py-2 text-sm shadow"
                    >
                      <RefreshCw className="h-4 w-4" /> Generate New Quiz
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {currentPdf ? "Choose a question type and click Generate Quiz." : "No PDF selected. Please upload a PDF first."}
                </p>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Results Modal */}
      {resultOpen && results && (
        <div
          className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setResultOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-background p-6 ring-1 ring-border shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold">Results</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Score: <span className="font-medium">{results.score}%</span>
            </p>

            <div className="mt-4 space-y-3 max-h-[50vh] overflow-auto pr-1">
              {results.breakdown.map((b, i) => (
                <div
                  key={b.id}
                  className={[
                    "rounded-lg p-3 ring-1 transition-all",
                    b.correct ? "ring-emerald-500/40 bg-emerald-500/5" : "ring-red-500/40 bg-red-500/5",
                  ].join(" ")}
                >
                  <p className="text-sm">
                    Q{i + 1}: {b.correct ? "Correct" : "Incorrect"}
                  </p>
                  {b.explanation && <p className="mt-1 text-xs text-muted-foreground">{b.explanation}</p>}
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setResultOpen(false)}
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