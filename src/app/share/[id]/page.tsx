"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import { PresentationMode, TransitionPreset } from "@/components/project/presentation-mode"
import { SlidePreview } from "@/components/project/slide-preview"
import { Button } from "@/components/ui/button"
import { HtmlSlide } from "@/lib/storyboard-parser"
import {
  Presentation as PresentationIcon,
  Lock,
  Share2,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Sparkles,
  Maximize2,
  Mic,
  Layers,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

export default function PublicSharePage() {
  const { id } = useParams()
  const router = useRouter()
  const [project, setProject] = React.useState<{
    id: string
    title: string
    description?: string
    slides: HtmlSlide[]
    isPublic: boolean
  } | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [isUnauthorized, setIsUnauthorized] = React.useState(false)
  const [activeSlideIndex, setActiveSlideIndex] = React.useState(0)
  const [isPresenting, setIsPresenting] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const [showNotes, setShowNotes] = React.useState(false)

  React.useEffect(() => {
    async function fetchPublicProject() {
      try {
        const res = await fetch(`/api/projects/${id}`)
        if (res.status === 404) {
          setIsUnauthorized(true)
          return
        }
        if (!res.ok) throw new Error("Failed to load project")

        const data = await res.json()
        if (data.isPublic === false) {
          setIsUnauthorized(true)
        } else {
          setProject(data)
        }
      } catch {
        setIsUnauthorized(true)
      } finally {
        setLoading(false)
      }
    }
    if (id) fetchPublicProject()
  }, [id])

  const copyShareLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      toast.success("Share link copied to clipboard!")
      setTimeout(() => setCopied(false), 2000)
    }
  }

  if (loading) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-3 bg-[#0A0A0B] text-white">
        <Loader2 className="size-7 animate-spin text-primary" />
        <p className="text-xs text-white/50">Loading presentation...</p>
      </div>
    )
  }

  if (isUnauthorized || !project) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-6 bg-[#0A0A0B] px-4 text-center text-white">
        <div className="flex size-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5 shadow-2xl">
          <Lock className="size-8 text-white/40" />
        </div>
        <div className="max-w-md space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">This Deck is Private</h1>
          <p className="text-xs text-white/50 leading-relaxed">
            The creator has not enabled public sharing for this presentation, or the link has expired.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push("/sign-in")}
          className="border-white/15 bg-white/5 text-white hover:bg-white/10 text-xs"
        >
          Sign in to Storyboard AI
        </Button>
      </div>
    )
  }

  const currentSlide = project.slides[activeSlideIndex]

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#0A0A0B] text-white font-sans">
      {/* Top Header */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-black/60 px-6 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/20 text-primary">
            <Sparkles className="size-4" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-sm font-bold truncate max-w-xs sm:max-w-md">
              {project.title}
            </h1>
            <span className="text-[10px] text-white/40">
              Public Slide Deck · {project.slides.length} Slides
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Copy Share Link */}
          <Button
            variant="ghost"
            size="sm"
            onClick={copyShareLink}
            className="h-8 gap-1.5 rounded-full border border-white/10 bg-white/5 text-xs text-white/80 hover:bg-white/10 hover:text-white"
          >
            {copied ? <Check className="size-3.5 text-emerald-400" /> : <Share2 className="size-3.5" />}
            <span className="hidden sm:inline">{copied ? "Copied" : "Share"}</span>
          </Button>

          {/* Toggle Speaker Notes */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowNotes(!showNotes)}
            className={cn(
              "h-8 gap-1.5 rounded-full border border-white/10 text-xs transition-colors",
              showNotes ? "bg-primary/20 text-primary border-primary/40" : "bg-white/5 text-white/80 hover:bg-white/10"
            )}
          >
            <Mic className="size-3.5" />
            <span className="hidden sm:inline">Notes</span>
          </Button>

          {/* Enter Presentation Mode */}
          <Button
            size="sm"
            onClick={() => setIsPresenting(true)}
            className="h-8 gap-1.5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-md shadow-primary/20 text-xs px-3"
          >
            <PresentationIcon className="size-3.5" />
            <span>Present</span>
          </Button>
        </div>
      </header>

      {/* Main Canvas & Slide Navigator */}
      <div className="flex flex-1 overflow-hidden">
        {/* Center: Slide Preview Area */}
        <div className="relative flex flex-1 flex-col items-center justify-center p-6 overflow-hidden">
          <div className="relative aspect-video w-full max-w-[1080px] rounded-2xl overflow-hidden shadow-2xl border border-white/10 bg-black">
            {currentSlide && (
              <SlidePreview
                html={currentSlide.html || ""}
                autoScale={true}
                className="w-full h-full"
              />
            )}
          </div>

          {/* Bottom Slide Nav Dock */}
          <div className="mt-4 flex items-center gap-3 rounded-full border border-white/10 bg-black/60 px-4 py-2 backdrop-blur-xl shadow-xl">
            <Button
              variant="ghost"
              size="icon"
              disabled={activeSlideIndex === 0}
              onClick={() => setActiveSlideIndex((prev) => Math.max(0, prev - 1))}
              className="size-7 rounded-full text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-20"
            >
              <ChevronLeft className="size-4" />
            </Button>

            <span className="font-mono text-xs font-semibold text-white/80">
              {activeSlideIndex + 1} <span className="text-white/30">/</span> {project.slides.length}
            </span>

            <Button
              variant="ghost"
              size="icon"
              disabled={activeSlideIndex === project.slides.length - 1}
              onClick={() => setActiveSlideIndex((prev) => Math.min(project.slides.length - 1, prev + 1))}
              className="size-7 rounded-full text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-20"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>

        {/* Right Sidebar: Speaker Notes (collapsible) */}
        {showNotes && (
          <aside className="w-80 border-l border-white/10 bg-black/40 flex flex-col p-4 overflow-y-auto">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-white/10">
              <Mic className="size-3.5 text-primary" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                Speaker Notes
              </span>
            </div>
            {currentSlide?.notes || currentSlide?.description ? (
              <div className="text-xs text-white/80 leading-relaxed whitespace-pre-wrap">
                {currentSlide.notes || currentSlide.description}
              </div>
            ) : (
              <p className="text-xs text-white/40 italic">
                No speaker notes provided for this slide.
              </p>
            )}
          </aside>
        )}
      </div>

      {/* Fullscreen Presentation Mode */}
      {isPresenting && (
        <PresentationMode
          slides={project.slides}
          initialIndex={activeSlideIndex}
          onClose={() => setIsPresenting(false)}
          projectId={project.id}
          projectTitle={project.title}
        />
      )}
    </div>
  )
}
