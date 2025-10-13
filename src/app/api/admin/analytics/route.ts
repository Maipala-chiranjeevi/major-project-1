import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET() {
  try {
    // Get basic counts
    const [
      totalUsers,
      totalAdmins,
      totalExams,
      totalLessons,
      totalTopics,
      totalQuizAttempts,
      totalMockTestAttempts
    ] = await Promise.all([
      db.user.count(),
      db.user.count({ where: { role: 'ADMIN' } }),
      db.exam.count(),
      db.lesson.count(),
      db.topic.count(),
      db.quizAttempt.count(),
      db.mockTestAttempt.count()
    ])

    // Get recent activity (simplified for demo)
    const recentActivity = await db.quizAttempt.findMany({
      take: 10,
      orderBy: {
        startedAt: 'desc'
      },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        },
        topic: {
          select: {
            title: true
          }
        }
      }
    }).then(attempts => attempts.map(attempt => ({
      id: attempt.id,
      type: 'Quiz Attempt',
      description: `${attempt.user.name || attempt.user.email} attempted quiz: ${attempt.topic.title}`,
      timestamp: attempt.startedAt.toISOString()
    })))

    // Get user progress data
    const userProgress = await db.userProgress.findMany({
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    }).then(progress => {
      const userStats = new Map()
      
      progress.forEach(p => {
        if (!userStats.has(p.userId)) {
          userStats.set(p.userId, {
            name: p.user.name || p.user.email,
            completedTopics: 0,
            totalTopics: 0,
            totalScore: 0,
            scoreCount: 0
          })
        }
        
        const stats = userStats.get(p.userId)
        stats.totalTopics++
        if (p.isCompleted) {
          stats.completedTopics++
        }
        if (p.bestScore > 0) {
          stats.totalScore += p.bestScore
          stats.scoreCount++
        }
      })
      
      return Array.from(userStats.values()).map(stats => ({
        name: stats.name,
        completedTopics: stats.completedTopics,
        totalTopics: stats.totalTopics,
        averageScore: stats.scoreCount > 0 ? Math.round(stats.totalScore / stats.scoreCount) : 0
      })).slice(0, 10)
    })

    // Get exam stats
    const examStats = await db.exam.findMany({
      include: {
        _count: {
          select: {
            userExams: true,
            mockTestAttempts: true
          }
        },
        mockTestAttempts: {
          select: {
            score: true
          }
        }
      }
    }).then(exams => exams.map(exam => {
      const avgScore = exam.mockTestAttempts.length > 0 
        ? Math.round(exam.mockTestAttempts.reduce((sum, attempt) => sum + attempt.score, 0) / exam.mockTestAttempts.length)
        : 0
      
      return {
        name: exam.title,
        enrolledUsers: exam._count.userExams,
        completedUsers: exam._count.mockTestAttempts,
        averageScore: avgScore
      }
    }))

    const analytics = {
      totalUsers,
      totalAdmins,
      totalExams,
      totalLessons,
      totalTopics,
      totalQuizAttempts,
      totalMockTestAttempts,
      recentActivity,
      userProgress,
      examStats
    }

    return NextResponse.json(analytics)
  } catch (error) {
    console.error("Error fetching analytics:", error)
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    )
  }
}