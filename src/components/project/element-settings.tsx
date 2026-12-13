"use client"

import * as React from "react"
import {
  X,
  Type,
  Palette,
  Trash2,
  Layout,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Search,
  Loader2,
  Bold,
  Italic,
  Underline,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  Maximize2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

// ─── Popular Google Fonts (preloaded set) ───────────────────────────────────
const GOOGLE_FONTS_POPULAR = [
  "Inter",
  "Roboto",
  "Open Sans",
  "Lato",
  "Montserrat",
  "Raleway",
  "Poppins",
  "Nunito",
  "Outfit",
  "Plus Jakarta Sans",
  "DM Sans",
  "Urbanist",
  "Manrope",
  "Figtree",
  "Geist",
  "Space Grotesk",
  "Playfair Display",
  "Merriweather",
  "Libre Baskerville",
  "Lora",
  "EB Garamond",
  "Cormorant",
  "Source Serif 4",
  "Crimson Text",
  "Space Mono",
  "JetBrains Mono",
  "IBM Plex Mono",
  "Fira Code",
  "Courier Prime",
  "Oswald",
  "Barlow",
  "Exo 2",
  "Nunito Sans",
  "Rubik",
  "Work Sans",
  "Quicksand",
  "Josefin Sans",
  "Jost",
  "Be Vietnam Pro",
]

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ElementData {
  elementId: string
  tagName: string
  content: string
  styles: {
    color: string
    backgroundColor: string
    fontSize: string
    fontFamily: string
    textAlign: string
    padding: string
    margin: string
    borderRadius: string
    opacity?: string
    fontWeight?: string
    fontStyle?: string
    textDecoration?: string
    letterSpacing?: string
    lineHeight?: string
    zIndex?: string
  }
}

interface ElementSettingsProps {
  selectedElData: ElementData | null
  onUpdate: (changes: Partial<ElementData> | Record<string, unknown>) => void
  clearSelection: () => void
}

// ─── Google Font Loader ──────────────────────────────────────────────────────
const loadedFonts = new Set<string>()

function loadGoogleFont(family: string) {
  if (typeof document === "undefined") return
  if (loadedFonts.has(family)) return
  loadedFonts.add(family)
  const link = document.createElement("link")
  link.rel = "stylesheet"
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@400;500;600;700&display=swap`
  document.head.appendChild(link)
}

// ─── Sub-Components ──────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-muted-foreground/80 text-[10px] font-semibold tracking-wider uppercase">
      {children}
    </span>
  )
}

function ToggleButton({
  active,
  onClick,
  title,
  children,
}: {
  active?: boolean
  onClick: () => void
  title?: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-md border text-xs transition-all",
        active
          ? "border-primary/60 bg-primary/10 text-primary"
          : "border-transparent text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground"
      )}
    >
      {children}
    </button>
  )
}

function GoogleFontPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (font: string) => void
}) {
  const [search, setSearch] = React.useState("")
  const [open, setOpen] = React.useState(false)
  const ref = React.useRef<HTMLDivElement>(null)

  const filtered = GOOGLE_FONTS_POPULAR.filter((f) =>
    f.toLowerCase().includes(search.toLowerCase())
  )

  // Load fonts into the picker so the labels render in their own typeface
  React.useEffect(() => {
    GOOGLE_FONTS_POPULAR.forEach(loadGoogleFont)
  }, [])

  // Close on outside click
  React.useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [open])

  const select = (font: string) => {
    loadGoogleFont(font)
    onChange(font)
    setOpen(false)
    setSearch("")
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="bg-muted/40 hover:bg-muted border-border flex h-9 w-full items-center justify-between rounded-md border px-3 text-xs transition-all"
        style={{ fontFamily: value }}
      >
        <span className="truncate">{value || "Select font…"}</span>
        <Search className="text-muted-foreground ml-2 size-3 shrink-0" />
      </button>

      {open && (
        <div className="bg-popover border-border absolute top-10 left-0 z-[300] w-64 rounded-xl border shadow-2xl overflow-hidden">
          <div className="border-border border-b p-2">
            <div className="relative">
              <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-3 -translate-y-1/2" />
              <Input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Google Fonts…"
                className="h-8 pl-7 text-xs"
              />
            </div>
          </div>
          <div className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <p className="text-muted-foreground px-3 py-4 text-center text-xs">
                No fonts match "{search}"
              </p>
            ) : (
              filtered.map((font) => (
                <button
                  key={font}
                  type="button"
                  onClick={() => select(font)}
                  className={cn(
                    "flex w-full items-center justify-between px-3 py-1.5 text-left text-sm transition-colors hover:bg-muted",
                    font === value && "bg-primary/10 text-primary"
                  )}
                  style={{ fontFamily: font }}
                >
                  {font}
                  {font === value && (
                    <span className="text-primary text-xs">✓</span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Main Component ──────────────────────────────────────────────────────────

/**
 * ElementSettings: Contextual sidebar panel for editing individual HTML slide elements.
 *
 * Phase 2 upgrades:
 * - Google Fonts picker (40 popular fonts, with live preview in the picker)
 * - Bold / Italic / Underline toggles
 * - Letter spacing & line-height
 * - Opacity slider
 * - Z-Index control
 * - Canvas alignment shortcuts (align element edges to slide boundaries)
 * - Border radius
 * - Full color pickers (text + background) with hex inputs
 */
export function ElementSettings({
  selectedElData,
  onUpdate,
  clearSelection,
}: ElementSettingsProps) {
  const [text, setText] = React.useState("")
  const [color, setColor] = React.useState("#000000")
  const [bgColor, setBgColor] = React.useState("#ffffff")
  const [fontSize, setFontSize] = React.useState("")
  const [fontFamily, setFontFamily] = React.useState("")
  const [opacity, setOpacity] = React.useState("1")
  const [borderRadius, setBorderRadius] = React.useState("")
  const [letterSpacing, setLetterSpacing] = React.useState("")
  const [lineHeight, setLineHeight] = React.useState("")
  const [zIndex, setZIndex] = React.useState("")
  const [fontWeight, setFontWeight] = React.useState("400")
  const [fontStyle, setFontStyle] = React.useState("normal")
  const [textDecoration, setTextDecoration] = React.useState("none")

  React.useEffect(() => {
    if (!selectedElData) return
    Promise.resolve().then(() => {
      setText(selectedElData.content || "")
      setColor(rgbToHex(selectedElData.styles.color))
      setBgColor(rgbToHex(selectedElData.styles.backgroundColor))
      setFontSize(parsePx(selectedElData.styles.fontSize))
      setFontFamily(selectedElData.styles.fontFamily.replace(/['"]/g, "").split(",")[0].trim())
      setOpacity(selectedElData.styles.opacity ?? "1")
      setBorderRadius(parsePx(selectedElData.styles.borderRadius))
      setLetterSpacing(selectedElData.styles.letterSpacing ?? "0")
      setLineHeight(selectedElData.styles.lineHeight ?? "1.5")
      setZIndex(selectedElData.styles.zIndex ?? "auto")
      setFontWeight(selectedElData.styles.fontWeight ?? "400")
      setFontStyle(selectedElData.styles.fontStyle ?? "normal")
      setTextDecoration(selectedElData.styles.textDecoration ?? "none")
    })
  }, [selectedElData])

  const send = (changes: Record<string, unknown>) => onUpdate(changes)

  const deleteElement = () => {
    send({ display: "none" })
    clearSelection()
  }

  if (!selectedElData) {
    return (
      <div className="text-muted-foreground flex flex-1 flex-col items-center justify-center p-8 text-center gap-3">
        <Layout className="h-10 w-10 opacity-20" />
        <p className="text-xs font-medium leading-relaxed">
          Click an element on the slide to inspect and edit it.
        </p>
      </div>
    )
  }

  const isBold = fontWeight === "700" || fontWeight === "bold" || parseInt(fontWeight) >= 700
  const isItalic = fontStyle === "italic"
  const isUnderlined = textDecoration.includes("underline")

  return (
    <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4 pb-8">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Type className="text-primary size-4" />
          <span className="text-foreground text-sm font-bold">
            {selectedElData.tagName.toLowerCase()}
          </span>
          <span className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 font-mono text-[10px]">
            #{selectedElData.elementId.slice(0, 8)}
          </span>
        </div>
        <Button variant="ghost" size="icon" onClick={clearSelection} className="size-7">
          <X className="size-3.5" />
        </Button>
      </div>

      <Separator />

      {/* ── Text Content ── */}
      <div className="space-y-1.5">
        <SectionLabel>Content</SectionLabel>
        <textarea
          value={text}
          rows={3}
          onChange={(e) => {
            setText(e.target.value)
            send({ innerText: e.target.value })
          }}
          className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:ring-ring w-full resize-none rounded-md border px-3 py-2 text-xs focus:ring-1 focus:outline-none"
          placeholder="Element text…"
        />
      </div>

      {/* ── Colors ── */}
      <div className="space-y-2">
        <SectionLabel>Colors</SectionLabel>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-muted-foreground text-[10px]">Text</Label>
            <div className="flex gap-1.5">
              <input
                type="color"
                value={color}
                onChange={(e) => { setColor(e.target.value); send({ color: e.target.value }) }}
                className="h-8 w-8 cursor-pointer rounded border-none bg-transparent p-0.5"
              />
              <Input
                value={color}
                onChange={(e) => { setColor(e.target.value); send({ color: e.target.value }) }}
                className="h-8 flex-1 font-mono text-xs"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-muted-foreground text-[10px]">Background</Label>
            <div className="flex gap-1.5">
              <input
                type="color"
                value={bgColor === "transparent" ? "#ffffff" : bgColor}
                onChange={(e) => { setBgColor(e.target.value); send({ backgroundColor: e.target.value }) }}
                className="h-8 w-8 cursor-pointer rounded border-none bg-transparent p-0.5"
              />
              <Input
                value={bgColor}
                onChange={(e) => { setBgColor(e.target.value); send({ backgroundColor: e.target.value }) }}
                className="h-8 flex-1 font-mono text-xs"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Typography ── */}
      <div className="space-y-2">
        <SectionLabel>Typography</SectionLabel>

        {/* Font picker */}
        <GoogleFontPicker
          value={fontFamily}
          onChange={(f) => {
            setFontFamily(f)
            // Apply the font both as fontFamily style and load it inside the iframe
            send({ fontFamily: `"${f}", system-ui, sans-serif`, _loadFont: f })
          }}
        />

        {/* Size + Weight */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-muted-foreground text-[10px]">Size (px)</Label>
            <Input
              value={fontSize}
              onChange={(e) => { setFontSize(e.target.value); send({ fontSize: e.target.value + (isNaN(Number(e.target.value)) ? "" : "px") }) }}
              className="h-8 text-xs"
              placeholder="16"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-muted-foreground text-[10px]">Weight</Label>
            <select
              value={fontWeight}
              onChange={(e) => { setFontWeight(e.target.value); send({ fontWeight: e.target.value }) }}
              className="border-input bg-background text-foreground h-8 w-full rounded-md border px-2 text-xs"
            >
              {["100","200","300","400","500","600","700","800","900"].map(w => (
                <option key={w} value={w}>{w === "400" ? "400 — Regular" : w === "700" ? "700 — Bold" : w}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Bold / Italic / Underline toggles */}
        <div className="flex items-center gap-1">
          <ToggleButton
            active={isBold}
            onClick={() => {
              const next = isBold ? "400" : "700"
              setFontWeight(next)
              send({ fontWeight: next })
            }}
            title="Bold"
          >
            <Bold className="size-3.5" />
          </ToggleButton>
          <ToggleButton
            active={isItalic}
            onClick={() => {
              const next = isItalic ? "normal" : "italic"
              setFontStyle(next)
              send({ fontStyle: next })
            }}
            title="Italic"
          >
            <Italic className="size-3.5" />
          </ToggleButton>
          <ToggleButton
            active={isUnderlined}
            onClick={() => {
              const next = isUnderlined ? "none" : "underline"
              setTextDecoration(next)
              send({ textDecoration: next })
            }}
            title="Underline"
          >
            <Underline className="size-3.5" />
          </ToggleButton>

          <div className="mx-1 h-4 w-px bg-border" />

          {/* Text Alignment */}
          {(["left", "center", "right"] as const).map((align) => (
            <ToggleButton
              key={align}
              onClick={() => send({ textAlign: align })}
              title={`Align ${align}`}
            >
              {align === "left" && <AlignLeft className="size-3.5" />}
              {align === "center" && <AlignCenter className="size-3.5" />}
              {align === "right" && <AlignRight className="size-3.5" />}
            </ToggleButton>
          ))}
        </div>

        {/* Letter spacing + Line height */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-muted-foreground text-[10px]">Letter Spacing</Label>
            <Input
              value={letterSpacing}
              onChange={(e) => { setLetterSpacing(e.target.value); send({ letterSpacing: e.target.value }) }}
              className="h-8 text-xs"
              placeholder="0px"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-muted-foreground text-[10px]">Line Height</Label>
            <Input
              value={lineHeight}
              onChange={(e) => { setLineHeight(e.target.value); send({ lineHeight: e.target.value }) }}
              className="h-8 text-xs"
              placeholder="1.5"
            />
          </div>
        </div>
      </div>

      {/* ── Layout ── */}
      <div className="space-y-2">
        <SectionLabel>Layout</SectionLabel>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-muted-foreground text-[10px]">Border Radius (px)</Label>
            <Input
              value={borderRadius}
              onChange={(e) => { setBorderRadius(e.target.value); send({ borderRadius: e.target.value + (isNaN(Number(e.target.value)) ? "" : "px") }) }}
              className="h-8 text-xs"
              placeholder="0"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-muted-foreground text-[10px]">Z-Index</Label>
            <Input
              value={zIndex}
              onChange={(e) => { setZIndex(e.target.value); send({ zIndex: e.target.value }) }}
              className="h-8 text-xs"
              placeholder="auto"
            />
          </div>
        </div>

        {/* Opacity slider */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-muted-foreground text-[10px]">Opacity</Label>
            <span className="text-muted-foreground font-mono text-[10px]">
              {Math.round(parseFloat(opacity || "1") * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={opacity}
            onChange={(e) => { setOpacity(e.target.value); send({ opacity: e.target.value }) }}
            className="accent-primary h-1.5 w-full cursor-pointer rounded-full"
          />
        </div>
      </div>

      {/* ── Canvas Alignment ── */}
      <div className="space-y-2">
        <SectionLabel>Align to Canvas</SectionLabel>
        <p className="text-muted-foreground text-[10px] leading-snug">
          Snaps the element position relative to the 960×540 slide canvas.
        </p>
        <div className="grid grid-cols-3 gap-1">
          {[
            { label: "Top", icon: <AlignStartHorizontal className="size-3.5" />, style: { top: "0px" } },
            { label: "V Center", icon: <AlignCenterHorizontal className="size-3.5" />, style: { top: "50%" } },
            { label: "Bottom", icon: <AlignEndHorizontal className="size-3.5" />, style: { bottom: "0px" } },
            { label: "Left", icon: <AlignStartVertical className="size-3.5" />, style: { left: "0px" } },
            { label: "H Center", icon: <AlignCenterVertical className="size-3.5" />, style: { left: "50%" } },
            { label: "Right", icon: <AlignEndVertical className="size-3.5" />, style: { right: "0px" } },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              title={`Align ${btn.label}`}
              onClick={() => send(btn.style)}
              className="border-border hover:bg-muted text-muted-foreground hover:text-foreground flex h-8 items-center justify-center gap-1 rounded-md border text-[10px] transition-colors"
            >
              {btn.icon}
              <span className="hidden sm:inline">{btn.label}</span>
            </button>
          ))}
        </div>

        {/* Fill canvas */}
        <button
          type="button"
          onClick={() =>
            send({ position: "absolute", inset: "0", width: "100%", height: "100%" })
          }
          className="border-border hover:bg-muted text-muted-foreground hover:text-foreground flex h-8 w-full items-center justify-center gap-1.5 rounded-md border text-[10px] transition-colors"
        >
          <Maximize2 className="size-3.5" />
          Fill Entire Slide
        </button>
      </div>

      <Separator />

      {/* ── Danger Zone ── */}
      <Button
        variant="destructive"
        size="sm"
        className="w-full gap-2"
        onClick={deleteElement}
      >
        <Trash2 className="size-3.5" />
        Remove Element
      </Button>
    </div>
  )
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function rgbToHex(rgb: string): string {
  if (!rgb || rgb === "transparent") return "#ffffff"
  if (rgb.startsWith("#")) return rgb
  const match = rgb.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  if (!match) return "#000000"
  const r = parseInt(match[1])
  const g = parseInt(match[2])
  const b = parseInt(match[3])
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)
}

function parsePx(value: string): string {
  if (!value) return ""
  return value.replace("px", "")
}
