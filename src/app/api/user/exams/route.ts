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

    const userExams = await db.userExam.findMany({
      where: {
        userId: session.user?.id
      },
      include: {
        exam: true
      },
      orderBy: {
        enrolledAt: "desc"
      }
    })

    return NextResponse.json(userExams)
  } catch (error) {
    console.error("Error fetching user exams:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}