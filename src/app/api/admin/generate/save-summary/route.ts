import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { topicId, summary } = await req.json()

    if (!topicId || !summary) {
      return NextResponse.json({ error: "Topic ID and summary are required" }, { status: 400 })
    }

    // Check if topic exists
    const topic = await db.topic.findUnique({
      where: { id: topicId }
    })

    if (!topic) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 })
    }

    // Check if summary already exists for this topic
    const existingSummary = await db.summary.findUnique({
      where: { topicId }
    })

    if (existingSummary) {
      // Update existing summary
      const updatedSummary = await db.summary.update({
        where: { topicId },
        data: {
          content: summary
        }
      })

      return NextResponse.json(updatedSummary)
    } else {
      // Create new summary
      const newSummary = await db.summary.create({
        data: {
          topicId,
          content: summary
        }
      })

      return NextResponse.json(newSummary)
    }

  } catch (error) {
    console.error("Error saving summary:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}