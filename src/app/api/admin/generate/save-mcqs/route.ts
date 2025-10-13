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

    const { topicId, mcqs } = await req.json()

    if (!topicId || !mcqs || !Array.isArray(mcqs)) {
      return NextResponse.json({ error: "Topic ID and MCQs array are required" }, { status: 400 })
    }

    // Check if topic exists
    const topic = await db.topic.findUnique({
      where: { id: topicId }
    })

    if (!topic) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 })
    }

    // Delete existing MCQs for this topic
    await db.mCQ.deleteMany({
      where: { topicId }
    })

    // Create new MCQs
    const createdMCQs = await db.mCQ.createMany({
      data: mcqs.map((mcq: any) => ({
        topicId,
        question: mcq.question,
        options: JSON.stringify(mcq.options),
        correctAnswer: mcq.correctAnswer,
        explanation: mcq.explanation || null,
        difficulty: mcq.difficulty || 1
      }))
    })

    return NextResponse.json({ 
      message: "MCQs saved successfully",
      count: createdMCQs.count
    })

  } catch (error) {
    console.error("Error saving MCQs:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}