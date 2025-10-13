import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { examId } = await req.json()

    if (!examId) {
      return NextResponse.json({ error: "Exam ID is required" }, { status: 400 })
    }

    // Check if exam exists and is active
    const exam = await db.exam.findUnique({
      where: { id: examId }
    })

    if (!exam) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 })
    }

    if (!exam.isActive) {
      return NextResponse.json({ error: "Exam is not active" }, { status: 400 })
    }

    // Check if user is already enrolled
    const existingEnrollment = await db.userExam.findUnique({
      where: {
        userId_examId: {
          userId: session.user.id,
          examId
        }
      }
    })

    if (existingEnrollment) {
      return NextResponse.json({ error: "Already enrolled in this exam" }, { status: 400 })
    }

    // Enroll user in exam
    const userExam = await db.userExam.create({
      data: {
        userId: session.user.id,
        examId
      }
    })

    return NextResponse.json(userExam)
  } catch (error) {
    console.error("Error enrolling in exam:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}