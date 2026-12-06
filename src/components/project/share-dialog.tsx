"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Globe, Lock, Copy, Check, ExternalLink, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface ShareDialogProps {
  isOpen: boolean
  onClose: () => void
  projectId?: string
  projectTitle?: string
  isPublic: boolean
  onTogglePublic: (isPublic: boolean) => Promise<void>
}

export function ShareDialog({
  isOpen,
  onClose,
  projectId,
  projectTitle,
  isPublic,
  onTogglePublic,
}: ShareDialogProps) {
  const [copied, setCopied] = React.useState(false)
  const [isUpdating, setIsUpdating] = React.useState(false)

  const shareUrl =
    typeof window !== "undefined" && projectId
      ? `${window.location.origin}/share/${projectId}`
      : ""

  const handleCopy = () => {
    if (!shareUrl) return
    navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    toast.success("Share link copied to clipboard!")
    setTimeout(() => setCopied(false), 2000)
  }

  const handleToggle = async () => {
    setIsUpdating(true)
    try {
      await onTogglePublic(!isPublic)
      toast.success(
        !isPublic ? "Public sharing enabled!" : "Presentation is now private."
      )
    } catch {
      toast.error("Failed to update share settings")
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md rounded-2xl p-6">
        <DialogHeader className="pb-3 border-b">
          <div className="flex items-center gap-2">
            <div className="size-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Globe className="size-4" />
            </div>
            <DialogTitle className="text-base font-bold">
              Share Presentation
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground truncate">
            {projectTitle || "Storyboard Deck"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Public Access Toggle Box */}
          <div className="flex items-center justify-between p-3.5 rounded-xl border border-border/60 bg-muted/30">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "size-8 rounded-full flex items-center justify-center transition-colors",
                  isPublic
                    ? "bg-emerald-500/10 text-emerald-500"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {isPublic ? (
                  <Globe className="size-4" />
                ) : (
                  <Lock className="size-4" />
                )}
              </div>
              <div>
                <p className="text-xs font-semibold">
                  {isPublic ? "Publicly Accessible" : "Private (Invite Only)"}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {isPublic
                    ? "Anyone with the link can view and present"
                    : "Only you can view and edit this deck"}
                </p>
              </div>
            </div>

            <Button
              variant={isPublic ? "default" : "outline"}
              size="sm"
              disabled={isUpdating}
              onClick={handleToggle}
              className="h-8 text-xs font-semibold px-3"
            >
              {isPublic ? "Public" : "Make Public"}
            </Button>
          </div>

          {/* Share Link Field */}
          {isPublic && (
            <div className="space-y-1.5 animate-in fade-in duration-200">
              <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Public Share Link
              </label>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={shareUrl}
                  className="text-xs font-mono h-9 bg-muted/40"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopy}
                  className="h-9 px-3 shrink-0 gap-1.5"
                >
                  {copied ? (
                    <Check className="size-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  <span className="text-xs">{copied ? "Copied" : "Copy"}</span>
                </Button>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="pt-3 border-t flex items-center justify-between">
          {isPublic && (
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="gap-1.5 text-xs text-primary"
            >
              <a href={shareUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-3.5" />
                <span>Open Public View</span>
              </a>
            </Button>
          )}

          <Button variant="outline" size="sm" onClick={onClose} className="ml-auto">
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
