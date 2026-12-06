"use client"

import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  X,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Crosshair,
  Square,
  RotateCcw,
  Play,
  Pause,
  HelpCircle,
  Clock,
  MonitorSpeaker,
  FileText,
  AArrowUp,
  AArrowDown,
  Sparkles,
  Layers,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { HtmlSlide } from "@/lib/storyboard-parser"
import { SlidePreview } from "./slide-preview"
import { cn } from "@/lib/utils"

export type TransitionPreset = "slide" | "fade" | "zoom" | "flip" | "none"

interface PresentationModeProps {
  slides: HtmlSlide[]
  initialIndex?: number
  onClose: () => void
  projectId?: string
  projectTitle?: string
  defaultTransition?: TransitionPreset
}

// Presenter BroadcastChannel message format for dual-screen synchronization
type PresenterMessage =
  | { type: "goto"; index: number }
  | { type: "next" }
  | { type: "prev" }
  | { type: "blackout"; active: boolean }

/**
 * Laser Pointer Component:
 * Tracks pointer position with requestAnimationFrame to ensure zero lag,
 * casting a glowing red dot onto the canvas.
 */
function LaserPointer({ enabled }: { enabled: boolean }) {
  const dotRef = React.useRef<HTMLDivElement>(null)
  const posRef = React.useRef<{ x: number; y: number } | null>(null)
  const rafRef = React.useRef<number>(0)
  const [active, setActive] = React.useState(false)

  React.useEffect(() => {
    if (!enabled) {
      setActive(false)
      posRef.current = null
      return
    }

    const onPointerMove = (e: PointerEvent) => {
      posRef.current = { x: e.clientX, y: e.clientY }
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = 0
          if (dotRef.current && posRef.current) {
            dotRef.current.style.transform = `translate3d(${posRef.current.x - 9}px, ${posRef.current.y - 9}px, 0)`
          }
        })
      }
      setActive(true)
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true })
    return () => {
      window.removeEventListener("pointermove", onPointerMove)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <div
      ref={dotRef}
      aria-hidden
      className={cn(
        "pointer-events-none fixed top-0 left-0 z-[120] transition-opacity duration-150",
        active ? "opacity-100" : "opacity-0"
      )}
      style={{
        width: 18,
        height: 18,
        willChange: "transform",
        borderRadius: "50%",
        background: "radial-gradient(circle, #ff3b30 35%, transparent 75%)",
        boxShadow: "0 0 16px 5px rgba(255, 59, 48, 0.75)",
      }}
    />
  )
}

/**
 * Jump Input:
 * Listens for digit keystrokes (e.g. 1-9) anywhere, displaying a transient
 * badge '→ 4' and jumping immediately on Enter or after a 1.2s debounce.
 */
function JumpInput({
  pageCount,
  onJump,
}: {
  pageCount: number
  onJump: (index: number) => void
}) {
  const [buffer, setBuffer] = React.useState("")
  const flushTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    const flush = () => {
      setBuffer((current) => {
        if (!current) return current
        const num = parseInt(current, 10)
        if (!isNaN(num) && num >= 1) {
          onJump(Math.min(pageCount, num) - 1)
        }
        return ""
      })
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault()
        setBuffer((prev) => (prev + e.key).slice(0, 3))
        if (flushTimeoutRef.current) clearTimeout(flushTimeoutRef.current)
        flushTimeoutRef.current = setTimeout(flush, 1200)
        return
      }

      if (e.key === "Enter") {
        if (flushTimeoutRef.current) clearTimeout(flushTimeoutRef.current)
        flush()
        return
      }

      if (e.key === "Backspace") {
        setBuffer((b) => b.slice(0, -1))
        return
      }

      if (e.key === "Escape") {
        setBuffer("")
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      if (flushTimeoutRef.current) clearTimeout(flushTimeoutRef.current)
    }
  }, [pageCount, onJump])

  if (!buffer) return null

  return (
    <div className="pointer-events-none fixed top-1/2 left-1/2 z-[110] -translate-x-1/2 -translate-y-1/2 select-none rounded-xl border border-white/20 bg-black/80 px-8 py-5 font-mono text-5xl font-bold tracking-wider text-white shadow-2xl backdrop-blur-xl animate-in zoom-in-95">
      <span className="text-primary font-sans mr-2">→</span>
      {buffer}
    </div>
  )
}

