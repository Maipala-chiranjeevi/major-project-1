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

    const { topicId, flashcards } = await req.json()

    if (!topicId || !flashcards || !Array.isArray(flashcards)) {
      return NextResponse.json({ error: "Topic ID and flashcards array are required" }, { status: 400 })
    }

    // Check if topic exists
    const topic = await db.topic.findUnique({
      where: { id: topicId }
    })

    if (!topic) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 })
    }

    // Delete existing flashcards for this topic
    await db.flashcard.deleteMany({
      where: { topicId }
    })

    // Create new flashcards
    const createdFlashcards = await db.flashcard.createMany({
      data: flashcards.map((flashcard: any, index: number) => ({
        topicId,
        front: flashcard.front,
        back: flashcard.back,
        position: index + 1
      }))
    })

    return NextResponse.json({ 
      message: "Flashcards saved successfully",
      count: createdFlashcards.count
    })

  } catch (error) {
    console.error("Error saving flashcards:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}