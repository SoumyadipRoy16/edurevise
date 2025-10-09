"use client"

import type * as React from "react"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { MessageLoading } from "@/components/ui/message-loading"

export function ChatBubble({
  variant = "received",
  className,
  children,
}: {
  variant?: "sent" | "received"
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("flex items-start gap-2 mb-4", variant === "sent" && "flex-row-reverse", className)}>
      {children}
    </div>
  )
}

export function ChatBubbleAvatar({
  src,
  fallback = "AI",
  className,
}: {
  src?: string
  fallback?: string
  className?: string
}) {
  return (
    <Avatar className={cn("h-8 w-8", className)}>
      {src ? <AvatarImage src={src || "/placeholder.svg"} /> : null}
      <AvatarFallback>{fallback}</AvatarFallback>
    </Avatar>
  )
}

export function ChatBubbleMessage({
  variant = "received",
  isLoading,
  className,
  children,
}: {
  variant?: "sent" | "received"
  isLoading?: boolean
  className?: string
  children?: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "rounded-lg p-3 text-sm max-w-[80%]",
        variant === "sent" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
        className,
      )}
    >
      {isLoading ? (
        <div className="flex items-center space-x-2">
          <MessageLoading />
        </div>
      ) : (
        children
      )}
    </div>
  )
}

export function ChatBubbleAction({
  icon,
  onClick,
  className,
}: {
  icon?: React.ReactNode
  onClick?: () => void
  className?: string
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn("h-6 w-6", className)}
      onClick={onClick}
      aria-label="Message action"
    >
      {icon}
    </Button>
  )
}

export function ChatBubbleActionWrapper({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return <div className={cn("flex items-center gap-1 mt-2", className)}>{children}</div>
}
