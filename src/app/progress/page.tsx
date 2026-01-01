"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import AppLayout from "@/components/app-layout"

interface UserExam {
  id: string
  exam: {
    id: string
    title: string
    description?: string
    lessons: {
      _count: {
        topics: number
      }
    }[]
  }
  enrolledAt: string
  completedAt?: string
}

interface UserProgress {
  id: string
  topic: {
    id: string
    title: string
    lesson: {
      title: string
      exam: {
        id: string
        title: string
      }
    }
  }
  isCompleted: boolean
  completedAt?: string
  bestScore: number
  attempts: number
}

interface QuizAttempt {
  id: string
  topic: {
    id: string
    title: string
    lesson: {
      exam: {
        title: string
      }
    }
  }
  score: number
  completed: boolean
  startedAt: string
  completedAt?: string
}

interface MockTestAttempt {
  id: string
  exam: {
    id: string
    title: string
  }
  score: number
  completed: boolean
  timeSpent: number
  startedAt: string
  completedAt?: string
}

export default function ProgressPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [userExams, setUserExams] = useState<UserExam[]>([])
  const [userProgress, setUserProgress] = useState<UserProgress[]>([])
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([])
  const [mockTestAttempts, setMockTestAttempts] = useState<MockTestAttempt[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin")
    }
  }, [status, router])

  useEffect(() => {
    if (session?.user) {
      fetchUserData()
    }
  }, [session])

  const fetchUserData = async () => {
    try {
      const [examsRes, progressRes, quizzesRes, mockTestsRes] = await Promise.all([
        fetch("/api/user/exams", { cache: 'no-store' }),
        fetch("/api/user/progress", { cache: 'no-store' }),
        fetch("/api/user/quiz-attempts", { cache: 'no-store' }),
        fetch("/api/user/mock-test-attempts", { cache: 'no-store' })
      ])

      if (examsRes.ok) {
        const examsData = await examsRes.json()
        setUserExams(examsData)
      }

      if (progressRes.ok) {
        const progressData = await progressRes.json()
        setUserProgress(progressData)

      }

      if (quizzesRes.ok) {
        const quizzesData = await quizzesRes.json()
        setQuizAttempts(quizzesData)
      }

      if (mockTestsRes.ok) {
        const mockTestsData = await mockTestsRes.json()
        setMockTestAttempts(mockTestsData)
      }
    } catch (error) {
      setError("Failed to fetch user data")
    } finally {
      setLoading(false)
    }
  }

  const calculateOverallProgress = () => {
    if (userExams.length === 0) return 0

    // Calculate total topics across all enrolled exams
    const totalTopicsAllExams = userExams.reduce((sum, userExam) => {
      // Safely access _count just in case
      const examTopics = userExam.exam.lessons?.reduce((lessonSum, lesson) => lessonSum + (lesson._count?.topics || 0), 0) || 0
      return sum + examTopics
    }, 0)

    if (totalTopicsAllExams === 0) return 0

    // Calculate total completed topics
    const totalCompletedTopics = userProgress.filter(p => p.isCompleted).length

    return Math.round((totalCompletedTopics / totalTopicsAllExams) * 100)
  }

  const getExamProgress = (examId: string) => {
    const userExam = userExams.find(e => e.exam.id === examId)
    if (!userExam) return 0

    // Get total topics in this exam
    const totalExamTopics = userExam.exam.lessons?.reduce((sum, lesson) => sum + (lesson._count?.topics || 0), 0) || 0

    if (totalExamTopics === 0) return 0

    // Get number of completed topics for this exam
    const completedTopics = userProgress.filter(p => p.topic.lesson.exam.id === examId && p.isCompleted).length

    return Math.round((completedTopics / totalExamTopics) * 100)
  }

  const getAverageQuizScore = () => {
    if (quizAttempts.length === 0) return 0
    const completedQuizzes = quizAttempts.filter(q => q.completed)
    if (completedQuizzes.length === 0) return 0
    const totalScore = completedQuizzes.reduce((sum, q) => sum + q.score, 0)
    return Math.round(totalScore / completedQuizzes.length)
  }

  const getBestMockTestScore = () => {
    const completedTests = mockTestAttempts.filter(t => t.completed)
    if (completedTests.length === 0) return 0
    return Math.max(...completedTests.map(t => t.score))
  }

  if (status === "loading" || loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (!session) {
    return null
  }

  return (
    <AppLayout>
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">My Progress</h1>
              <p className="text-gray-600">Track your learning journey and performance</p>
            </div>
            <Button onClick={() => router.push("/dashboard")}>
              Back to Dashboard
            </Button>
          </div>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Overall Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{calculateOverallProgress()}%</div>
                <Progress value={calculateOverallProgress()} className="mt-2" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Enrolled Exams</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{userExams.length}</div>
                <p className="text-xs text-gray-600 mt-2">
                  {userExams.filter(e => e.completedAt).length} completed
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Average Quiz Score</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{getAverageQuizScore()}%</div>
                <p className="text-xs text-gray-600 mt-2">
                  {quizAttempts.filter(q => q.completed).length} attempts
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Best Mock Test</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{getBestMockTestScore()}%</div>
                <p className="text-xs text-gray-600 mt-2">
                  {mockTestAttempts.filter(t => t.completed).length} attempts
                </p>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="exams" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="exams">My Exams</TabsTrigger>
              <TabsTrigger value="topics">Topic Progress</TabsTrigger>
              <TabsTrigger value="quizzes">Quiz History</TabsTrigger>
              <TabsTrigger value="mocktests">Mock Tests</TabsTrigger>
            </TabsList>

            <TabsContent value="exams" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>My Enrolled Exams</CardTitle>
                  <CardDescription>
                    View your progress in each exam
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {userExams.length === 0 ? (
                    <p className="text-gray-500">You haven't enrolled in any exams yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {userExams.map((userExam) => (
                        <Card key={userExam.id} className="p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-medium">{userExam.exam.title}</h4>
                              <p className="text-sm text-gray-600">{userExam.exam.description}</p>
                              <p className="text-xs text-gray-500 mt-1">
                                Enrolled: {new Date(userExam.enrolledAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={userExam.completedAt ? "default" : "secondary"}>
                                {userExam.completedAt ? "Completed" : "In Progress"}
                              </Badge>
                            </div>
                          </div>
                          <div className="mt-4">
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-medium">Progress</span>
                              <span className="text-sm text-gray-600">{getExamProgress(userExam.exam.id)}%</span>
                            </div>
                            <Progress value={getExamProgress(userExam.exam.id)} />
                          </div>
                          <div className="mt-4">
                            <Button
                              size="sm"
                              onClick={() => router.push(`/exams/${userExam.exam.id}`)}
                            >
                              Continue Learning
                            </Button>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="topics" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Topic Progress</CardTitle>
                  <CardDescription>
                    Detailed progress for each topic
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {userProgress.length === 0 ? (
                    <p className="text-gray-500">No topic progress data available.</p>
                  ) : (
                    <div className="space-y-4">
                      {userProgress.map((progress) => (
                        <Card key={progress.id} className="p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-medium">{progress.topic.title}</h4>
                              <p className="text-sm text-gray-600">
                                {progress.topic.lesson.exam.title} - {progress.topic.lesson.title}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={progress.isCompleted ? "default" : "secondary"}>
                                {progress.isCompleted ? "Completed" : "In Progress"}
                              </Badge>
                            </div>
                          </div>
                          <div className="mt-4 grid grid-cols-3 gap-4">
                            <div>
                              <p className="text-sm font-medium">Best Score</p>
                              <p className="text-lg font-bold">{progress.bestScore}%</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium">Attempts</p>
                              <p className="text-lg font-bold">{progress.attempts}</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium">Status</p>
                              <p className="text-sm">
                                {progress.isCompleted
                                  ? `Completed on ${new Date(progress.completedAt!).toLocaleDateString()}`
                                  : "In Progress"
                                }
                              </p>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="quizzes" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Quiz History</CardTitle>
                  <CardDescription>
                    Your quiz attempts and scores
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {quizAttempts.length === 0 ? (
                    <p className="text-gray-500">No quiz attempts yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {quizAttempts.map((attempt) => (
                        <Card key={attempt.id} className="p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-medium">{attempt.topic.title}</h4>
                              <p className="text-sm text-gray-600">
                                {attempt.topic.lesson.exam.title}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">
                                Started: {new Date(attempt.startedAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={attempt.completed ? "default" : "secondary"}>
                                {attempt.completed ? "Completed" : "In Progress"}
                              </Badge>
                              <span className="text-sm font-medium">{attempt.score}%</span>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="mocktests" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Mock Test Attempts</CardTitle>
                  <CardDescription>
                    Your mock test performance
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {mockTestAttempts.length === 0 ? (
                    <p className="text-gray-500">No mock test attempts yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {mockTestAttempts.map((attempt) => (
                        <Card key={attempt.id} className="p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-medium">{attempt.exam.title}</h4>
                              <p className="text-sm text-gray-600">
                                Started: {new Date(attempt.startedAt).toLocaleDateString()}
                              </p>
                              {attempt.completed && (
                                <p className="text-xs text-gray-500 mt-1">
                                  Completed: {new Date(attempt.completedAt!).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={attempt.completed ? "default" : "secondary"}>
                                {attempt.completed ? "Completed" : "In Progress"}
                              </Badge>
                              <span className="text-sm font-medium">{attempt.score}%</span>
                            </div>
                          </div>
                          {attempt.completed && (
                            <div className="mt-4">
                              <p className="text-sm text-gray-600">
                                Time spent: {Math.floor(attempt.timeSpent / 60)}m {attempt.timeSpent % 60}s
                              </p>
                            </div>
                          )}
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </AppLayout>
  )
}