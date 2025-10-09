"use client"

import { useEffect, useRef, useState } from "react"
import useSWR from "swr"
import { AppNavbar } from "@/components/app-navbar"
import { Plus, Pencil, Trash2, Send, Paperclip, Menu, PanelRightOpen, PanelLeftOpen } from "lucide-react"
import { ChatBubble, ChatBubbleAvatar, ChatBubbleMessage } from "@/components/ui/chat-bubble"
import ThumbnailButton from "@/components/ui/thumbnail-button-video-player"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"

type ChatMeta = {
  id: string
  title: string
  firstMessagePreview?: string
  createdAt: string // ISO
}

type Message = {
  id: string
  role: "user" | "assistant"
  content: string
  createdAt: string // ISO
  fileName?: string
  isGeneratingVideos?: boolean
}

type Video = { youtubeId: string; title: string; thumbnailUrl?: string }

const fetcher = (url: string, opts?: RequestInit) => fetch(url, opts).then((r) => r.json())

export default function ChatPage() {
  const [selectedPdfId, setSelectedPdfId] = useState<string | "all">("all")
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null)
  const [draftTitle, setDraftTitle] = useState<string>("")
  const [renamingId, setRenamingId] = useState<string | null>(null)

  const [showLeft, setShowLeft] = useState(false)
  const [showRight, setShowRight] = useState(false)

  const [input, setInput] = useState("")
  const [attaching, setAttaching] = useState<FileList | null>(null)
  const [sending, setSending] = useState(false)

  // derive current pdf
  useEffect(() => {
    const saved = localStorage.getItem("selectedPdfId")
    if (saved) setSelectedPdfId(saved as any)
  }, [])

  // chats list
  const { data: chatsData, mutate: mutateChats } = useSWR(
    selectedPdfId ? `/api/chat?pdfId=${encodeURIComponent(String(selectedPdfId))}` : null,
    fetcher,
  );

  // Ensure chats is always an array
  const chats = Array.isArray(chatsData?.chats) ? chatsData.chats : 
                Array.isArray(chatsData) ? chatsData : [];

  // messages for selected chat
  const { data: messages, mutate: mutateMessages } = useSWR<Message[]>(
    selectedChatId ? `/api/chat?chatId=${encodeURIComponent(selectedChatId)}` : null,
    fetcher,
  )

  // videos
  const { data: videosData, error: videosError } = useSWR(
    selectedPdfId && selectedPdfId !== "all" 
      ? [`/api/youtube`, { method: "POST", body: JSON.stringify({ pdfId: selectedPdfId }) }] 
      : null,
    ([url, init]) => fetcher(url, { ...init, headers: { "Content-Type": "application/json" } }),
  );

  // Extract videos from the response or default to empty array
  const videos = videosData?.videos || [];

  // auto-scroll to bottom
  const listRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" })
  }, [messages, sending])

  const onNewChat = async () => {
    // Backend should create a new chat and return its id/title
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "new", pdfId: selectedPdfId }),
    })
    const json = await res.json()
    await mutateChats()
    setSelectedChatId(json?.chatId || null)
  }

  const onRename = async (id: string, title: string) => {
    await fetch("/api/chat", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chatId: id, title }),
    })
    setRenamingId(null)
    setDraftTitle("")
    mutateChats()
  }

  const onDelete = async (id: string) => {
    await fetch(`/api/chat?chatId=${encodeURIComponent(id)}`, { method: "DELETE" })
    if (selectedChatId === id) setSelectedChatId(null)
    mutateChats()
  }

  const onSend = async () => {
    if (!input.trim() && !attaching?.length) return
    
    const payload: any = {
      message: input || "Attached PDF for analysis",
      pdfId: selectedPdfId,
      chatId: selectedChatId,
    }

    // Attach PDFs if provided
    if (attaching?.length) {
      // Handle PDF upload - send as JSON with file info
      // Backend will process the PDF upload separately
      payload.hasAttachment = true
      payload.fileName = attaching[0].name
    }

    // JSON payload
    setSending(true)
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (json?.chatId && !selectedChatId) setSelectedChatId(json.chatId)
      mutateMessages()
      mutateChats()
    } finally {
      setSending(false)
      setInput("")
      setAttaching(null)
    }
  }

  const userAvatar = (
    <ChatBubbleAvatar
      fallback="US"
      src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=64&h=64&fit=crop&crop=faces&q=80"
    />
  )
  const botAvatar = (
    <ChatBubbleAvatar
      fallback="AI"
      src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=64&h=64&fit=crop&crop=faces&q=80"
    />
  )

  return (
    <div className="min-h-dvh bg-[radial-gradient(60%_60%_at_50%_0%,hsl(var(--primary)/0.08),transparent)]">
      <AppNavbar />

      {/* main layout with top margin to avoid navbar overlap */}
      <main className="mx-auto w-full max-w-[1200px] px-4 mt-[100px] md:h-[calc(100dvh-40px)]">
        {/* mobile controls */}
        <div className="md:hidden py-3 flex items-center gap-2">
          <button
            onClick={() => setShowLeft((s) => !s)}
            className="rounded-lg ring-1 ring-border bg-background px-3 py-2 text-sm inline-flex items-center gap-2"
          >
            <Menu className="h-4 w-4" /> Chats
          </button>
          <button
            onClick={() => setShowRight((s) => !s)}
            className="ml-auto rounded-lg ring-1 ring-border bg-background px-3 py-2 text-sm inline-flex items-center gap-2"
          >
            Videos <PanelRightOpen className="h-4 w-4" />
          </button>
        </div>

        <div className="grid md:grid-cols-12 gap-4 md:gap-6 pb-6 md:h-full">
          {/* LEFT SIDEBAR */}
          <aside
            className={cn(
              "md:col-span-3 rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-3 md:p-4 shadow-sm md:h-full flex flex-col",
              "md:block",
              showLeft ? "block" : "hidden md:block",
            )}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium">Chats</h3>
              <button
                onClick={onNewChat}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-xs text-primary-foreground shadow"
              >
                <Plus className="h-3.5 w-3.5" /> New Chat
              </button>
            </div>

            <div className="space-y-2 max-h-[60vh] md:max-h-none md:flex-1 md:overflow-auto pr-1">
              {(chats || []).map((c: { id: string; title: string; firstMessagePreview?: string; createdAt: string }) => {
                const active = c.id === selectedChatId
                return (
                  <div
                    key={c.id}
                    className={cn(
                      "group rounded-lg ring-1 ring-border bg-background p-2 hover:shadow transition",
                      active && "ring-primary/50",
                    )}
                  >
                    <button
                      onClick={() => setSelectedChatId(c.id)}
                      className="w-full text-left"
                      aria-label={`Open chat ${c.title}`}
                    >
                      <div className="flex items-start justify-between">
                        {renamingId === c.id ? (
                          <input
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            onBlur={() => onRename(c.id, draftTitle || c.title)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") onRename(c.id, draftTitle || c.title)
                            }}
                            autoFocus
                            className="w-full text-sm rounded-md ring-1 ring-border bg-muted/40 px-2 py-1"
                          />
                        ) : (
                          <p className="text-sm font-medium truncate">{c.title || "Untitled"}</p>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-1">{c.firstMessagePreview || "—"}</p>
                      <p className="mt-0.5 text-[10px] text-muted-foreground/80">
                        {new Date(c.createdAt).toLocaleString()}
                      </p>
                    </button>

                    <div className="mt-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                      <button
                        onClick={() => {
                          setRenamingId(c.id)
                          setDraftTitle(c.title || "")
                        }}
                        className="h-7 w-7 inline-flex items-center justify-center rounded-md ring-1 ring-border hover:bg-muted"
                        aria-label="Rename chat"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => onDelete(c.id)}
                        className="h-7 w-7 inline-flex items-center justify-center rounded-md ring-1 ring-border hover:bg-muted"
                        aria-label="Delete chat"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })}
              {!chats?.length && <p className="text-xs text-muted-foreground">No chats yet. Create your first one.</p>}
            </div>
          </aside>

          {/* CENTER CHAT */}
          <section className="md:col-span-6 rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border shadow-sm flex flex-col md:h-full">
            <div ref={listRef} className="flex-1 overflow-auto p-4 md:p-5">
              <AnimatePresence initial={false}>
                {(messages || []).map((m) => {
                  const variant = m.role === "user" ? "sent" : "received"
                  const isAttachment = m.content.includes("📎") || m.fileName
                  const isVideoGeneration = m.content.includes("video recommendations")
                  
                  return (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                    >
                      <ChatBubble variant={variant}>
                        {m.role === "user" ? userAvatar : botAvatar}
                        <ChatBubbleMessage variant={variant}>
                          {isAttachment && m.fileName && (
                            <div className="mb-2 rounded-lg bg-muted/60 p-3 ring-1 ring-border flex items-center gap-2">
                              <Paperclip className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm font-medium">{m.fileName}</span>
                            </div>
                          )}
                          <div className="whitespace-pre-wrap leading-relaxed">{highlightCitations(m.content)}</div>
                          {isVideoGeneration && (
                            <div className="mt-3 rounded-lg bg-primary/10 p-3 ring-1 ring-primary/20 flex items-center gap-2 cursor-pointer">
                              <div className="flex items-center gap-2 text-sm text-primary cursor-pointer">
                                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                <span className="font-medium cursor-pointer">Videos loaded in right panel →</span>
                              </div>
                            </div>
                          )}
                          <p className="mt-1 text-[10px] opacity-70">{new Date(m.createdAt).toLocaleTimeString()}</p>
                        </ChatBubbleMessage>
                      </ChatBubble>
                    </motion.div>
                  )
                })}

                {sending && (
                  <motion.div
                    key="typing"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                  >
                    <ChatBubble variant="received">
                      {botAvatar}
                      <ChatBubbleMessage isLoading />
                    </ChatBubble>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* INPUT */}
            <div className="p-3 md:p-4 border-t border-border">
              <div className="relative flex items-end gap-2">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  rows={1}
                  placeholder="Message Gemini 2.0 Flash…"
                  className="flex-1 resize-none rounded-xl bg-muted/40 px-3 py-2 ring-1 ring-border focus:outline-none"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      onSend()
                    }
                  }}
                />
                <label
                  className="rounded-lg p-2 bg-muted/40 ring-1 ring-border cursor-pointer hover:bg-muted"
                  title="Attach PDF"
                  aria-label="Attach PDF"
                >
                  <input
                    type="file"
                    accept="application/pdf"
                    multiple
                    className="hidden"
                    onChange={(e) => setAttaching(e.target.files)}
                  />
                  <Paperclip className="h-4 w-4" />
                </label>
                <button
                  onClick={onSend}
                  disabled={!input.trim() && !attaching?.length}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm shadow",
                    input.trim() || attaching?.length
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground cursor-not-allowed",
                  )}
                  aria-label="Send"
                  title="Send"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 text-[10px] text-muted-foreground">Model: Gemini 2.0 Flash</div>
            </div>
          </section>

          {/* RIGHT SIDEBAR */}
          <aside
            className={cn(
              "md:col-span-3 rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-3 md:p-4 shadow-sm md:h-full flex flex-col",
              "md:block",
              showRight ? "block" : "hidden md:block",
            )}
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium">Recommended Videos</h3>
              <button
                onClick={() => setShowRight(false)}
                className="md:hidden rounded-lg ring-1 ring-border bg-background px-2 py-1 text-xs inline-flex items-center gap-1"
              >
                Hide <PanelLeftOpen className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid gap-3 max-h-[60vh] md:max-h-none md:flex-1 md:overflow-auto pr-1">
                {(videos || []).map((v: Video, i: number) => (
                <div key={`${v.youtubeId}-${i}`} className="flex items-center">
                  <ThumbnailButton youtubeId={v.youtubeId} title={v.title} />
                </div>
                ))}
              {!videos?.length && <p className="text-xs text-muted-foreground">No video recommendations yet.</p>}
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}

function highlightCitations(text: string) {
  // Highlight patterns like [1], [2], etc.
  const parts = text.split(/(\[\d+\])/g)
  return parts.map((part, idx) =>
    /^\[\d+\]$/.test(part) ? (
      <mark
        key={idx}
        className="mx-0.5 rounded px-1 py-0.5 bg-amber-200/60 text-amber-900 dark:bg-amber-300/20 dark:text-amber-200"
      >
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    ),
  )
}