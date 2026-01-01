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

    const mockTestAttempts = await db.mockTestAttempt.findMany({
      where: {
        userId: session.user?.id
      },
      include: {
        exam: true
      },
      orderBy: {
        startedAt: "desc"
      }
    })

    return NextResponse.json(mockTestAttempts)
  } catch (error) {
    console.error("Error fetching mock test attempts:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { examId, answers, timeSpent, completed, warnings = 0 } = await req.json()

    if (!examId || !answers || timeSpent === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Check if exam exists
    const exam = await db.exam.findUnique({
      where: { id: examId }
    })

    if (!exam) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 })
    }

    // Server-Side Calculation
    // answers is expected to be { [questionId]: selectedIndex }
    const questionIds = Object.keys(answers)

    if (questionIds.length === 0) {
      // Handle empty answers if allowed, or treat as 0 score
    }

    // Fetch the actual questions to verify answers
    const questions = await db.mCQ.findMany({
      where: {
        id: { in: questionIds }
      }
    })

    let correctAnswers = 0
    // We base the score on the questions fetched. 
    // Secure approach: only count questions that actually exist in DB.
    questions.forEach(q => {
      const selected = answers[q.id]
      if (selected !== undefined && selected === q.correctAnswer) {
        correctAnswers++
      }
    })

    // Calculate score based on total questions attempted OR total questions in mock test?
    // Usually it's based on the questions provided.
    // However, since mock tests can have random questions, we need to know the 'total' questions presented.
    // For now, we trust the count of questions the user claims to have attempted (keys in answers),
    // OR strictly, we should count 'valid' questions found. 
    // Let's assume the questionIds passed are the ones presented.
    const totalQuestions = questionIds.length > 0 ? questionIds.length : 1
    const score = Math.round((correctAnswers / totalQuestions) * 100)

    // Create mock test attempt
    const mockTestAttempt = await db.mockTestAttempt.create({
      data: {
        userId: session.user.id,
        examId,
        score,
        answers: JSON.stringify(answers),
        timeSpent,
        completed: completed ?? false,
        completedAt: completed ? new Date() : null
      }
    })

    return NextResponse.json({
      ...mockTestAttempt,
      grade: {
        score,
        correctAnswers,
        totalQuestions
      }
    })
  } catch (error) {
    console.error("Error saving mock test attempt:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}