import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ topicId: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { topicId } = await params

    // Check if video exists for this topic
    const existingVideo = await db.video.findUnique({
      where: { topicId }
    })

    if (!existingVideo) {
      return NextResponse.json({ error: "Video not found for this topic" }, { status: 404 })
    }

    // Delete the video
    await db.video.delete({
      where: { topicId }
    })

    return NextResponse.json({ message: "Video removed successfully" })

  } catch (error) {
    console.error("Error removing video:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}