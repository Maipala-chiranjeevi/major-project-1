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

    const { examId, answers, score, timeSpent, completed, warnings = 0 } = await req.json()

    if (!examId || answers === undefined || score === undefined || timeSpent === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Check if exam exists
    const exam = await db.exam.findUnique({
      where: { id: examId }
    })

    if (!exam) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 })
    }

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

    return NextResponse.json(mockTestAttempt)
  } catch (error) {
    console.error("Error saving mock test attempt:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}