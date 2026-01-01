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

    const { topicId, answers } = await req.json()

    if (!topicId || !answers) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Server-Side Validation: Fetch topic and MCQs
    const topic = await db.topic.findUnique({
      where: { id: topicId },
      include: { mcqs: true }
    })

    if (!topic) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 })
    }

    // Calculate score
    let correctAnswers = 0
    let totalQuestions = topic.mcqs.length

    if (totalQuestions === 0) {
      return NextResponse.json({ error: "No questions in this topic" }, { status: 400 })
    }

    // answers is expected to be a map: { [questionId]: answerIndex }
    // OR we support the legacy array format for backward compatibility if needed, 
    // BUT for security we should enforce map. 
    // Given the task, we are changing frontend too, so let's enforce map-like object.

    // Iterate over DB questions to ensure we grade what is real
    topic.mcqs.forEach(mcq => {
      // answers[mcq.id] should be the selected index
      const selectedAnswer = answers[mcq.id]
      if (selectedAnswer !== undefined && selectedAnswer === mcq.correctAnswer) {
        correctAnswers++
      }
    })

    const score = Math.round((correctAnswers / totalQuestions) * 100)
    const isCompleted = score >= 70

    // Use transaction to ensure consistency
    const result = await db.$transaction(async (tx) => {
      // 1. Create or Update Quiz Attempt
      const existingAttempt = await tx.quizAttempt.findUnique({
        where: {
          userId_topicId: {
            userId: session.user.id,
            topicId
          }
        }
      })

      let quizAttempt
      if (existingAttempt) {
        quizAttempt = await tx.quizAttempt.update({
          where: { id: existingAttempt.id },
          data: {
            score,
            answers: JSON.stringify(answers), // Store the map
            completed: true,
            completedAt: new Date()
          }
        })
      } else {
        quizAttempt = await tx.quizAttempt.create({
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

      // 2. Update or Create User Progress
      const existingProgress = await tx.userProgress.findUnique({
        where: {
          userId_topicId: {
            userId: session.user.id,
            topicId
          }
        }
      })

      if (existingProgress) {
        await tx.userProgress.update({
          where: { id: existingProgress.id },
          data: {
            isCompleted: existingProgress.isCompleted || isCompleted, // Keep completed if already done
            bestScore: Math.max(existingProgress.bestScore, score),
            attempts: existingProgress.attempts + 1,
            completedAt: isCompleted ? new Date() : existingProgress.completedAt
          }
        })
      } else {
        await tx.userProgress.create({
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

      return quizAttempt
    })

    return NextResponse.json({
      ...result,
      grade: {
        score,
        correctAnswers,
        totalQuestions,
        isCompleted,
        details: topic.mcqs.map(mcq => ({
          questionId: mcq.id,
          userAnswer: answers[mcq.id],
          correctAnswer: mcq.correctAnswer,
          isCorrect: answers[mcq.id] === mcq.correctAnswer
        }))
      }
    })

  } catch (error) {
    console.error("Error saving quiz attempt:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}