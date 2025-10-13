import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET() {
  try {
    const topics = await db.topic.findMany({
      include: {
        lesson: {
          include: {
            exam: {
              select: {
                title: true
              }
            }
          }
        },
        summary: {
          select: {
            id: true
          }
        },
        video: {
          select: {
            id: true
          }
        },
        _count: {
          select: {
            flashcards: true,
            mcqs: true
          }
        }
      },
      orderBy: {
        position: 'asc'
      }
    })

    return NextResponse.json(topics)
  } catch (error) {
    console.error("Error fetching topics:", error)
    return NextResponse.json(
      { error: "Failed to fetch topics" },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const { title, lessonId, position } = await req.json()

    if (!title || !lessonId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Check if lesson exists
    const lesson = await db.lesson.findUnique({
      where: { id: lessonId }
    })

    if (!lesson) {
      return NextResponse.json(
        { error: "Lesson not found" },
        { status: 404 }
      )
    }

    const topic = await db.topic.create({
      data: {
        title,
        lessonId,
        position: position || 0
      },
      include: {
        lesson: {
          include: {
            exam: {
              select: {
                title: true
              }
            }
          }
        },
        summary: {
          select: {
            id: true
          }
        },
        video: {
          select: {
            id: true
          }
        },
        _count: {
          select: {
            flashcards: true,
            mcqs: true
          }
        }
      }
    })

    return NextResponse.json(topic)
  } catch (error) {
    console.error("Error creating topic:", error)
    return NextResponse.json(
      { error: "Failed to create topic" },
      { status: 500 }
    )
  }
}