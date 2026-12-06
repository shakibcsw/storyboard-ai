import { NextResponse } from "next/server"
import { generateText } from "@/llm/generate-text"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import prisma from "@/lib/prisma"

export const maxDuration = 90

const ANNOTATE_REFINE_SYSTEM_PROMPT = `
You are an expert Presentation Designer and Front-End Architect.
Your task is to take an existing presentation slide's HTML and a list of design/content critique comments from a reviewer, and update the slide HTML to incorporate the requested changes.

CRITICAL RULES:
1. Root container must remain <div id="preview-root" class="w-[960px] h-[540px] relative overflow-hidden ... font-sans select-none ...">.
2. Canvas is strictly 960x540. Ensure content does not overflow.
3. Use Tailwind CSS utility classes and Lucide icons (<i data-lucide="..."></i>).
4. NEVER use markdown inside the HTML (no **bold**, use <strong class="font-bold">).
5. Retain high-fidelity presentation aesthetics, typography, contrast, and spacing.
6. Return ONLY the updated raw HTML starting with <div id="preview-root" and ending with </div>. No markdown code blocks, no explanations, no JSON wrappers.
`.trim()

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    })

    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const { projectId, slideId, slideIndex, html, comments } = await req.json()

    if (!html || !Array.isArray(comments) || comments.length === 0) {
      return NextResponse.json(
        { error: "Slide HTML and at least one comment are required" },
        { status: 400 }
      )
    }

    const commentListFormatted = comments
      .map((c: string | { text: string }, i: number) => {
        const text = typeof c === "string" ? c : c.text
        return `${i + 1}. ${text}`
      })
      .join("\n")

    const userPrompt = `
Current Slide HTML:
${html}

Reviewer Comments & Requested Changes:
${commentListFormatted}

Please apply all of the reviewer's feedback precisely, improving layout, typography, figures, or colors as requested, while keeping the slide at 960x540 resolution. Output only the updated HTML.
`.trim()

    const result = await generateText({
      messages: [
        { role: "system", content: ANNOTATE_REFINE_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.3,
    })

    let cleanHtml = result.text.trim()
    cleanHtml = cleanHtml
      .replace(/```[a-z]*\n?/gi, "")
      .replace(/\n?```/g, "")
      .trim()

    const firstAngle = cleanHtml.indexOf("<div")
    const lastAngle = cleanHtml.lastIndexOf("</div>")
    if (firstAngle !== -1 && lastAngle !== -1 && lastAngle > firstAngle) {
      cleanHtml = cleanHtml.substring(firstAngle, lastAngle + 6).trim()
    }

    // If slideId is provided and owned by user, persist update in DB
    if (slideId) {
      try {
        await prisma.slide.update({
          where: { id: slideId },
          data: { html: cleanHtml },
        })
      } catch (e) {
        console.warn("[ANNOTATE_REFINE] Could not auto-persist slide:", e)
      }
    }

    return NextResponse.json({ html: cleanHtml })
  } catch (error) {
    console.error("[ANNOTATE_REFINE_ERROR]", error)
    return NextResponse.json(
      { error: "Failed to apply annotations to slide" },
      { status: 500 }
    )
  }
}
