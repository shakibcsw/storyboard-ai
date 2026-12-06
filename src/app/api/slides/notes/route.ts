import { NextResponse } from "next/server"
import { generateText } from "@/llm/generate-text"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"

export const maxDuration = 60

const SPEAKER_NOTES_SYSTEM_PROMPT = `
You are an executive speechwriter and presentation coach for Fortune 500 CEOs and keynote speakers.
Your job is to generate concise, highly actionable speaker notes and talking points for a presentation slide.

Guidelines:
1. Provide 3-4 bullet points indicating what the presenter should say, emphasize, or transition to.
2. Include a 1-sentence opening hook or transition from previous topic.
3. Call out key data points, takeaways, or metrics with emphasis (e.g. bolding).
4. Keep the delivery conversational, confident, and professional.
5. Format cleanly using markdown bullet points. Do not include markdown codeblocks or JSON.
`.trim()

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    })

    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const { title, description, html, slideIndex } = await req.json()

    if (!html && !title && !description) {
      return NextResponse.json(
        { error: "At least slide title, description, or HTML must be provided" },
        { status: 400 }
      )
    }

    // Strip HTML tags for clean context parsing while keeping text
    const cleanHtmlText = html
      ? html
          .replace(/<style[\s\S]*?<\/style>/gi, "")
          .replace(/<script[\s\S]*?<\/script>/gi, "")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 1500)
      : ""

    const userPrompt = `
Slide ${typeof slideIndex === "number" ? slideIndex + 1 : ""}:
Title: ${title || "Untitled Slide"}
Slide Description / Blueprint: ${description || "None provided"}
Visible Content Snippet:
${cleanHtmlText}

Write concise, high-impact speaker notes and key talking points for presenting this slide to an executive audience.
`.trim()

    const result = await generateText({
      messages: [
        { role: "system", content: SPEAKER_NOTES_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      maxTokens: 500,
    })

    const notes = result.text.trim()

    return NextResponse.json({ notes })
  } catch (error) {
    console.error("[SPEAKER_NOTES_ERROR]", error)
    return NextResponse.json(
      { error: "Failed to generate speaker notes" },
      { status: 500 }
    )
  }
}
