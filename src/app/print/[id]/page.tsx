"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { SlidePreview } from "@/components/project/slide-preview"
import { HtmlSlide } from "@/lib/storyboard-parser"
import { Printer, ChevronLeft, Loader2, Sparkles, AlertCircle } from "lucide-react"

export default function PrintSlidesPage() {
  const { id } = useParams()
  const router = useRouter()
  const [project, setProject] = React.useState<{
    id: string
    title: string
    slides: HtmlSlide[]
  } | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState(false)

  React.useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/projects/${id}`)
        if (!res.ok) throw new Error("Project not found")
        const data = await res.json()
        setProject(data)
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    }
    if (id) load()
  }, [id])

  const handlePrint = () => {
    window.print()
  }

  if (loading) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-3 bg-neutral-950 text-white">
        <Loader2 className="size-6 animate-spin text-primary" />
        <p className="text-xs font-medium text-neutral-400">Loading vector slides for print...</p>
      </div>
    )
  }

  if (error || !project) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-4 bg-neutral-950 text-white">
        <AlertCircle className="size-8 text-red-500" />
        <p className="text-sm font-semibold">Could not load presentation slides.</p>
        <Button variant="outline" size="sm" onClick={() => router.back()}>
          Go Back
        </Button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-neutral-900 text-white font-sans">
      {/* Print-specific style tags for true 16:9 landscape vector export */}
      <style jsx global>{`
        @page {
          size: 16in 9in landscape;
          margin: 0;
        }
        @media print {
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #000 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print {
            display: none !important;
          }
          .slide-print-page {
            width: 100vw !important;
            height: 100vh !important;
            page-break-after: always !important;
            break-after: page !important;
            overflow: hidden !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #000 !important;
          }
          .slide-print-page:last-child {
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
        }
      `}</style>

      {/* Floating control bar (hidden when printing) */}
      <header className="no-print sticky top-0 z-50 flex items-center justify-between border-b border-white/10 bg-neutral-950/90 px-6 py-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push(`/project/${id}`)}
            className="size-8 rounded-full text-white/70 hover:bg-white/10 hover:text-white"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <div>
            <h1 className="text-sm font-bold truncate max-w-sm sm:max-w-md">
              {project.title}
            </h1>
            <p className="text-[11px] text-white/50">
              {project.slides.length} slides ready for vector PDF export
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden md:inline-block text-[11px] text-white/60 bg-white/5 px-2.5 py-1 rounded-md border border-white/10">
            Tip: In print preview, choose <strong className="text-white">Save as PDF</strong> and <strong className="text-white">Margins: None</strong>
          </span>

          <Button
            size="sm"
            onClick={handlePrint}
            className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-lg shadow-primary/20"
          >
            <Printer className="size-4" />
            <span>Print / Save as Vector PDF</span>
          </Button>
        </div>
      </header>

      {/* Slides container */}
      <main className="mx-auto flex flex-col items-center gap-8 py-8 px-4 print:p-0 print:gap-0">
        {project.slides.map((slide, index) => (
          <div
            key={slide.id || index}
            className="slide-print-page relative flex flex-col items-center w-full max-w-[960px] aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border border-white/10 print:rounded-none print:border-none print:shadow-none print:max-w-none print:aspect-auto"
          >
            <SlidePreview
              html={slide.html || ""}
              autoScale={true}
              className="w-full h-full"
            />
          </div>
        ))}
      </main>
    </div>
  )
}
