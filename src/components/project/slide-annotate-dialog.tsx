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
import { SlidePreview } from "@/components/project/slide-preview"
import { HtmlSlide } from "@/lib/storyboard-parser"
import { Sparkles, MessageSquare, Plus, Trash2, Loader2, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"

interface SlideAnnotateDialogProps {
  isOpen: boolean
  onClose: () => void
  slide: HtmlSlide | null
  slideIndex: number
  projectId?: string
  onApplyHtml: (index: number, newHtml: string) => void
}

export function SlideAnnotateDialog({
  isOpen,
  onClose,
  slide,
  slideIndex,
  projectId,
  onApplyHtml,
}: SlideAnnotateDialogProps) {
  const [comments, setComments] = React.useState<string[]>([])
  const [newComment, setNewComment] = React.useState("")
  const [isRefining, setIsRefining] = React.useState(false)

  // Reset or preset comments when opening
  React.useEffect(() => {
    if (isOpen) {
      setComments([])
      setNewComment("")
    }
  }, [isOpen, slideIndex])

  if (!slide) return null

  const handleAddComment = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!newComment.trim()) return
    setComments((prev) => [...prev, newComment.trim()])
    setNewComment("")
  }

  const handleRemoveComment = (idx: number) => {
    setComments((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleRefine = async () => {
    if (comments.length === 0 && !newComment.trim()) {
      toast.error("Please add at least one critique comment or instruction.")
      return
    }

    const allComments = [...comments]
    if (newComment.trim()) {
      allComments.push(newComment.trim())
      setComments(allComments)
      setNewComment("")
    }

    setIsRefining(true)
    toast.info("Refining slide with Gemini AI...", { duration: 3000 })

    try {
      const res = await fetch("/api/slides/annotate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          slideId: typeof slide.id === "string" ? slide.id : undefined,
          slideIndex,
          html: slide.html,
          comments: allComments,
        }),
      })

      if (!res.ok) {
        throw new Error("Failed to refine slide")
      }

      const data = await res.json()
      if (data.html) {
        onApplyHtml(slideIndex, data.html)
        toast.success("Slide updated from comments!")
        onClose()
      } else {
        throw new Error("Invalid response from AI")
      }
    } catch (err) {
      console.error(err)
      toast.error("Failed to refine slide. Please try again.")
    } finally {
      setIsRefining(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-6 rounded-2xl">
        <DialogHeader className="pb-3 border-b">
          <div className="flex items-center gap-2">
            <span className="size-6 rounded-md bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
              #{slideIndex + 1}
            </span>
            <DialogTitle className="text-lg font-bold">
              Annotate & AI Refine Slide
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            Leave design critiques or content change requests (e.g. &ldquo;Make title bolder&rdquo;, &ldquo;Change metric to +40%&rdquo;, &ldquo;3 columns instead of 2&rdquo;) and let AI rewrite the slide.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 overflow-y-auto py-4">
          {/* Left: Slide Preview */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Current Canvas
            </span>
            <div className="aspect-video w-full rounded-xl overflow-hidden border bg-black/5 shadow-inner relative">
              <SlidePreview html={slide.html} autoScale />
            </div>
            <p className="text-[11px] text-muted-foreground truncate">
              {slide.title || "Untitled Slide"}
            </p>
          </div>

          {/* Right: Review Comments & Refine */}
          <div className="flex flex-col gap-3">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <MessageSquare className="size-3.5 text-primary" />
              Critique & Feedback ({comments.length})
            </span>

            {/* List of comments */}
            <div className="flex-1 min-h-[140px] max-h-[220px] overflow-y-auto space-y-2 p-2 rounded-xl bg-muted/30 border border-border/50">
              {comments.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-4 text-muted-foreground text-xs">
                  <p>No feedback added yet.</p>
                  <p className="text-[11px] opacity-70 mt-1">
                    Type a change request below to guide the AI.
                  </p>
                </div>
              ) : (
                comments.map((comment, i) => (
                  <div
                    key={i}
                    className="flex items-start justify-between gap-2 p-2 rounded-lg bg-card border text-xs shadow-xs"
                  >
                    <div className="flex items-start gap-2 flex-1">
                      <CheckCircle2 className="size-3.5 text-primary shrink-0 mt-0.5" />
                      <span className="leading-snug">{comment}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveComment(i)}
                      className="text-muted-foreground hover:text-destructive p-0.5 rounded cursor-pointer"
                      title="Remove comment"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Add new comment form */}
            <form onSubmit={handleAddComment} className="flex gap-2">
              <Input
                placeholder="e.g. Darken background, add stat +38%..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="text-xs h-9"
                disabled={isRefining}
              />
              <Button
                type="submit"
                size="sm"
                variant="outline"
                className="h-9 px-3 shrink-0"
                disabled={!newComment.trim() || isRefining}
              >
                <Plus className="size-3.5" />
              </Button>
            </form>

            {/* Quick preset suggestions */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                "Modernize layout",
                "Increase contrast",
                "Make metrics prominent",
                "Add 3-step roadmap cards",
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setComments((prev) => [...prev, preset])}
                  className="text-[10px] bg-secondary hover:bg-secondary/80 text-secondary-foreground px-2 py-0.5 rounded-full border border-border/50 transition-colors"
                >
                  + {preset}
                </button>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="pt-3 border-t flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={isRefining}
          >
            Cancel
          </Button>

          <Button
            size="sm"
            onClick={handleRefine}
            disabled={isRefining || (comments.length === 0 && !newComment.trim())}
            className="gap-2 bg-primary text-primary-foreground font-semibold shadow-md"
          >
            {isRefining ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Refining with AI...</span>
              </>
            ) : (
              <>
                <Sparkles className="size-3.5" />
                <span>Apply Feedback with AI</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
