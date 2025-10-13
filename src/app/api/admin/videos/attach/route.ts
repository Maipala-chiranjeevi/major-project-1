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

    const { topicId, video } = await req.json()

    if (!topicId || !video) {
      return NextResponse.json({ error: "Topic ID and video data are required" }, { status: 400 })
    }

    // Check if topic exists
    const topic = await db.topic.findUnique({
      where: { id: topicId }
    })

    if (!topic) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 })
    }

    // Check if video already exists for this topic
    const existingVideo = await db.video.findUnique({
      where: { topicId }
    })

    if (existingVideo) {
      // Update existing video
      const updatedVideo = await db.video.update({
        where: { topicId },
        data: {
          videoId: video.videoId,
          title: video.title,
          description: video.description,
          thumbnail: video.thumbnail,
          duration: video.duration
        }
      })

      return NextResponse.json(updatedVideo)
    } else {
      // Create new video
      const newVideo = await db.video.create({
        data: {
          topicId,
          videoId: video.videoId,
          title: video.title,
          description: video.description,
          thumbnail: video.thumbnail,
          duration: video.duration
        }
      })

      return NextResponse.json(newVideo)
    }

  } catch (error) {
    console.error("Error attaching video:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}