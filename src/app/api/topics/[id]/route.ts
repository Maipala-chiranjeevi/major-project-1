import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const topicId = params.id

    const topic = await db.topic.findUnique({
      where: { id: topicId },
      include: {
        lesson: {
          include: {
            exam: true
          }
        },
        video: true,
        summary: true,
        flashcards: {
          orderBy: {
            position: "asc"
          }
        },
        mcqs: {
          orderBy: {
            difficulty: "asc"
          }
        },
        userProgress: {
          where: {
            userId: session.user?.id
          }
        }
      }
    })

    if (!topic) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 })
    }

    // Parse MCQ options from JSON string
    const topicWithParsedMCQs = {
      ...topic,
      mcqs: topic.mcqs.map(mcq => ({
        ...mcq,
        options: JSON.parse(mcq.options as string)
      }))
    }

    return NextResponse.json(topicWithParsedMCQs)
  } catch (error) {
    console.error("Error fetching topic:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}