/**
 * PresentationMode Component:
 * Next-generation presentation suite featuring:
 * - Audience Fullscreen & Dual-Screen Presenter Console
 * - Laser Pointer with fluid rAF cursor tracking
 * - Screen Blackout mode ('B' key)
 * - Quick Slide Jump on numeric keys
 * - Speaker notes & talk track viewer with font sizing
 * - Real-time presentation stopwatch & clock
 * - Dual-tab/window BroadcastChannel synchronization
 * - Keyboard shortcut helper overlay ('?' or 'H' key)
 */
export function PresentationMode({
  slides,
  initialIndex = 0,
  onClose,
  projectId = "default",
  projectTitle = "Storyboard Presentation",
  defaultTransition = "slide",
}: PresentationModeProps) {
  const [currentIndex, setCurrentIndex] = React.useState(initialIndex)
  const [direction, setDirection] = React.useState<number>(0)
  const [transitionPreset, setTransitionPreset] = React.useState<TransitionPreset>(defaultTransition)
  const [isFullscreen, setIsFullscreen] = React.useState(false)
  const [isPresenterMode, setIsPresenterMode] = React.useState(false)
  const [isLaserEnabled, setIsLaserEnabled] = React.useState(false)
  const [isBlackout, setIsBlackout] = React.useState(false)
  const [showHelp, setShowHelp] = React.useState(false)
  const [notesFontSize, setNotesFontSize] = React.useState<"sm" | "base" | "lg">("base")

  // Stopwatch & Timer state
  const [timerSeconds, setTimerSeconds] = React.useState(0)
  const [isTimerRunning, setIsTimerRunning] = React.useState(true)
  const [currentTime, setCurrentTime] = React.useState("")

  const containerRef = React.useRef<HTMLDivElement>(null)
  const channelRef = React.useRef<BroadcastChannel | null>(null)

  // Sync clock time every second
  React.useEffect(() => {
    const updateTime = () => {
      const now = new Date()
      setCurrentTime(
        now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      )
    }
    updateTime()
    const interval = setInterval(updateTime, 1000)
    return () => clearInterval(interval)
  }, [])

  // Elapsed stopwatch timer
  React.useEffect(() => {
    if (!isTimerRunning) return
    const interval = setInterval(() => {
      setTimerSeconds((prev) => prev + 1)
    }, 1000)
    return () => clearInterval(interval)
  }, [isTimerRunning])

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60)
    const secs = totalSec % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  // BroadcastChannel for dual-screen / multi-window sync
  React.useEffect(() => {
    if (typeof window === "undefined" || !("BroadcastChannel" in window)) return

    const channelName = `storyboard-ai:presenter:${projectId}`
    const channel = new BroadcastChannel(channelName)
    channelRef.current = channel

    channel.onmessage = (event: MessageEvent<PresenterMessage>) => {
      const data = event.data
      if (data.type === "goto") {
        setCurrentIndex(Math.max(0, Math.min(slides.length - 1, data.index)))
      } else if (data.type === "next") {
        setCurrentIndex((prev) => Math.min(prev + 1, slides.length - 1))
      } else if (data.type === "prev") {
        setCurrentIndex((prev) => Math.max(prev - 1, 0))
      } else if (data.type === "blackout") {
        setIsBlackout(data.active)
      }
    }

    return () => {
      channel.close()
      channelRef.current = null
    }
  }, [projectId, slides.length])

  const broadcast = React.useCallback((message: PresenterMessage) => {
    try {
      channelRef.current?.postMessage(message)
    } catch {
      // Channel may be closed
    }
  }, [])

  const handleNext = React.useCallback(() => {
    setDirection(1)
    setCurrentIndex((prev) => {
      const nextIndex = Math.min(prev + 1, slides.length - 1)
      broadcast({ type: "goto", index: nextIndex })
      return nextIndex
    })
  }, [slides.length, broadcast])

  const handlePrev = React.useCallback(() => {
    setDirection(-1)
    setCurrentIndex((prev) => {
      const prevIndex = Math.max(prev - 1, 0)
      broadcast({ type: "goto", index: prevIndex })
      return prevIndex
    })
  }, [broadcast])

  const handleJump = React.useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, index))
      setDirection(clamped >= currentIndex ? 1 : -1)
      setCurrentIndex(clamped)
      broadcast({ type: "goto", index: clamped })
    },
    [slides.length, broadcast, currentIndex]
  )

  const toggleBlackout = React.useCallback(() => {
    setIsBlackout((prev) => {
      const next = !prev
      broadcast({ type: "blackout", active: next })
      return next
    })
  }, [broadcast])

  // Keyboard navigation & Shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return
      }

      switch (e.key) {
        case "ArrowRight":
        case " ":
        case "PageDown":
          e.preventDefault()
          handleNext()
          break
        case "ArrowLeft":
        case "PageUp":
          e.preventDefault()
          handlePrev()
          break
        case "Home":
          e.preventDefault()
          handleJump(0)
          break
        case "End":
          e.preventDefault()
          handleJump(slides.length - 1)
          break
        case "b":
        case "B":
          e.preventDefault()
          toggleBlackout()
          break
        case "l":
        case "L":
          e.preventDefault()
          setIsLaserEnabled((prev) => !prev)
          break
        case "p":
        case "P":
          e.preventDefault()
          setIsPresenterMode((prev) => !prev)
          break
        case "?":
        case "h":
        case "H":
          e.preventDefault()
          setShowHelp((prev) => !prev)
          break
        case "f":
        case "F":
          e.preventDefault()
          toggleFullscreen()
          break
        case "Escape":
          if (showHelp) {
            setShowHelp(false)
          } else if (isBlackout) {
            toggleBlackout()
          } else {
            onClose()
          }
          break
      }
    }

    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }

    window.addEventListener("keydown", handleKeyDown)
    document.addEventListener("fullscreenchange", handleFullscreenChange)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      document.removeEventListener("fullscreenchange", handleFullscreenChange)
    }
  }, [handleNext, handlePrev, handleJump, toggleBlackout, showHelp, isBlackout, onClose])

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(() => {})
    } else {
      document.exitFullscreen().catch(() => {})
    }
  }

  const currentSlide = slides[currentIndex]
  const nextSlide = currentIndex < slides.length - 1 ? slides[currentIndex + 1] : null

  // Speaker notes extraction (supports slide.notes, description, or prompt)
  const currentNotes =
    currentSlide?.notes ||
    currentSlide?.description ||
    (currentSlide?.prompt ? `Prompt Context: ${currentSlide.prompt}` : "No speaker notes for this slide.")

  return (
    <div
      ref={containerRef}
      className={cn(
        "fixed inset-0 z-[200] flex flex-col bg-black font-sans text-white select-none overflow-hidden",
        isLaserEnabled && "cursor-none"
      )}
    >
      {/* Laser pointer tracking */}
      <LaserPointer enabled={isLaserEnabled} />

      {/* Numerical slide jump badge */}
      <JumpInput pageCount={slides.length} onJump={handleJump} />

      {/* Screen Blackout Overlay ('B' Key) */}
      <AnimatePresence>
        {isBlackout && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={toggleBlackout}
            className="fixed inset-0 z-[150] flex flex-col items-center justify-center bg-black cursor-pointer"
          >
            <div className="rounded-full border border-white/10 bg-white/5 px-6 py-2.5 backdrop-blur-md">
              <span className="text-sm font-medium tracking-wide text-white/50">
                Screen Paused · Press <kbd className="font-mono text-white/80">B</kbd> or click to resume
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TOP BAR / HEADER (In audience mode, hidden until hovered; In presenter mode, always pinned) */}
      <div
        className={cn(
          "z-50 flex items-center justify-between border-b border-white/10 px-6 py-3 transition-opacity duration-200",
          isPresenterMode
            ? "bg-[#111] opacity-100"
            : "absolute top-0 right-0 left-0 bg-gradient-to-b from-black/80 to-transparent opacity-0 hover:opacity-100 focus-within:opacity-100"
        )}
      >
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-primary/20 px-2.5 py-1 text-xs font-semibold tracking-wider text-primary uppercase">
              {isPresenterMode ? "Presenter Console" : "Presentation"}
            </span>
            <span className="text-xs font-medium text-white/40">·</span>
            <span className="text-xs font-mono font-medium text-white/70">
              Slide {currentIndex + 1} of {slides.length}
            </span>
          </div>
          <h2 className="hidden text-sm font-semibold tracking-tight text-white/90 md:block max-w-md truncate">
            {currentSlide?.title || projectTitle}
          </h2>
        </div>

        {/* Presenter Clock & Stopwatch */}
        {isPresenterMode && (
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 text-sm text-white/80">
              <Clock className="size-4 text-white/40" />
              <span className="font-mono font-medium">{currentTime}</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1">
              <span className="text-xs text-white/40 uppercase tracking-wider">Elapsed</span>
              <span className="font-mono text-sm font-bold text-primary">
                {formatTimer(timerSeconds)}
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsTimerRunning((prev) => !prev)}
                className="size-6 text-white/60 hover:text-white"
              >
                {isTimerRunning ? <Pause className="size-3" /> : <Play className="size-3" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTimerSeconds(0)}
                className="size-6 text-white/60 hover:text-white"
              >
                <RotateCcw className="size-3" />
              </Button>
            </div>
          </div>
        )}

        {/* Top Right Tool Actions */}
        <div className="flex items-center gap-2">
          {/* Presenter Mode Toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsPresenterMode((prev) => !prev)}
            className={cn(
              "rounded-lg text-xs gap-1.5 transition-all border",
              isPresenterMode
                ? "border-primary/50 bg-primary/20 text-primary hover:bg-primary/30"
                : "border-white/10 text-white/70 hover:bg-white/10 hover:text-white"
            )}
          >
            <MonitorSpeaker className="size-3.5" />
            <span className="hidden sm:inline">Presenter View</span>
          </Button>

          {/* Shortcut Help */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowHelp((prev) => !prev)}
            className="rounded-lg text-white/60 hover:bg-white/10 hover:text-white"
            title="Keyboard Shortcuts (?)"
          >
            <HelpCircle className="size-4" />
          </Button>

          {/* Fullscreen */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleFullscreen}
            className="rounded-lg text-white/60 hover:bg-white/10 hover:text-white"
            title="Toggle Fullscreen (F)"
          >
            {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </Button>

          {/* Close */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="rounded-lg text-white/60 hover:bg-white/10 hover:text-white"
            title="Exit Presentation (Esc)"
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>

      {/* MAIN VIEW AREA */}
      {!isPresenterMode ? (
        /* ================= AUDIENCE / FULLSCREEN CANVAS VIEW ================= */
        <div className="relative flex flex-1 items-center justify-center overflow-hidden">
          {/* Click targets on left / right halves */}
          <div
            className="absolute inset-y-0 left-0 z-30 w-1/4 cursor-w-resize"
            onClick={(e) => {
              e.stopPropagation()
              handlePrev()
            }}
          />
          <div
            className="absolute inset-y-0 right-0 z-30 w-1/4 cursor-e-resize"
            onClick={(e) => {
              e.stopPropagation()
              handleNext()
            }}
          />

          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentIndex}
              custom={direction}
              initial={
                transitionPreset === "slide"
                  ? { x: direction > 0 ? "100%" : "-100%", opacity: 0 }
                  : transitionPreset === "fade"
                  ? { opacity: 0 }
                  : transitionPreset === "zoom"
                  ? { opacity: 0, scale: direction > 0 ? 0.9 : 1.1 }
                  : transitionPreset === "flip"
                  ? { opacity: 0, rotateY: direction > 0 ? 35 : -35, scale: 0.96 }
                  : { opacity: 1 }
              }
              animate={
                transitionPreset === "flip"
                  ? { opacity: 1, rotateY: 0, scale: 1 }
                  : transitionPreset === "slide"
                  ? { x: 0, opacity: 1 }
                  : { opacity: 1, scale: 1 }
              }
              exit={
                transitionPreset === "slide"
                  ? { x: direction > 0 ? "-100%" : "100%", opacity: 0 }
                  : transitionPreset === "fade"
                  ? { opacity: 0 }
                  : transitionPreset === "zoom"
                  ? { opacity: 0, scale: direction > 0 ? 1.1 : 0.9 }
                  : transitionPreset === "flip"
                  ? { opacity: 0, rotateY: direction > 0 ? -35 : 35, scale: 0.96 }
                  : { opacity: 1 }
              }
              transition={
                transitionPreset === "none"
                  ? { duration: 0 }
                  : transitionPreset === "fade"
                  ? { duration: 0.25 }
                  : { duration: 0.35, ease: [0.16, 1, 0.3, 1] }
              }
              className="h-full w-full"
            >
              <SlidePreview
                html={currentSlide?.html || ""}
                autoScale={true}
                className="h-full w-full"
              />
            </motion.div>
          </AnimatePresence>
        </div>
      ) : (
        /* ================= PRESENTER CONSOLE VIEW ================= */
        <div className="flex flex-1 flex-col overflow-hidden bg-[#0c0c0e] p-4">
          <div className="grid flex-1 grid-cols-1 gap-4 overflow-hidden lg:grid-cols-12">
            {/* Primary Current Slide Monitor (7 of 12 columns) */}
            <div className="flex flex-col rounded-xl border border-white/10 bg-black/60 p-3 lg:col-span-7 overflow-hidden shadow-2xl">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-bold tracking-wider text-white/50 uppercase">
                  Current Slide · Screen 1
                </span>
                <span className="text-xs font-mono text-primary font-medium">
                  {currentSlide?.title || `Slide ${currentIndex + 1}`}
                </span>
              </div>
              <div className="relative flex-1 rounded-lg overflow-hidden border border-white/5 bg-black">
                <SlidePreview
                  html={currentSlide?.html || ""}
                  autoScale={true}
                  className="h-full w-full"
                />
              </div>
            </div>

            {/* Sidebar Column: Next Slide + Speaker Notes (5 of 12 columns) */}
            <div className="flex flex-col gap-4 lg:col-span-5 overflow-hidden">
              {/* Next Slide Preview Box */}
              <div className="flex h-[210px] flex-col rounded-xl border border-white/10 bg-black/50 p-3 shadow-lg">
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <span className="text-xs font-bold tracking-wider text-white/40 uppercase">
                    Up Next · Slide {currentIndex + 2}
                  </span>
                  <span className="text-xs text-white/40 truncate max-w-[200px]">
                    {nextSlide ? nextSlide.title : "End of Presentation"}
                  </span>
                </div>
                <div className="relative flex-1 rounded-lg overflow-hidden border border-white/5 bg-black/70 flex items-center justify-center">
                  {nextSlide ? (
                    <SlidePreview
                      html={nextSlide.html || ""}
                      autoScale={true}
                      className="h-full w-full opacity-80"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 text-white/30 text-xs">
                      <Sparkles className="size-5" />
                      <span>Last slide reached</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Speaker Notes / Talk Track Card */}
              <div className="flex flex-1 flex-col rounded-xl border border-white/10 bg-white/[0.03] p-4 shadow-lg overflow-hidden">
                <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
                  <div className="flex items-center gap-2">
                    <FileText className="size-4 text-primary" />
                    <span className="text-xs font-bold tracking-wider text-white/80 uppercase">
                      Speaker Notes & Talk Track
                    </span>
                  </div>
                  {/* Notes text resize buttons */}
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setNotesFontSize("sm")}
                      className={cn(
                        "size-6 rounded text-white/50 hover:text-white",
                        notesFontSize === "sm" && "bg-white/10 text-white"
                      )}
                      title="Smaller text"
                    >
                      <AArrowDown className="size-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setNotesFontSize("base")}
                      className={cn(
                        "size-6 rounded text-white/50 hover:text-white",
                        notesFontSize === "base" && "bg-white/10 text-white"
                      )}
                      title="Default text"
                    >
                      <span className="text-xs font-bold">A</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setNotesFontSize("lg")}
                      className={cn(
                        "size-6 rounded text-white/50 hover:text-white",
                        notesFontSize === "lg" && "bg-white/10 text-white"
                      )}
                      title="Larger text"
                    >
                      <AArrowUp className="size-3" />
                    </Button>
                  </div>
                </div>

                <div
                  className={cn(
                    "flex-1 overflow-y-auto pr-2 leading-relaxed text-white/80 scrollbar-thin scrollbar-thumb-white/10",
                    notesFontSize === "sm" && "text-xs leading-normal",
                    notesFontSize === "base" && "text-sm leading-relaxed",
                    notesFontSize === "lg" && "text-base leading-relaxed"
                  )}
                >
                  <p className="whitespace-pre-wrap">{currentNotes}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Slide Strip in Presenter Mode */}
          <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1 pt-1 scrollbar-thin scrollbar-thumb-white/10">
            {slides.map((s, idx) => (
              <button
                key={s.id || idx}
                onClick={() => handleJump(idx)}
                className={cn(
                  "relative flex h-14 w-24 shrink-0 flex-col items-center justify-center rounded-lg border text-xs font-mono transition-all overflow-hidden",
                  idx === currentIndex
                    ? "border-primary bg-primary/20 ring-2 ring-primary/40 font-bold text-white"
                    : "border-white/10 bg-white/5 text-white/50 hover:border-white/30 hover:bg-white/10"
                )}
              >
                <span>#{idx + 1}</span>
                <span className="w-20 truncate px-1 text-[10px] opacity-60 font-sans">
                  {s.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* AMBIENT FLOATING CONTROL DOCK (Shown near bottom in audience mode or always active) */}
      <div
        className={cn(
          "z-50 flex justify-center pb-5 transition-all duration-300 pointer-events-none",
          !isPresenterMode && "absolute inset-x-0 bottom-0 opacity-0 hover:opacity-100 focus-within:opacity-100"
        )}
      >
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/15 bg-black/85 px-4 py-2 shadow-2xl backdrop-blur-2xl">
          {/* Previous Slide */}
          <Button
            variant="ghost"
            size="icon"
            disabled={currentIndex === 0}
            onClick={handlePrev}
            className="size-8 rounded-full text-white/70 hover:bg-white/15 hover:text-white disabled:opacity-20"
            title="Previous (← / PgUp)"
          >
            <ChevronLeft className="size-4" />
          </Button>

          {/* Slide Indicator */}
          <div className="px-2 font-mono text-xs font-semibold tracking-wider text-white/90">
            {currentIndex + 1} <span className="text-white/40">/</span> {slides.length}
          </div>

          {/* Next Slide */}
          <Button
            variant="ghost"
            size="icon"
            disabled={currentIndex === slides.length - 1}
            onClick={handleNext}
            className="size-8 rounded-full text-white/70 hover:bg-white/15 hover:text-white disabled:opacity-20"
            title="Next (→ / Space / PgDn)"
          >
            <ChevronRight className="size-4" />
          </Button>

          <div className="mx-1 h-4 w-px bg-white/20" />

          {/* Laser Pointer */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsLaserEnabled((prev) => !prev)}
            className={cn(
              "size-8 rounded-full transition-colors",
              isLaserEnabled
                ? "bg-red-500/30 text-red-400 ring-1 ring-red-500/50"
                : "text-white/60 hover:bg-white/15 hover:text-white"
            )}
            title="Laser Pointer (L)"
          >
            <Crosshair className="size-4" />
          </Button>

          {/* Blackout */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleBlackout}
            className={cn(
              "size-8 rounded-full transition-colors",
              isBlackout
                ? "bg-white/30 text-white"
                : "text-white/60 hover:bg-white/15 hover:text-white"
            )}
            title="Blackout Screen (B)"
          >
            <Square className="size-3.5 fill-current" />
          </Button>

          {/* Presenter Mode Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsPresenterMode((prev) => !prev)}
            className={cn(
              "size-8 rounded-full transition-colors",
              isPresenterMode
                ? "bg-primary/30 text-primary ring-1 ring-primary/50"
                : "text-white/60 hover:bg-white/15 hover:text-white"
            )}
            title="Toggle Presenter Console (P)"
          >
            <MonitorSpeaker className="size-4" />
          </Button>

          {/* Transition Presets Switcher */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const cycle: Record<TransitionPreset, TransitionPreset> = {
                slide: "fade",
                fade: "zoom",
                zoom: "flip",
                flip: "none",
                none: "slide",
              }
              setTransitionPreset((prev) => cycle[prev])
            }}
            className="h-8 rounded-full px-2.5 text-[11px] font-semibold text-white/70 hover:bg-white/15 hover:text-white transition-colors"
            title="Cycle slide transitions (Slide / Fade / Zoom / Flip / None)"
          >
            <Layers className="size-3.5 mr-1 text-primary" />
            <span className="capitalize">{transitionPreset}</span>
          </Button>
        </div>
      </div>

      {/* BOTTOM PROGRESS BAR */}
      <div className="absolute right-0 bottom-0 left-0 z-40 h-1 bg-white/10">
        <motion.div
          className="bg-primary h-full shadow-[0_0_12px_rgba(var(--primary),0.8)]"
          initial={false}
          animate={{ width: `${((currentIndex + 1) / slides.length) * 100}%` }}
          transition={{ type: "spring", stiffness: 350, damping: 35 }}
        />
      </div>

      {/* KEYBOARD SHORTCUTS HELP MODAL ('?' or 'H' Key) */}
      <AnimatePresence>
        {showHelp && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowHelp(false)}
            className="fixed inset-0 z-[250] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#141417] p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <HelpCircle className="size-5 text-primary" />
                  <h3 className="text-base font-bold text-white">Presentation Keyboard Shortcuts</h3>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowHelp(false)}
                  className="size-7 rounded-lg text-white/50 hover:text-white"
                >
                  <X className="size-4" />
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { keys: ["→", "Space", "PgDn"], label: "Next slide" },
                  { keys: ["←", "PgUp"], label: "Previous slide" },
                  { keys: ["Home", "End"], label: "First / Last slide" },
                  { keys: ["1–9", "Enter"], label: "Jump to slide number" },
                  { keys: ["P"], label: "Presenter Console" },
                  { keys: ["L"], label: "Laser Pointer" },
                  { keys: ["B"], label: "Blackout Screen" },
                  { keys: ["F"], label: "Toggle Fullscreen" },
                  { keys: ["?", "H"], label: "Show / Hide shortcuts" },
                  { keys: ["Esc"], label: "Exit Presentation" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.02] p-2"
                  >
                    <span className="text-white/70">{item.label}</span>
                    <div className="flex items-center gap-1">
                      {item.keys.map((k) => (
                        <kbd
                          key={k}
                          className="rounded border border-white/15 bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white"
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 border-t border-white/10 pt-3 text-center">
                <p className="text-[11px] text-white/40">
                  Tip: Dual-screen syncing is active. Open this presentation in two windows to control from a second display.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
