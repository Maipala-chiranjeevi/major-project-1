import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // FIX: Pass the request object to getServerSession
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: examId } = await params;

    const exam = await db.exam.findUnique({
      where: { id: examId },
      include: {
        lessons: {
          include: {
            topics: {
              include: {
                video: true,
                summary: true,
                userProgress: {
                  where: {
                    userId: session.user?.id,
                  },
                },
                _count: {
                  select: {
                    flashcards: true,
                    mcqs: true,
                  },
                },
              },
              orderBy: {
                position: "asc",
              },
            },
          },
          orderBy: {
            position: "asc",
          },
        },
      },
    });

    if (!exam) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 });
    }

    // Flatten userProgress array to single object for frontend compatibility
    const examWithProgress = {
      ...exam,
      lessons: exam.lessons.map(lesson => ({
        ...lesson,
        topics: lesson.topics.map(topic => ({
          ...topic,
          userProgress: topic.userProgress.length > 0 ? topic.userProgress[0] : null
        }))
      }))
    }

    return NextResponse.json(examWithProgress);
  } catch (error) {
    console.error("Error fetching exam:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}