import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id: examId } = await params

    // Get all topics for this exam
    const topics = await db.topic.findMany({
      where: {
        lesson: {
          examId: examId
        }
      },
      include: {
        _count: {
          select: {
            mcqs: true
          }
        }
      }
    })

    if (topics.length === 0) {
      return NextResponse.json([])
    }

    // Calculate how many questions to take from each topic
    const totalQuestions = Math.min(50, topics.reduce((sum, topic) => sum + topic._count.mcqs, 0))
    const questionsPerTopic = Math.ceil(totalQuestions / topics.length)

    // Fetch questions from each topic
    let allQuestions: any[] = []

    for (const topic of topics) {
      const topicQuestions = await db.mCQ.findMany({
        where: {
          topicId: topic.id
        },
        include: {
          topic: {
            include: {
              lesson: true
            }
          }
        },
        orderBy: {
          difficulty: "asc"
        },
        take: questionsPerTopic
      })

      // Parse options from JSON
      const parsedQuestions = topicQuestions.map(q => ({
        ...q,
        options: JSON.parse(q.options as string)
      }))

      allQuestions.push(...parsedQuestions)
    }

    // Shuffle questions and limit to totalQuestions
    const shuffled = allQuestions.sort(() => 0.5 - Math.random())
    const finalQuestions = shuffled.slice(0, totalQuestions)

    return NextResponse.json(finalQuestions)
  } catch (error) {
    console.error("Error fetching mock test questions:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}