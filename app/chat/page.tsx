"use client"

import { useEffect, useRef, useState } from "react"
import useSWR from "swr"
import { AppNavbar } from "@/components/app-navbar"
import { Plus, Pencil, Trash2, Send, Paperclip, Menu, PanelRightOpen, PanelLeftOpen } from "lucide-react"
import { ChatBubble, ChatBubbleAvatar, ChatBubbleMessage } from "@/components/ui/chat-bubble"
import ThumbnailButton from "@/components/ui/thumbnail-button-video-player"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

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
  const [isChatsLoading, setIsChatsLoading] = useState(true)
  const [isVideosLoading, setIsVideosLoading] = useState(false)
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const [hasAutoSelected, setHasAutoSelected] = useState(false)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null)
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

  useEffect(() => {
    setHasAutoSelected(false)
    setSelectedChatId(null)
  }, [selectedPdfId])

  // chats list
  const { data: chatsData, mutate: mutateChats } = useSWR(
    selectedPdfId ? `/api/chat?pdfId=${encodeURIComponent(String(selectedPdfId))}` : null,
    fetcher,
    {
      onSuccess: (data) => {
        setIsChatsLoading(false)
        setIsInitialLoading(false)
        
        // Auto-select the most recent chat only once on initial load
        if (!hasAutoSelected && data?.chats?.length > 0) {
          const sortedChats = [...data.chats].sort((a, b) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
          const mostRecentChat = sortedChats[0]
          if (mostRecentChat && !selectedChatId) {
            setSelectedChatId(mostRecentChat.id)
            setHasAutoSelected(true)
          }
        }
      },
      onError: () => {
        setIsChatsLoading(false)
        setIsInitialLoading(false)
      },
      revalidateOnFocus: false
    }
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
    ([url, init]) => {
      setIsVideosLoading(true)
      const promise = fetcher(url, { ...init, headers: { "Content-Type": "application/json" } })
        .finally(() => setIsVideosLoading(false))
      
      // Show loading toast for video generation
      toast.promise(promise, {
        loading: 'Generating video recommendations...',
        success: (data) => {
          const count = data?.videos?.length || 0
          return `Generated ${count} video recommendations`
        },
        error: 'Failed to generate video recommendations',
      })
      
      return promise
    },
    {
      revalidateOnFocus: false
    }
  );

  // Extract videos from the response or default to empty array
  const videos = videosData?.videos || [];

  // auto-scroll to bottom
  const listRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" })
  }, [messages, sending])

  const onNewChat = async () => {
    // Check if "All PDF" is selected
    if (selectedPdfId === "all") {
      toast.error("Please choose a PDF from the Dashboard's available PDF or upload one")
      return
    }

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "new", pdfId: selectedPdfId, message: "Hello" }),
      })
      
      if (!res.ok) {
        throw new Error('Failed to create new chat')
      }

      console.log('New chat response:', res);
      
      const json = await res.json()
      await mutateChats()
      setSelectedChatId(json?.chatId || null)
      
      toast.success("New chat created!")
    } catch (error) {
      toast.error("Failed to create new chat. Please try again.")
    }
  }

  const onRename = async (id: string, title: string) => {
    try {
      await fetch("/api/chat", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId: id, title }),
      })
      setRenamingId(null)
      setDraftTitle("")
      mutateChats()
      toast.success("Chat renamed successfully!")
    } catch (error) {
      toast.error("Failed to rename chat. Please try again.")
    }
  }

  const onDelete = async (id: string) => {
    try {
      await fetch(`/api/chat?chatId=${encodeURIComponent(id)}`, { method: "DELETE" })
      if (selectedChatId === id) setSelectedChatId(null)
      mutateChats()
      toast.success("Chat deleted successfully!")
    } catch (error) {
      toast.error("Failed to delete chat. Please try again.")
    }
  }

  const onSend = async () => {
    // Check if "All PDF" is selected
    if (selectedPdfId === "all") {
      toast.error("Please choose a PDF from the Dashboard's available PDF or upload one")
      return
    }
    
    if (!input.trim() && !attaching?.length) return
    
    const payload: any = {
      message: input || "Attached PDF for analysis",
      pdfId: selectedPdfId,
      chatId: selectedChatId,
    }

    // Attach PDFs if provided
    if (attaching?.length) {
      payload.hasAttachment = true
      payload.fileName = attaching[0].name
    }

    // Create temporary message for immediate display
    const tempUserMessage: Message = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: input || `📎 Attached: ${attaching?.[0]?.name}`,
      createdAt: new Date().toISOString(),
      fileName: attaching?.[0]?.name
    }

    // Add temporary message to local state
    const tempMessages = [...(messages || []), tempUserMessage]
    mutateMessages(tempMessages, false)

    setSending(true)
    
    // Show loading toast for PDF attachment
    let loadingToastId: string | number | undefined
    if (attaching?.length) {
      loadingToastId = toast.loading("Analyzing PDF and generating video recommendations...")
    }

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      
      if (!res.ok) {
        throw new Error('Failed to send message')
      }
      
      const json = await res.json()
      
      if (json?.chatId && !selectedChatId) {
        setSelectedChatId(json.chatId)
      }
      
      // Refresh both messages and chats to get the actual data from server
      mutateMessages()
      mutateChats()
      
      // Show success toast for PDF attachment
      if (attaching?.length && loadingToastId) {
        toast.success(`PDF analyzed! Generated ${json.videoCount || 0} video recommendations`, {
          id: loadingToastId
        })
      }
      
    } catch (error) {
      console.error('Failed to send message:', error)
      // Remove temporary message on error
      mutateMessages()
      
      // Show error toast
      if (loadingToastId) {
        toast.error("Failed to process PDF. Please try again.", {
          id: loadingToastId
        })
      } else {
        toast.error("Failed to send message. Please try again.")
      }
    } finally {
      setSending(false)
      setInput("")
      setAttaching(null)
    }
  }

  const handleFileAttach = (files: FileList | null) => {
    if (selectedPdfId === "all") {
      toast.error("Please choose a PDF from the Dashboard's available PDF or upload one")
      return
    }
    setAttaching(files)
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

  // Shimmer Skeleton Components
  const ChatHistorySkeleton = () => (
    <div className="space-y-2">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="rounded-2xl border-2 border-muted/60 bg-background p-3 h-24 animate-pulse">
          <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
          <div className="h-3 bg-muted rounded w-full mb-1"></div>
          <div className="h-3 bg-muted rounded w-2/3 mb-2"></div>
          <div className="h-2 bg-muted rounded w-1/2"></div>
        </div>
      ))}
    </div>
  )

  const MessageSkeleton = () => (
    <div className="flex gap-3 mb-6">
      <div className="h-8 w-8 rounded-full bg-muted animate-pulse"></div>
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-muted rounded w-1/4 animate-pulse"></div>
        <div className="h-4 bg-muted rounded w-3/4 animate-pulse"></div>
        <div className="h-4 bg-muted rounded w-2/3 animate-pulse"></div>
      </div>
    </div>
  )

  const VideoSkeleton = () => (
    <div className="space-y-3">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-video bg-muted rounded-lg mb-2"></div>
          <div className="h-4 bg-muted rounded w-3/4"></div>
        </div>
      ))}
    </div>
  )

  return (
    <div className="min-h-dvh bg-[radial-gradient(60%_60%_at_50%_0%,hsl(var(--primary)/0.08),transparent)]">
      <AppNavbar />

      {/* main layout with top margin to avoid navbar overlap */}
      <main className="mx-auto w-full max-w-[1200px] px-4 mt-[100px] max-h-[490px]">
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

        <div className="grid md:grid-cols-12 gap-4 md:gap-6 pb-6 md:h-[calc(100dvh-40px)]">
          {/* LEFT SIDEBAR */}
          <aside
            className={cn(
              "md:col-span-3 rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-3 md:p-4 shadow-sm md:max-h-[calc(100dvh-140px)] flex flex-col",
              "md:block",
              showLeft ? "block" : "hidden md:block",
            )}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium">Chats</h3>
              <button
                onClick={onNewChat}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-xs text-primary-foreground shadow cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> New Chat
              </button>
            </div>

            <div className="space-y-2 h-[490px] overflow-y-auto scrollbar-thin pr-1 cursor-pointer">
              {isChatsLoading ? (
                <ChatHistorySkeleton />
              ) : (
                (chats || []).map((c: { id: string; title: string; firstMessagePreview?: string; createdAt: string }) => {
                const active = c.id === selectedChatId
                return (
                  <div
                    key={c.id}
                    className={cn(
                      "group rounded-2xl border-2 bg-background p-3 hover:shadow transition-all duration-200 h-24 flex flex-col justify-between",
                      active 
                        ? "border-primary/60 bg-primary/5 shadow-md" 
                        : "border-muted/60 hover:border-primary/30"
                    )}
                  >
                    <button
                      onClick={() => setSelectedChatId(c.id)}
                      className="w-full text-left flex-1"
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
                            className="w-full text-sm rounded-lg border border-input bg-background px-2 py-1 focus:outline-none focus:ring-2 focus:ring-primary/50"
                          />
                        ) : (
                          <p className="text-sm font-medium truncate text-foreground">{c.title || "Untitled"}</p>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {c.firstMessagePreview || "—"}
                      </p>
                    </button>

                    <div className="flex items-center justify-between mt-2">
                      <p className="text-[10px] text-muted-foreground/70">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </p>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                        <button
                          onClick={() => {
                            setRenamingId(c.id)
                            setDraftTitle(c.title || "")
                          }}
                          className="h-6 w-6 inline-flex items-center justify-center rounded-md bg-muted/50 hover:bg-muted border border-border cursor-pointer"
                          aria-label="Rename chat"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => onDelete(c.id)}
                          className="h-6 w-6 inline-flex items-center justify-center rounded-md bg-muted/50 hover:bg-destructive/20 border border-border hover:border-destructive/30 cursor-pointer"
                          aria-label="Delete chat"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
                })
              )}
              {!isChatsLoading && !chats?.length && (
                <p className="text-xs text-muted-foreground text-center py-4">No chats yet. Create your first one.</p>
              )}
            </div>
          </aside>

          {/* CENTER CHAT */}
          <section className="md:col-span-6 rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border shadow-sm flex flex-col md:h-[calc(100dvh-140px)] overflow-hidden">
            {/* Scrollable messages area */}
            <div 
              ref={listRef} 
              className="flex-1 overflow-auto p-4 md:p-5 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent hover:scrollbar-thumb-muted-foreground/30 h-[490px]"
              style={{ 
                scrollbarWidth: 'thin',
                scrollbarGutter: 'stable'
              }}
            >
              {isInitialLoading ? (
                <div className="space-y-6">
                  <MessageSkeleton />
                  <MessageSkeleton />
                  <MessageSkeleton />
                  <MessageSkeleton />
                </div>
              ) : !messages && !selectedChatId ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-muted/50 flex items-center justify-center">
                      <Send className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">Select a chat or start a new conversation</p>
                  </div>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {/* Your existing messages mapping remains the same */}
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
              )}
            </div>

            {/* Fixed input area */}
            <div className="p-3 md:p-4 border-t border-border bg-background/80 backdrop-blur-sm sticky bottom-0">
              <div className="relative flex items-end gap-2">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  rows={1}
                  placeholder="Send a message…"
                  className="flex-1 resize-none rounded-xl bg-muted/40 px-3 py-2 ring-1 ring-border focus:outline-none focus:ring-2 focus:ring-primary/50"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      onSend()
                    }
                  }}
                />
                <label
                  className="rounded-lg p-2 bg-muted/40 ring-1 ring-border cursor-pointer hover:bg-muted transition-colors"
                  title="Attach PDF"
                  aria-label="Attach PDF"
                >
                  <input
                    type="file"
                    accept="application/pdf"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFileAttach(e.target.files)}
                  />
                  <Paperclip className="h-4 w-4" />
                </label>
                <button
                  onClick={onSend}
                  disabled={!input.trim() && !attaching?.length}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm shadow transition-all",
                    input.trim() || attaching?.length
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "bg-muted text-muted-foreground cursor-not-allowed",
                  )}
                  aria-label="Send"
                  title="Send"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 text-[10px] text-muted-foreground">Model: Gemini 2.5 Pro</div>
            </div>
          </section>

          {/* RIGHT SIDEBAR */}
          <aside
            className={cn(
              "md:col-span-3 rounded-2xl bg-background/60 backdrop-blur ring-1 ring-border p-3 md:p-4 shadow-sm md:h-[calc(100dvh-140px)] flex flex-col",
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
              {isVideosLoading ? (
                <VideoSkeleton />
              ) : (
                (videos || []).map((v: Video, i: number) => (
                  <div key={`${v.youtubeId}-${i}`} className="flex items-center">
                    <ThumbnailButton 
                      youtubeId={v.youtubeId} 
                      title={v.title}
                      onClick={() => setSelectedVideo(v)}
                    />
                  </div>
                ))
              )}
              {!isVideosLoading && !videos?.length && (
                <p className="text-xs text-muted-foreground text-center py-4">No video recommendations yet.</p>
              )}
            </div>
          </aside>
        </div>
        <AnimatePresence>
          {selectedVideo && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative w-full max-w-4xl aspect-video bg-black rounded-2xl overflow-hidden"
              >
                <button
                  onClick={() => setSelectedVideo(null)}
                  className="absolute top-4 right-4 z-10 h-8 w-8 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition-colors"
                  aria-label="Close video"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                <iframe
                  src={`https://www.youtube.com/embed/${selectedVideo.youtubeId}?autoplay=1`}
                  className="w-full h-full"
                  allowFullScreen
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                />
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                  <h3 className="text-white font-medium">{selectedVideo.title}</h3>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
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