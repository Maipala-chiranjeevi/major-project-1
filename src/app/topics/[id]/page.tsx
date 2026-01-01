"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter, useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"

interface Topic {
  id: string
  title: string
  lesson: {
    title: string
    exam: {
      id: string
      title: string
    }
  }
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
  flashcards: Array<{
    id: string
    front: string
    back: string
    position: number
  }>
  mcqs: Array<{
    id: string
    question: string
    options: string[]
    correctAnswer: number
    explanation?: string
    difficulty: number
  }>
  userProgress?: {
    id: string
    isCompleted: boolean
    bestScore: number
    attempts: number
  }
}

export default function TopicPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const topicId = params.id as string

  const [topic, setTopic] = useState<Topic | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [currentFlashcardIndex, setCurrentFlashcardIndex] = useState(0)
  const [showFlashcardBack, setShowFlashcardBack] = useState(false)
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const [quizSubmitted, setQuizSubmitted] = useState(false)
  const [quizScore, setQuizScore] = useState(0)

  useEffect(() => {
    // Redirect if unauthenticated or not an admin
    if (status === "unauthenticated") {
      router.push("/auth/signin")
    }
  }, [status, router])

  useEffect(() => {
    if (session?.user && topicId) {
      fetchTopic()
    }
  }, [session, topicId])

  const fetchTopic = async () => {
    try {
      const response = await fetch(`/api/topics/${topicId}`, { cache: 'no-store' })
      if (response.ok) {
        const data = await response.json()
        setTopic(data)
        // Do not reset answers here as it clears state during re-fetch after submission
        // setQuizAnswers({})
      } else {
        setError("Failed to fetch topic")
      }
    } catch (error) {
      setError("An error occurred while fetching topic")
    } finally {
      setLoading(false)
    }
  }

  const handleQuizAnswer = (questionId: string, answerIndex: number) => {
    setQuizAnswers(prev => ({
      ...prev,
      [questionId]: answerIndex
    }))
  }

  const submitQuiz = async () => {
    if (!topic) return

    let correctAnswers = 0
    topic.mcqs.forEach((mcq) => {
      // SCORING LOGIC: Match by ID
      if (quizAnswers[mcq.id] === Number(mcq.correctAnswer)) {
        correctAnswers++
      }
    })

    const score = Math.round((correctAnswers / topic.mcqs.length) * 100)
    setQuizScore(score)
    setQuizSubmitted(true)

    // Save quiz attempt
    try {
      const response = await fetch("/api/user/quiz-attempts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topicId,
          answers: quizAnswers,
          // score is calculated on server now, but we can send it or omit it. 
          // The server ignores client score for security.
          // score 
        }),
      })

      if (response.ok) {
        const result = await response.json()
        console.log("Quiz Submission Result:", result)
        // FIX: Re-fetch topic data to update userProgress and completion status
        fetchTopic()
      }
    } catch (error) {
      console.error("Error saving quiz attempt:", error)
    }
  }

  const resetQuiz = () => {
    setQuizAnswers({})
    setQuizSubmitted(false)
    setQuizScore(0)
  }

  const nextFlashcard = () => {
    if (topic && currentFlashcardIndex < topic.flashcards.length - 1) {
      setCurrentFlashcardIndex(currentFlashcardIndex + 1)
      setShowFlashcardBack(false)
    }
  }

  const prevFlashcard = () => {
    if (currentFlashcardIndex > 0) {
      setCurrentFlashcardIndex(currentFlashcardIndex - 1)
      setShowFlashcardBack(false)
    }
  }

  // Display a loading state while fetching session and topic data
  if (status === "loading" || loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  // After loading, if there is no session, don't render anything as redirect is handled by useEffect
  if (!session) {
    return null
  }

  if (!topic) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Topic not found</h1>
          <Button onClick={() => router.push("/dashboard")}>
            Back to Dashboard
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
            <h1 className="text-3xl font-bold text-gray-900">{topic.title}</h1>
            <p className="text-gray-600">
              {topic.lesson.exam.title} - {topic.lesson.title}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {topic.userProgress?.isCompleted && (
              <Badge variant="default">Completed</Badge>
            )}
            <Button onClick={() => router.push(`/exams/${topic.lesson.exam.id}`)}>
              Back to Exam
            </Button>
          </div>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {topic.userProgress && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Your Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-sm font-medium">Best Score</p>
                  <p className="text-2xl font-bold">{topic.userProgress.bestScore}%</p>
                </div>
                <div>
                  <p className="text-sm font-medium">Attempts</p>
                  <p className="text-2xl font-bold">{topic.userProgress.attempts}</p>
                </div>
                <div>
                  <p className="text-sm font-medium">Status</p>
                  <p className="text-lg">
                    {topic.userProgress.isCompleted ? "Completed" : "In Progress"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="video" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="video">Video</TabsTrigger>
            <TabsTrigger value="summary">Summary</TabsTrigger>
            <TabsTrigger value="flashcards">Flashcards</TabsTrigger>
            <TabsTrigger value="quiz">Quiz</TabsTrigger>
          </TabsList>

          <TabsContent value="video" className="space-y-6">
            {topic.video ? (
              <Card>
                <CardHeader>
                  <CardTitle>Video Lesson</CardTitle>
                  <CardDescription>
                    Watch the video to learn about this topic
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="aspect-video">
                      <iframe
                        className="w-full h-full rounded-lg"
                        src={`https://www.youtube.com/embed/${topic.video.videoId}`}
                        title={topic.video.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      ></iframe>
                    </div>
                    {topic.video.description && (
                      <div>
                        <h4 className="font-medium mb-2">Description</h4>
                        <p className="text-sm text-gray-600">{topic.video.description}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center">
                    <p className="text-gray-500">No video available for this topic.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="summary" className="space-y-6">
            {topic.summary ? (
              <Card>
                <CardHeader>
                  <CardTitle>Topic Summary</CardTitle>
                  <CardDescription>
                    Read the summary to understand key concepts
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="prose max-w-none">
                    <p className="whitespace-pre-wrap">{topic.summary.content}</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center">
                    <p className="text-gray-500">No summary available for this topic.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="flashcards" className="space-y-6">
            {topic.flashcards.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Flashcards</CardTitle>
                  <CardDescription>
                    Test your knowledge with flashcards ({currentFlashcardIndex + 1} of {topic.flashcards.length})
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <Card className="p-6 cursor-pointer" onClick={() => setShowFlashcardBack(!showFlashcardBack)}>
                      <div className="text-center">
                        <p className="text-lg font-medium">
                          {showFlashcardBack ? topic.flashcards[currentFlashcardIndex].back : topic.flashcards[currentFlashcardIndex].front}
                        </p>
                        <p className="text-sm text-gray-500 mt-2">
                          Click to {showFlashcardBack ? "show front" : "show back"}
                        </p>
                      </div>
                    </Card>

                    <div className="flex justify-between items-center">
                      <Button
                        variant="outline"
                        onClick={prevFlashcard}
                        disabled={currentFlashcardIndex === 0}
                      >
                        Previous
                      </Button>
                      <span className="text-sm text-gray-600">
                        {currentFlashcardIndex + 1} / {topic.flashcards.length}
                      </span>
                      <Button
                        onClick={nextFlashcard}
                        disabled={currentFlashcardIndex === topic.flashcards.length - 1}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center">
                    <p className="text-gray-500">No flashcards available for this topic.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="quiz" className="space-y-6">
            {topic.mcqs.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Quiz</CardTitle>
                  <CardDescription>
                    Test your knowledge with {topic.mcqs.length} multiple choice questions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {topic.mcqs.map((mcq, questionIndex) => (
                      <Card key={mcq.id} className="p-4">
                        <div className="space-y-3">
                          <h4 className="font-medium">
                            Question {questionIndex + 1}: {mcq.question}
                          </h4>
                          <div className="space-y-2">
                            {mcq.options.map((option, optionIndex) => (
                              <label
                                key={optionIndex}
                                className="flex items-center space-x-2 cursor-pointer"
                              >
                                <input
                                  type="radio"
                                  name={`question-${mcq.id}`}
                                  checked={quizAnswers[mcq.id] === optionIndex}
                                  onChange={() => handleQuizAnswer(mcq.id, optionIndex)}
                                  disabled={quizSubmitted}
                                  className="text-blue-600"
                                />
                                <span>{option}</span>
                              </label>
                            ))}
                          </div>
                          {quizSubmitted && (
                            <div className="space-y-2">
                              {/* FIX: Apply Number() conversion here for correct display logic */}
                              <div className={`text-sm ${quizAnswers[mcq.id] === Number(mcq.correctAnswer) ? 'text-green-600' : 'text-red-600'}`}>
                                {quizAnswers[mcq.id] === Number(mcq.correctAnswer) ? '✓ Correct' : '✗ Incorrect'}
                              </div>
                              {mcq.explanation && (
                                <div className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
                                  <strong>Explanation:</strong> {mcq.explanation}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </Card>
                    ))}

                    {!quizSubmitted ? (
                      <Button
                        onClick={submitQuiz}
                        disabled={Object.keys(quizAnswers).length < topic.mcqs.length}
                        className="w-full"
                      >
                        Submit Quiz
                      </Button>
                    ) : (
                      <div className="space-y-4">
                        <div className="text-center">
                          <p className="text-2xl font-bold">Your Score: {quizScore}%</p>
                          {quizScore >= 70 && (
                            <Badge variant="default" className="mt-2">
                              Topic Completed! 🎉
                            </Badge>
                          )}
                        </div>
                        <Button onClick={resetQuiz} className="w-full">
                          Retake Quiz
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center">
                    <p className="text-gray-500">No quiz questions available for this topic.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
