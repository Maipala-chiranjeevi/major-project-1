import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET() {
  try {
    const lessons = await db.lesson.findMany({
      include: {
        exam: {
          select: {
            title: true
          }
        },
        _count: {
          select: {
            topics: true
          }
        }
      },
      orderBy: {
        position: 'asc'
      }
    })

    return NextResponse.json(lessons)
  } catch (error) {
    console.error("Error fetching lessons:", error)
    return NextResponse.json(
      { error: "Failed to fetch lessons" },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const { title, examId, position } = await req.json()

    if (!title || !examId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Check if exam exists
    const exam = await db.exam.findUnique({
      where: { id: examId }
    })

    if (!exam) {
      return NextResponse.json(
        { error: "Exam not found" },
        { status: 404 }
      )
    }

    const lesson = await db.lesson.create({
      data: {
        title,
        examId,
        position: position || 0
      },
      include: {
        exam: {
          select: {
            title: true
          }
        },
        _count: {
          select: {
            topics: true
          }
        }
      }
    })

    return NextResponse.json(lesson)
  } catch (error) {
    console.error("Error creating lesson:", error)
    return NextResponse.json(
      { error: "Failed to create lesson" },
      { status: 500 }
    )
  }
}