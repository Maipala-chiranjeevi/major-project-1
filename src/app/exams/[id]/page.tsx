"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter, useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge" // Added Badge import
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs" // Added Tabs imports

interface Topic {
  id: string
  title: string
  position: number // Added position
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
  _count: { // Added _count
    flashcards: number
    mcqs: number
  }
  userProgress?: {
    isCompleted: boolean
    bestScore: number
    attempts: number
  }
}

interface Lesson {
  id: string
  title: string
  position: number // Added position
  topics: Topic[]
}

interface Exam {
  id: string
  title: string
  description?: string
  isActive: boolean // Added isActive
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

  // Implement re-fetch on window focus to update progress when returning from a topic page
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && session?.user && examId) {
        fetchExam();
      }
    };

    window.addEventListener('focus', handleVisibilityChange);

    return () => {
      window.removeEventListener('focus', handleVisibilityChange);
    };
  }, [session, examId]);


  const fetchExam = async () => {
    try {
      if (!exam) setLoading(true);

      const response = await fetch(`/api/exams/${examId}`, { cache: 'no-store' })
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
    // Use the server-provided count of topics
    const allTopics = exam.lessons.reduce((acc, lesson) => {
      // Access _count for total topics using a safer way if topics array is partial
      // But here we need to rely on the lesson structure. 
      // The API returns lessons with topics, and each topic has _count. 
      // Wait, _count is on the TOPIC? No, _count usually gives relations count.
      // Let's check the API response structure in route.ts:
      // topic includes _count: { flashcards, mcqs }. 
      // Lesson does NOT seem to include _count of topics in the Exam API.
      // We need to fix the API or rely on the topics array length if it returns ALL topics.
      // The Exam API currently returns ALL topics ordered by position.
      // So topics.length IS correct for the denominator.
      // The issue is likely the numerator (completed topics).
      return acc + lesson.topics.length
    }, 0)

    if (allTopics === 0) return 0

    const completedTopics = exam.lessons.reduce((acc, lesson) => {
      return acc + lesson.topics.filter(topic => topic.userProgress?.isCompleted).length
    }, 0)

    return Math.round((completedTopics / allTopics) * 100)
  }

  const getTotalTopics = () => {
    if (!exam) return 0
    return exam.lessons.reduce((acc, lesson) => acc + lesson.topics.length, 0)
  }

  const getCompletedTopics = () => {
    if (!exam) return 0
    return exam.lessons.reduce((acc, lesson) => {
      return acc + lesson.topics.filter(topic => topic.userProgress?.isCompleted).length
    }, 0)
  }

  // FIX: Bypass the completion requirement by only checking if topics exist
  const canTakeMockTest = (bypass: boolean = false) => {
    if (!exam) return false
    const allTopics = getTotalTopics()
    if (allTopics === 0) return false

    if (bypass) return true; // CRITICAL BYPASS FOR TESTING

    const completedTopics = getCompletedTopics()
    return completedTopics === allTopics
  }

  // Helper function to handle Mock Test Button logic and display
  const renderMockTestContent = () => {
    const isReady = canTakeMockTest();
    const isBypassed = canTakeMockTest(true); // Always true if topics exist
    const currentProgress = calculateProgress();

    if (isReady) {
      return (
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
      );
    } else {
      return (
        <div className="space-y-4">
          {/* Alert to confirm bypass is active */}
          <Alert variant="default">
            <AlertTitle>Mock Test Bypass Active</AlertTitle>
            <AlertDescription>
              The mock test button is enabled for testing purposes, regardless of progress.
            </AlertDescription>
          </Alert>

          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <h4 className="font-medium text-yellow-800">Mock Test Available for Testing</h4>
            <p className="text-sm text-yellow-600">
              Complete all topics to officially unlock. Current progress: {currentProgress}%
            </p>
          </div>
          <Progress value={currentProgress} />

          {/* Button is enabled due to bypass, disabled only if total topics is 0 */}
          <Button
            onClick={() => router.push(`/exams/${examId}/mock-test`)}
            disabled={!isBypassed}
          >
            Start Mock Test (Bypass)
          </Button>
        </div>
      );
    }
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

  const allTopicsCount = getTotalTopics();
  const completedTopicsCount = getCompletedTopics();
  const currentProgress = calculateProgress();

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
            {/* Removed redundant "Take Mock Test" button from header */}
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
              <span className="text-sm text-gray-600">
                {currentProgress}% ({completedTopicsCount} / {allTopicsCount} topics)
              </span>
            </div>
            <Progress value={currentProgress} />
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
                {renderMockTestContent()}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
