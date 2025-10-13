"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { ResponsiveCard, ResponsiveGrid, StatCard } from "@/components/responsive-cards"
import {
  LayoutDashboard,
  BookOpen,
  Target,
  BarChart3,
  Settings,
  LogOut,
  Shield,
  Users,
  TrendingUp,
  Clock,
  Award,
  Activity
} from "lucide-react"
import AppLayout from "@/components/app-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"
import { ResponsiveContainer as ResponsiveGridContainer } from "@/components/responsive-container"

interface UserExam {
  id: string
  exam: {
    id: string
    title: string
    description?: string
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

const chartConfig = {
  progress: {
    label: "Progress",
    color: "hsl(var(--chart-1))",
  },
  score: {
    label: "Score",
    color: "hsl(var(--chart-2))",
  },
  attempts: {
    label: "Attempts",
    color: "hsl(var(--chart-3))",
  },
}

export default function Dashboard() {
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
        fetch("/api/user/exams"),
        fetch("/api/user/progress"),
        fetch("/api/user/quiz-attempts"),
        fetch("/api/user/mock-test-attempts")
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

  // Calculate statistics
  const calculateOverallProgress = () => {
    if (userProgress.length === 0) return 0
    const completedTopics = userProgress.filter(p => p.isCompleted).length
    return Math.round((completedTopics / userProgress.length) * 100)
  }

  const getAverageQuizScore = () => {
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

  const getTotalStudyTime = () => {
    const totalTime = mockTestAttempts.reduce((sum, test) => sum + test.timeSpent, 0)
    return Math.floor(totalTime / 3600) // Convert to hours
  }

  // Generate chart data
  const getProgressData = () => {
    const examProgress = userExams.map(exam => {
      const examTopics = userProgress.filter(p => p.topic.lesson.exam.id === exam.exam.id)
      const completedTopics = examTopics.filter(p => p.isCompleted).length
      const progress = examTopics.length > 0 ? Math.round((completedTopics / examTopics.length) * 100) : 0
      return {
        name: exam.exam.title,
        progress,
        completed: completedTopics,
        total: examTopics.length
      }
    })
    return examProgress
  }

  const getScoreTrendData = () => {
    const sortedQuizzes = [...quizAttempts]
      .filter(q => q.completed)
      .sort((a, b) => new Date(a.completedAt!).getTime() - new Date(b.completedAt!).getTime())
    
    return sortedQuizzes.slice(-10).map((quiz, index) => ({
      name: `Quiz ${index + 1}`,
      score: quiz.score,
      date: new Date(quiz.completedAt!).toLocaleDateString()
    }))
  }

  const getTopicDistributionData = () => {
    const completedTopics = userProgress.filter(p => p.isCompleted)
    const inProgressTopics = userProgress.filter(p => !p.isCompleted)
    
    return [
      { name: "Completed", value: completedTopics.length, color: "#22c55e" },
      { name: "In Progress", value: inProgressTopics.length, color: "#f59e0b" },
      { name: "Not Started", value: Math.max(0, userProgress.length - completedTopics.length - inProgressTopics.length), color: "#ef4444" }
    ]
  }

  // Show loading state while checking authentication
  if (status === "loading" || loading) {
    return (
      <AppLayout>
        <div className="min-h-screen flex items-center justify-center">Loading...</div>
      </AppLayout>
    )
  }

  // If user is not authenticated, don't render anything (redirect will happen)
  if (status === "unauthenticated" || !session) {
    return null
  }

  console.log("Dashboard rendered for user:", session.user?.email, "with role:", session.user?.role)

  const dashboardItems = [
    {
      title: "My Exams",
      description: "View and manage your registered exams",
      icon: BookOpen,
      href: "/exams",
      color: "text-blue-600"
    },
    {
      title: "Progress",
      description: "View your learning progress",
      icon: BarChart3,
      href: "/progress",
      color: "text-green-600"
    }
  ]

  const adminItems = [
    {
      title: "Admin Panel",
      description: "Manage exams, lessons, and topics",
      icon: Shield,
      href: "/admin",
      color: "text-purple-600"
    }
  ]

  const allItems = session.user?.role === "ADMIN" 
    ? [...adminItems, ...dashboardItems] 
    : dashboardItems

  return (
    <AppLayout>
      <div className="container mx-auto px-4 py-4 sm:py-6 lg:py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 sm:mb-8 gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 truncate">Dashboard</h1>
            <p className="text-gray-600 mt-1 truncate">Welcome back, {session.user?.name}!</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-sm text-gray-500">Role:</span>
              <span className={`text-sm font-medium ${
                session.user?.role === "ADMIN" ? "text-purple-600" : "text-blue-600"
              }`}>
                {session.user?.role}
              </span>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              console.log("Signing out...")
              window.location.href = "/api/auth/signout"
            }}
            className="w-full sm:w-auto flex-shrink-0"
          >
            Sign Out
          </Button>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Stats Overview */}
        <div className="mb-8">
          <ResponsiveGrid 
            cols={{ default: 1, sm: 2, lg: 4 }}
            gap={{ default: 4, sm: 6 }}
          >
            <StatCard
              title="Total Exams"
              value={userExams.length.toString()}
              description="Enrolled exams"
              icon={<BookOpen className="h-4 w-4" />}
            />
            <StatCard
              title="Completed Topics"
              value={userProgress.filter(p => p.isCompleted).length.toString()}
              description="Topics finished"
              icon={<Target className="h-4 w-4" />}
            />
            <StatCard
              title="Quiz Attempts"
              value={quizAttempts.filter(q => q.completed).length.toString()}
              description="Total attempts"
              icon={<BarChart3 className="h-4 w-4" />}
            />
            <StatCard
              title="Average Score"
              value={`${getAverageQuizScore()}%`}
              description="Across all quizzes"
              icon={<TrendingUp className="h-4 w-4" />}
            />
          </ResponsiveGrid>
        </div>

        {/* Charts Section */}
        <div className="mb-8">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6">Learning Analytics</h2>
          <ResponsiveGrid 
            cols={{ default: 1, lg: 2 }}
            gap={{ default: 4, sm: 6 }}
          >
            {/* Progress by Exam Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Progress by Exam</CardTitle>
                <CardDescription className="text-sm">Your completion progress across different exams</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[250px] sm:h-[300px]">
                  <BarChart data={getProgressData()}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" fontSize={12} />
                    <YAxis fontSize={12} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="progress" fill="var(--color-progress)" />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>

            {/* Score Trend Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Quiz Score Trend</CardTitle>
                <CardDescription className="text-sm">Your performance over recent quiz attempts</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[250px] sm:h-[300px]">
                  <LineChart data={getScoreTrendData()}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" fontSize={12} />
                    <YAxis fontSize={12} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line type="monotone" dataKey="score" stroke="var(--color-score)" strokeWidth={2} />
                  </LineChart>
                </ChartContainer>
              </CardContent>
            </Card>

            {/* Topic Distribution Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Topic Distribution</CardTitle>
                <CardDescription className="text-sm">Overview of your topic completion status</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[250px] sm:h-[300px]">
                  <PieChart>
                    <Pie
                      data={getTopicDistributionData()}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={60}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {getTopicDistributionData().map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <ChartTooltip content={<ChartTooltipContent />} />
                  </PieChart>
                </ChartContainer>
              </CardContent>
            </Card>

            {/* Study Stats */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Study Statistics</CardTitle>
                <CardDescription className="text-sm">Your learning activity overview</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium">Study Time</span>
                    </div>
                    <span className="text-base sm:text-lg font-bold">{getTotalStudyTime()}h</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium">Best Score</span>
                    </div>
                    <span className="text-base sm:text-lg font-bold">{getBestMockTestScore()}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-purple-600" />
                      <span className="text-sm font-medium">Overall Progress</span>
                    </div>
                    <span className="text-base sm:text-lg font-bold">{calculateOverallProgress()}%</span>
                  </div>
                  <div className="mt-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium">Completion Rate</span>
                      <span className="text-sm text-gray-600">{calculateOverallProgress()}%</span>
                    </div>
                    <Progress value={calculateOverallProgress()} className="h-2" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </ResponsiveGrid>
        </div>

        {/* Main Cards */}
        <ResponsiveGrid 
          cols={{ default: 1, sm: 2, lg: 3 }}
          gap={{ default: 4, sm: 6 }}
        >
          {allItems.map((item) => {
            const Icon = item.icon
            return (
              <ResponsiveCard
                key={item.href}
                title={item.title}
                description={item.description}
                onClick={() => router.push(item.href)}
                hoverable={true}
                className="h-full"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Icon className={`h-6 w-6 ${item.color}`} />
                    <div>
                      <p className="text-sm text-gray-600">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <div className="text-gray-400">
                    <LayoutDashboard className="h-5 w-5" />
                  </div>
                </div>
              </ResponsiveCard>
            )
          })}
        </ResponsiveGrid>

        {/* Quick Actions */}
        <div className="mt-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <ResponsiveGrid 
            cols={{ default: 2, sm: 3, md: 4 }}
            gap={{ default: 3, sm: 4 }}
          >
            <Button
              variant="outline"
              className="h-auto p-4 flex flex-col items-center gap-2"
              onClick={() => router.push("/exams")}
            >
              <BookOpen className="h-6 w-6" />
              <span className="text-sm">Browse Exams</span>
            </Button>
            <Button
              variant="outline"
              className="h-auto p-4 flex flex-col items-center gap-2"
              onClick={() => router.push("/progress")}
            >
              <BarChart3 className="h-6 w-6" />
              <span className="text-sm">View Progress</span>
            </Button>
            {session.user?.role === "ADMIN" && (
              <Button
                variant="outline"
                className="h-auto p-4 flex flex-col items-center gap-2"
                onClick={() => router.push("/admin")}
              >
                <Shield className="h-6 w-6" />
                <span className="text-sm">Admin Panel</span>
              </Button>
            )}
            <Button
              variant="outline"
              className="h-auto p-4 flex flex-col items-center gap-2"
              onClick={() => router.push("/settings")}
            >
              <Settings className="h-6 w-6" />
              <span className="text-sm">Settings</span>
            </Button>
          </ResponsiveGrid>
        </div>
      </div>
    </AppLayout>
  )
}