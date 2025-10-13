import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const format = searchParams.get("format") || "json"
    const type = searchParams.get("type") || "all"

    // Fetch user data
    const user = await db.user.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true
      }
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Fetch user's enrolled exams
    const userExams = await db.userExam.findMany({
      where: { userId: user.id },
      include: {
        exam: {
          select: {
            id: true,
            title: true,
            description: true,
            isActive: true,
            createdAt: true
          }
        }
      }
    })

    // Fetch user progress
    const userProgress = await db.userProgress.findMany({
      where: { userId: user.id },
      include: {
        topic: {
          select: {
            id: true,
            title: true,
            lesson: {
              select: {
                title: true,
                exam: {
                  select: {
                    title: true
                  }
                }
              }
            }
          }
        }
      }
    })

    // Fetch quiz attempts
    const quizAttempts = await db.quizAttempt.findMany({
      where: { userId: user.id },
      include: {
        topic: {
          select: {
            id: true,
            title: true,
            lesson: {
              select: {
                exam: {
                  select: {
                    title: true
                  }
                }
              }
            }
          }
        }
      }
    })

    // Fetch mock test attempts
    const mockTestAttempts = await db.mockTestAttempt.findMany({
      where: { userId: user.id },
      include: {
        exam: {
          select: {
            id: true,
            title: true
          }
        }
      }
    })

    // Prepare export data
    const exportData = {
      user,
      exportDate: new Date().toISOString(),
      summary: {
        totalExams: userExams.length,
        completedExams: userExams.filter(ue => ue.completedAt).length,
        totalTopics: userProgress.length,
        completedTopics: userProgress.filter(up => up.isCompleted).length,
        totalQuizAttempts: quizAttempts.length,
        completedQuizAttempts: quizAttempts.filter(qa => qa.completed).length,
        totalMockTestAttempts: mockTestAttempts.length,
        completedMockTestAttempts: mockTestAttempts.filter(mta => mta.completed).length,
        averageQuizScore: quizAttempts.filter(qa => qa.completed).length > 0 
          ? Math.round(quizAttempts.filter(qa => qa.completed).reduce((sum, qa) => sum + qa.score, 0) / quizAttempts.filter(qa => qa.completed).length)
          : 0,
        bestMockTestScore: mockTestAttempts.filter(mta => mta.completed).length > 0
          ? Math.max(...mockTestAttempts.filter(mta => mta.completed).map(mta => mta.score))
          : 0,
        totalStudyTime: mockTestAttempts.reduce((sum, mta) => sum + mta.timeSpent, 0)
      },
      ...(type === "all" || type === "exams" ? { exams: userExams } : {}),
      ...(type === "all" || type === "progress" ? { progress: userProgress } : {}),
      ...(type === "all" || type === "quizzes" ? { quizAttempts } : {}),
      ...(type === "all" || type === "mocktests" ? { mockTestAttempts } : {})
    }

    if (format === "csv") {
      // Generate CSV format
      const csvData = generateCSV(exportData, type)
      
      return new NextResponse(csvData, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="learning-data-${new Date().toISOString().split('T')[0]}.csv"`
        }
      })
    } else {
      // Default JSON format
      return new NextResponse(JSON.stringify(exportData, null, 2), {
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": `attachment; filename="learning-data-${new Date().toISOString().split('T')[0]}.json"`
        }
      })
    }
  } catch (error) {
    console.error("Error exporting data:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

function generateCSV(data: any, type: string): string {
  let csv = ""
  
  if (type === "all" || type === "progress") {
    csv += "User Progress Data\n"
    csv += "Topic,Lesson,Exam,Status,Best Score,Attempts,Completed At\n"
    
    data.progress?.forEach((progress: any) => {
      csv += `"${progress.topic.title}","${progress.topic.lesson.title}","${progress.topic.lesson.exam.title}","${progress.isCompleted ? 'Completed' : 'In Progress'}",${progress.bestScore},${progress.attempts},"${progress.completedAt || ''}"\n`
    })
    csv += "\n"
  }
  
  if (type === "all" || type === "quizzes") {
    csv += "Quiz Attempts Data\n"
    csv += "Topic,Exam,Score,Status,Started At,Completed At\n"
    
    data.quizAttempts?.forEach((attempt: any) => {
      csv += `"${attempt.topic.title}","${attempt.topic.lesson.exam.title}",${attempt.score},"${attempt.completed ? 'Completed' : 'In Progress'}","${attempt.startedAt}","${attempt.completedAt || ''}"\n`
    })
    csv += "\n"
  }
  
  if (type === "all" || type === "mocktests") {
    csv += "Mock Test Attempts Data\n"
    csv += "Exam,Score,Status,Time Spent (seconds),Started At,Completed At\n"
    
    data.mockTestAttempts?.forEach((attempt: any) => {
      csv += `"${attempt.exam.title}",${attempt.score},"${attempt.completed ? 'Completed' : 'In Progress'}",${attempt.timeSpent},"${attempt.startedAt}","${attempt.completedAt || ''}"\n`
    })
    csv += "\n"
  }
  
  if (type === "all") {
    csv += "Summary Data\n"
    csv += "Metric,Value\n"
    csv += `Total Exams,${data.summary.totalExams}\n`
    csv += `Completed Exams,${data.summary.completedExams}\n`
    csv += `Total Topics,${data.summary.totalTopics}\n`
    csv += `Completed Topics,${data.summary.completedTopics}\n`
    csv += `Total Quiz Attempts,${data.summary.totalQuizAttempts}\n`
    csv += `Completed Quiz Attempts,${data.summary.completedQuizAttempts}\n`
    csv += `Average Quiz Score,${data.summary.averageQuizScore}%\n`
    csv += `Best Mock Test Score,${data.summary.bestMockTestScore}%\n`
    csv += `Total Study Time (seconds),${data.summary.totalStudyTime}\n`
  }
  
  return csv
}