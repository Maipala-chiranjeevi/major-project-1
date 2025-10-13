"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter, useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface Lesson {
  id: string
  title: string
  position: number
  topics: Topic[]
}

interface Topic {
  id: string
  title: string
  position: number
  video?: {
    id: string
    videoId: string
    title: string
    description?: string
    thumbnail?: string
    duration?: number
  }
  summary?: {
    id: string
    content: string
  }
  _count: {
    flashcards: number
    mcqs: number
  }
  userProgress?: {
    id: string
    isCompleted: boolean
    bestScore: number
    attempts: number
  }
}

interface Exam {
  id: string
  title: string
  description?: string
  isActive: boolean
  lessons: Lesson[]
}

export default function ExamPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const examId = params.id as string
  
  const [exam, setExam] = useState<Exam | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin")
    }
  }, [status, router])

  useEffect(() => {
    if (session?.user && examId) {
      fetchExam()
    }
  }, [session, examId])

  const fetchExam = async () => {
    try {
      const response = await fetch(`/api/exams/${examId}`)
      if (response.ok) {
        const data = await response.json()
        setExam(data)
      } else {
        setError("Failed to fetch exam")
      }
    } catch (error) {
      setError("An error occurred while fetching exam")
    } finally {
      setLoading(false)
    }
  }

  const calculateProgress = () => {
    if (!exam) return 0
    const allTopics = exam.lessons.reduce((acc, lesson) => acc + lesson.topics.length, 0)
    if (allTopics === 0) return 0
    
    const completedTopics = exam.lessons.reduce((acc, lesson) => {
      return acc + lesson.topics.filter(topic => topic.userProgress?.isCompleted).length
    }, 0)
    
    return Math.round((completedTopics / allTopics) * 100)
  }

  const canTakeMockTest = () => {
    if (!exam) return false
    const allTopics = exam.lessons.reduce((acc, lesson) => acc + lesson.topics.length, 0)
    if (allTopics === 0) return false
    
    const completedTopics = exam.lessons.reduce((acc, lesson) => {
      return acc + lesson.topics.filter(topic => topic.userProgress?.isCompleted).length
    }, 0)
    
    return completedTopics === allTopics
  }

  if (status === "loading" || loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (!session) {
    return null
  }

  if (!exam) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Exam not found</h1>
          <Button onClick={() => router.push("/exams")}>
            Back to Exams
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{exam.title}</h1>
            <p className="text-gray-600">{exam.description}</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => router.push("/exams")}>
              Back to Exams
            </Button>
            {canTakeMockTest() && (
              <Button onClick={() => router.push(`/exams/${examId}/mock-test`)}>
                Take Mock Test
              </Button>
            )}
          </div>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Progress Overview */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Overall Progress</CardTitle>
            <CardDescription>
              Your progress through this exam
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium">Completion</span>
              <span className="text-sm text-gray-600">{calculateProgress()}%</span>
            </div>
            <Progress value={calculateProgress()} />
            {canTakeMockTest() && (
              <div className="mt-4">
                <Badge variant="default">Ready for Mock Test</Badge>
              </div>
            )}
          </CardContent>
        </Card>

        <Tabs defaultValue="lessons" className="w-full">
          <TabsList>
            <TabsTrigger value="lessons">Lessons & Topics</TabsTrigger>
            <TabsTrigger value="mock-test">Mock Test</TabsTrigger>
          </TabsList>

          <TabsContent value="lessons" className="space-y-6">
            {exam.lessons.map((lesson, lessonIndex) => (
              <Card key={lesson.id}>
                <CardHeader>
                  <CardTitle>Lesson {lessonIndex + 1}: {lesson.title}</CardTitle>
                  <CardDescription>
                    {lesson.topics.length} topics
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {lesson.topics.map((topic, topicIndex) => (
                      <Card key={topic.id} className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h4 className="font-medium">{topic.title}</h4>
                              {topic.userProgress?.isCompleted && (
                                <Badge variant="default">Completed</Badge>
                              )}
                            </div>
                            <div className="flex gap-4 text-sm text-gray-600">
                              <span>📹 {topic.video ? "Video" : "No video"}</span>
                              <span>📝 {topic.summary ? "Summary" : "No summary"}</span>
                              <span>🃏 {topic._count.flashcards} flashcards</span>
                              <span>❓ {topic._count.mcqs} MCQs</span>
                            </div>
                            {topic.userProgress && (
                              <div className="mt-2 text-sm">
                                <span className="text-gray-600">
                                  Best Score: {topic.userProgress.bestScore}% ({topic.userProgress.attempts} attempts)
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => router.push(`/topics/${topic.id}`)}
                            >
                              {topic.userProgress?.isCompleted ? "Review" : "Start"}
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="mock-test" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Mock Test</CardTitle>
                <CardDescription>
                  Take a comprehensive mock test with questions from all topics
                </CardDescription>
              </CardHeader>
              <CardContent>
                {canTakeMockTest() ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <h4 className="font-medium text-green-800">Ready for Mock Test</h4>
                      <p className="text-sm text-green-600">
                        You have completed all topics and can now take the mock test.
                      </p>
                    </div>
                    <Button onClick={() => router.push(`/exams/${examId}/mock-test`)}>
                      Start Mock Test
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <h4 className="font-medium text-yellow-800">Complete All Topics First</h4>
                      <p className="text-sm text-yellow-600">
                        You need to complete all topics before taking the mock test.
                        Current progress: {calculateProgress()}%
                      </p>
                    </div>
                    <Progress value={calculateProgress()} />
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}