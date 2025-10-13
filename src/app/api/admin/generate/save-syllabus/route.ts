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

    const { examId, content } = await req.json()

    if (!examId || !content) {
      return NextResponse.json({ error: "Exam ID and content are required" }, { status: 400 })
    }

    // Create lessons and topics
    for (let lessonIndex = 0; lessonIndex < content.lessons.length; lessonIndex++) {
      const lesson = content.lessons[lessonIndex]
      
      const createdLesson = await db.lesson.create({
        data: {
          title: lesson.title,
          examId: examId,
          position: lessonIndex + 1
        }
      })

      // Create topics for this lesson
      for (let topicIndex = 0; topicIndex < lesson.topics.length; topicIndex++) {
        const topic = lesson.topics[topicIndex]
        
        await db.topic.create({
          data: {
            title: topic.title,
            lessonId: createdLesson.id,
            position: topicIndex + 1
          }
        })
      }
    }

    return NextResponse.json({ message: "Syllabus saved successfully" })

  } catch (error) {
    console.error("Error saving syllabus:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}