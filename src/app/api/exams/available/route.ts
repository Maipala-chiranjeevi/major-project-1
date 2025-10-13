import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET() {
  try {
    const exams = await db.exam.findMany({
      where: {
        isActive: true
      },
      include: {
        _count: {
          select: {
            lessons: true,
            userExams: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    return NextResponse.json(exams)
  } catch (error) {
    console.error("Error fetching available exams:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}