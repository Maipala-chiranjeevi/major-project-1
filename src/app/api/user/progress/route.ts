import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userProgress = await db.userProgress.findMany({
      where: {
        userId: session.user?.id
      },
      include: {
        topic: {
          include: {
            lesson: {
              include: {
                exam: true
              }
            }
          }
        }
      },
      orderBy: {
        topic: {
          lesson: {
            position: "asc"
          }
        }
      }
    })

    return NextResponse.json(userProgress)
  } catch (error) {
    console.error("Error fetching user progress:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}