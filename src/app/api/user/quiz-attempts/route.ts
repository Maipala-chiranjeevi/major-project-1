import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const quizAttempts = await db.quizAttempt.findMany({
      where: {
        userId: session.user?.id
      },
      include: {
        topic: {
          include: {
            lesson: {
              include: {
                exam: true
              }
            }
          }
        }
      },
      orderBy: {
        startedAt: "desc"
      }
    })

    return NextResponse.json(quizAttempts)
  } catch (error) {
    console.error("Error fetching quiz attempts:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { topicId, answers, score } = await req.json()

    if (!topicId || !answers || score === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Check if topic exists
    const topic = await db.topic.findUnique({
      where: { id: topicId }
    })

    if (!topic) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 })
    }

    // Create or update quiz attempt
    const existingAttempt = await db.quizAttempt.findUnique({
      where: {
        userId_topicId: {
          userId: session.user.id,
          topicId
        }
      }
    })

    let quizAttempt
    if (existingAttempt) {
      // Update existing attempt
      quizAttempt = await db.quizAttempt.update({
        where: { id: existingAttempt.id },
        data: {
          score,
          answers: JSON.stringify(answers),
          completed: true,
          completedAt: new Date()
        }
      })
    } else {
      // Create new attempt
      quizAttempt = await db.quizAttempt.create({
        data: {
          userId: session.user.id,
          topicId,
          score,
          answers: JSON.stringify(answers),
          completed: true,
          completedAt: new Date()
        }
      })
    }

    // Update user progress
    const existingProgress = await db.userProgress.findUnique({
      where: {
        userId_topicId: {
          userId: session.user.id,
          topicId
        }
      }
    })

    const isCompleted = score >= 70

    if (existingProgress) {
      await db.userProgress.update({
        where: { id: existingProgress.id },
        data: {
          isCompleted,
          bestScore: Math.max(existingProgress.bestScore, score),
          attempts: existingProgress.attempts + 1,
          completedAt: isCompleted ? new Date() : existingProgress.completedAt
        }
      })
    } else {
      await db.userProgress.create({
        data: {
          userId: session.user.id,
          topicId,
          isCompleted,
          bestScore: score,
          attempts: 1,
          completedAt: isCompleted ? new Date() : null
        }
      })
    }

    return NextResponse.json(quizAttempt)
  } catch (error) {
    console.error("Error saving quiz attempt:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}