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

type PdfItem = { 
  _id: string;
  filename: string;
  numPages?: number;
  uploadedAt?: string;
  size?: number;
  url?: string;
}

type QuestionBase = { id: string; prompt: string; type: "MCQ" | "SAQ" | "LAQ"; explanation?: string }
type MCQ = QuestionBase & { type: "MCQ"; options: string[]; correctIndex?: number; correctAnswer?: string }
type SAQ = QuestionBase & { type: "SAQ"; correctAnswer?: string }
type LAQ = QuestionBase & { type: "LAQ"; correctAnswer?: string }
type Question = MCQ | SAQ | LAQ

const extractPdfsArray = (data: any): PdfItem[] => {
  if (!data) return []
  if (Array.isArray(data)) return data
  if (data.pdfs && Array.isArray(data.pdfs)) return data.pdfs
  if (data.data && Array.isArray(data.data)) return data.data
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
    breakdown: { id: string; correct: boolean; explanation?: string; userAnswer?: string; correctAnswer?: string }[]
  } | null>(null)
  const [numPages, setNumPages] = useState<number>(1)

  const pdfs = useMemo(() => extractPdfsArray(pdfsResponse), [pdfsResponse])

  const selectedPdfId = useMemo(
    () => (typeof window !== "undefined" ? localStorage.getItem("selectedPdfId") || "all" : "all"),
    [],
  )

  const currentPdf = useMemo(() => {
    if (!pdfs || pdfs.length === 0) return undefined
    const pdf = selectedPdfId === "all" ? pdfs[0] : pdfs.find((p) => p._id === selectedPdfId) || pdfs[0]
    
    if (pdf && !pdf.url) {
      return {
        ...pdf,
        url: `/api/pdf/${pdf._id}`
      }
    }
    return pdf
  }, [pdfs, selectedPdfId])

  const onGenerate = async () => {
    if (!currentPdf?._id) {
      alert('No PDF selected. Please upload a PDF first.');
      return;
    }
    
    setQuestions(null)
    setAnswers({})
    setResults(null)
    
    const loadingToast = document.createElement('div');
    loadingToast.className = 'fixed top-4 right-4 bg-primary text-primary-foreground px-4 py-2 rounded-lg shadow-lg z-50';
    loadingToast.textContent = 'Generating quiz... This may take 20-30 seconds';
    document.body.appendChild(loadingToast);
    
    try {
      console.log('Requesting quiz generation:', {
        pdfId: currentPdf._id,
        questionType: questionType
      });
      
      const res = await fetch("/api/quiz/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          pdfId: currentPdf._id, 
          questionType: questionType,
          count: 5 
        }),
      })
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error('API error response:', errorText);
        throw new Error(`API error: ${res.status} - ${errorText}`);
      }
      
      const text = await res.text()
      console.log('Raw API response:', text.substring(0, 200) + '...');
      
      if (!text) {
        throw new Error('Empty response from server')
      }
      
      const json = JSON.parse(text)
      
      if (!json.questions || !Array.isArray(json.questions)) {
        console.error('Invalid response structure:', json);
        throw new Error('Invalid response structure from server');
      }
      
      if (json.questions.length === 0) {
        throw new Error('No questions were generated. Please try again.');
      }
      
      console.log(`Successfully loaded ${json.questions.length} questions`);
      setQuestions(json.questions)
      
      document.body.removeChild(loadingToast);
      const successToast = document.createElement('div');
      successToast.className = 'fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg z-50';
      successToast.textContent = `Quiz generated! ${json.questions.length} questions ready.`;
      document.body.appendChild(successToast);
      setTimeout(() => {
        if (document.body.contains(successToast)) {
          document.body.removeChild(successToast);
        }
      }, 3000);
      
    } catch (error: any) {
      console.error('Error generating quiz:', error)
      
      if (document.body.contains(loadingToast)) {
        document.body.removeChild(loadingToast);
      }
      
      const errorToast = document.createElement('div');
      errorToast.className = 'fixed top-4 right-4 bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg z-50 max-w-md';
      errorToast.textContent = `Failed to generate quiz: ${error.message}`;
      document.body.appendChild(errorToast);
      setTimeout(() => {
        if (document.body.contains(errorToast)) {
          document.body.removeChild(errorToast);
        }
      }, 5000);
    }
  }

  const onSubmit = async () => {
    if (!currentPdf?._id || !questions?.length) {
      alert('Please generate a quiz first');
      return;
    }
    
    setSubmitting(true)
    
    try {
      console.log('Submitting quiz:', {
        pdfId: currentPdf._id,
        questionType,
        answersCount: Object.keys(answers).length,
        questionsCount: questions.length
      });
      
      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pdfId: currentPdf._id,
          answers,
          questions,
          questionType
        }),
      })
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error('Submit error:', errorText);
        throw new Error(`Failed to submit: ${res.status} - ${errorText}`);
      }
      
      const json = await res.json()
      console.log('Submit response:', json);
      
      setResults(json)
      setResultOpen(true)
    } catch (error: any) {
      console.error('Error submitting quiz:', error);
      alert(`Failed to submit quiz: ${error.message}`);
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

      <main className="mx-auto w-full max-w-[1200px] px-4 py-6 md:py-8 mt-[40px]">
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
          <div
            id="pdf-panel"
            className="md:col-span-3 rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-3 md:p-4 shadow-sm"
          >
            {currentPdf?.url ? (
              <div className="h-[60vh] md:h-[72vh] overflow-auto rounded-lg bg-muted/40">
                <Document
                  file={currentPdf.url}
                  onLoadSuccess={({ numPages }) => setNumPages(numPages)}
                  loading={<div className="p-8 text-center text-sm text-muted-foreground">Loading PDF…</div>}
                  error={
                    <div className="p-8 text-center">
                      <div className="text-sm text-destructive mb-2">Failed to load PDF</div>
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

          <div id="quiz-panel" className="md:col-span-2 flex flex-col gap-3">
            <div className="rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setQuestionType("MCQ")}
                  className={[
                    "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ring-1 cursor-pointer",
                    questionType === "MCQ"
                      ? "bg-primary text-primary-foreground ring-primary"
                      : "bg-background ring-border",
                  ].join(" ")}
                >
                  <ListChecks className="h-4 w-4" /> MCQ
                </button>
                <button
                  onClick={() => setQuestionType("SAQ")}
                  className={[
                    "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ring-1 cursor-pointer",
                    questionType === "SAQ"
                      ? "bg-primary text-primary-foreground ring-primary"
                      : "bg-background ring-border",
                  ].join(" ")}
                >
                  <Type className="h-4 w-4" /> SAQ
                </button>
                <button
                  onClick={() => setQuestionType("LAQ")}
                  className={[
                    "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ring-1 cursor-pointer",
                    questionType === "LAQ"
                      ? "bg-primary text-primary-foreground ring-primary"
                      : "bg-background ring-border",
                  ].join(" ")}
                >
                  <BookOpenCheck className="h-4 w-4" /> LAQ
                </button>

                <div className="ml-auto">
                  <button
                    onClick={onGenerate}
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground shadow hover:opacity-95 cursor-pointer"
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
                      {submitting ? 'Submitting...' : 'Submit Quiz'}
                    </button>
                    <button
                      onClick={() => {
                        setQuestions(null)
                        setAnswers({})
                        setResults(null)
                      }}
                      className="inline-flex items-center gap-2 rounded-lg ring-1 ring-border bg-background px-4 py-2 text-sm shadow"
                    >
                      <RefreshCw className="h-4 w-4" /> New Quiz
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {currentPdf ? "Choose a question type and click Generate Quiz." : "No PDF selected."}
                </p>
              )}
            </div>
          </div>
        </section>
      </main>

      {resultOpen && results && (
        <div
          className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setResultOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-background p-6 ring-1 ring-border shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold">Quiz Results</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Score: <span className="font-medium text-lg">{results.score}%</span>
              <span className="ml-2">({results.breakdown.filter(b => b.correct).length}/{results.breakdown.length} correct)</span>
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
                  <p className="text-sm font-medium">
                    Q{i + 1}: {b.correct ? "✓ Correct" : "✗ Incorrect"}
                  </p>
                  {b.userAnswer && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Your answer: {b.userAnswer}
                    </p>
                  )}
                  {!b.correct && b.correctAnswer && (
                    <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                      Correct answer: {b.correctAnswer}
                    </p>
                  )}
                  {b.explanation && (
                    <p className="mt-1 text-xs text-muted-foreground">{b.explanation}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setResultOpen(false)}
                className="rounded-lg px-4 py-2 text-sm bg-primary text-primary-foreground hover:opacity-90"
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