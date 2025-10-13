"use client"

import { useState, useEffect, useRef } from "react"
import { useSession } from "next-auth/react"
import { useRouter, useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

interface MockTestQuestion {
  id: string
  question: string
  options: string[]
  correctAnswer: number
  explanation?: string
  difficulty: number
  topicId: string
  topic: {
    title: string
    lesson: {
      title: string
    }
  }
}

export default function MockTestPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const examId = params.id as string
  
  const [questions, setQuestions] = useState<MockTestQuestion[]>([])
  const [answers, setAnswers] = useState<number[]>([])
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [timeLeft, setTimeLeft] = useState(3600) // 60 minutes in seconds
  const [testStarted, setTestStarted] = useState(false)
  const [testCompleted, setTestCompleted] = useState(false)
  const [testSubmitted, setTestSubmitted] = useState(false)
  const [score, setScore] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [warningCount, setWarningCount] = useState(0)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const blurCountRef = useRef(0)
  const startTimeRef = useRef<number>(Date.now())

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin")
    }
  }, [status, router])

  useEffect(() => {
    if (session?.user && examId) {
      fetchQuestions()
    }
  }, [session, examId])

  useEffect(() => {
    // Handle visibility change for proctoring
    const handleVisibilityChange = () => {
      if (document.hidden && testStarted && !testCompleted) {
        blurCountRef.current++
        setWarningCount(blurCountRef.current)
        
        if (blurCountRef.current >= 3) {
          // Auto-submit test after 3 warnings
          handleSubmitTest(true)
        }
      }
    }

    // Handle fullscreen change
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)
    document.addEventListener("fullscreenchange", handleFullscreenChange)

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      document.removeEventListener("fullscreenchange", handleFullscreenChange)
    }
  }, [testStarted, testCompleted])

  useEffect(() => {
    if (testStarted && !testCompleted && timeLeft > 0) {
      timerRef.current = setTimeout(() => {
        setTimeLeft(timeLeft - 1)
      }, 1000)
    } else if (timeLeft === 0 && testStarted && !testCompleted) {
      handleSubmitTest(true)
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [testStarted, testCompleted, timeLeft])

  const fetchQuestions = async () => {
    try {
      const response = await fetch(`/api/exams/${examId}/mock-test-questions`)
      if (response.ok) {
        const data = await response.json()
        setQuestions(data)
        setAnswers(new Array(data.length).fill(-1))
      } else {
        setError("Failed to fetch mock test questions")
      }
    } catch (error) {
      setError("An error occurred while fetching questions")
    } finally {
      setLoading(false)
    }
  }

  const startTest = async () => {
    try {
      // Request fullscreen
      await document.documentElement.requestFullscreen()
      
      setTestStarted(true)
      startTimeRef.current = Date.now()
    } catch (error) {
      console.error("Failed to enter fullscreen:", error)
      setTestStarted(true)
      startTimeRef.current = Date.now()
    }
  }

  const handleAnswer = (questionIndex: number, answerIndex: number) => {
    const newAnswers = [...answers]
    newAnswers[questionIndex] = answerIndex
    setAnswers(newAnswers)
  }

  const nextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
    }
  }

  const prevQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1)
    }
  }

  const handleSubmitTest = async (autoSubmit = false) => {
    if (!autoSubmit) {
      setShowConfirmDialog(true)
      return
    }

    setTestSubmitted(true)
    setTestCompleted(true)

    // Calculate score
    let correctAnswers = 0
    questions.forEach((question, index) => {
      if (answers[index] === question.correctAnswer) {
        correctAnswers++
      }
    })

    const testScore = Math.round((correctAnswers / questions.length) * 100)
    setScore(testScore)

    // Calculate time spent
    const timeSpent = Math.floor((Date.now() - startTimeRef.current) / 1000)

    // Save mock test attempt
    try {
      const response = await fetch("/api/user/mock-test-attempts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          examId,
          answers,
          score: testScore,
          timeSpent,
          completed: true,
          warnings: warningCount
        }),
      })

      if (response.ok) {
        // Exit fullscreen
        if (document.fullscreenElement) {
          await document.exitFullscreen()
        }
      }
    } catch (error) {
      console.error("Error saving mock test attempt:", error)
    }
  }

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const getProgress = () => {
    const answered = answers.filter(answer => answer !== -1).length
    return Math.round((answered / questions.length) * 100)
  }

  if (status === "loading" || loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (!session) {
    return null
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">No questions available</h1>
          <p className="text-gray-600 mb-4">This exam doesn't have enough questions for a mock test.</p>
          <Button onClick={() => router.push(`/exams/${examId}`)}>
            Back to Exam
          </Button>
        </div>
      </div>
    )
  }

  if (testCompleted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Mock Test Completed</CardTitle>
            <CardDescription>
              Here are your results
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-600 mb-2">
                {score}%
              </div>
              <p className="text-gray-600">
                You scored {score}% out of 100%
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-medium">Questions</p>
                <p>{questions.length}</p>
              </div>
              <div>
                <p className="font-medium">Correct</p>
                <p>{Math.round((score / 100) * questions.length)}</p>
              </div>
              <div>
                <p className="font-medium">Time Taken</p>
                <p>{formatTime(Math.floor((Date.now() - startTimeRef.current) / 1000))}</p>
              </div>
              <div>
                <p className="font-medium">Warnings</p>
                <p>{warningCount}</p>
              </div>
            </div>

            {warningCount >= 3 && (
              <Alert variant="destructive">
                <AlertDescription>
                  Test was auto-submitted due to multiple proctoring warnings.
                </AlertDescription>
              </Alert>
            )}

            <div className="flex gap-2">
              <Button 
                onClick={() => router.push(`/exams/${examId}`)} 
                className="flex-1"
              >
                Back to Exam
              </Button>
              <Button 
                onClick={() => router.push("/progress")} 
                variant="outline"
                className="flex-1"
              >
                View Progress
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!testStarted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Mock Test Instructions</CardTitle>
            <CardDescription>
              Please read the instructions carefully before starting
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 text-sm">
              <p>• You will have {formatTime(timeLeft)} to complete the test</p>
              <p>• The test contains {questions.length} multiple choice questions</p>
              <p>• You need to score 70% or higher to pass</p>
              <p>• The test will be monitored for academic integrity</p>
              <p>• Switching tabs or leaving fullscreen will result in warnings</p>
              <p>• After 3 warnings, the test will be auto-submitted</p>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button onClick={startTest} className="w-full">
              Start Mock Test
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const currentQ = questions[currentQuestion]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header with timer and progress */}
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-sm font-medium">Time Left:</span>
              <span className={`ml-2 font-mono ${timeLeft < 600 ? 'text-red-600' : 'text-gray-900'}`}>
                {formatTime(timeLeft)}
              </span>
            </div>
            <div>
              <span className="text-sm font-medium">Question:</span>
              <span className="ml-2">
                {currentQuestion + 1} of {questions.length}
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {warningCount > 0 && (
              <Badge variant="destructive">
                Warnings: {warningCount}/3
              </Badge>
            )}
            {isFullscreen && (
              <Badge variant="outline">
                Fullscreen Active
              </Badge>
            )}
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowConfirmDialog(true)}
            >
              Submit Test
            </Button>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="bg-white px-4 py-2 border-b border-gray-200">
        <div className="container mx-auto">
          <div className="flex justify-between items-center mb-1">
            <span className="text-sm font-medium">Progress</span>
            <span className="text-sm text-gray-600">{getProgress()}%</span>
          </div>
          <Progress value={getProgress()} />
        </div>
      </div>

      {/* Warning banner */}
      {warningCount > 0 && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2">
          <div className="container mx-auto">
            <p className="text-sm text-red-800">
              ⚠️ Warning: Do not switch tabs or leave fullscreen. {warningCount}/3 warnings used.
            </p>
          </div>
        </div>
      )}

      {/* Question content */}
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">
                    Question {currentQuestion + 1}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {currentQ.topic.title} - {currentQ.topic.lesson.title}
                  </CardDescription>
                </div>
                <Badge variant="outline">
                  Difficulty {currentQ.difficulty}/5
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-lg font-medium">{currentQ.question}</p>
                
                <div className="space-y-2">
                  {currentQ.options.map((option, index) => (
                    <label
                      key={index}
                      className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                    >
                      <input
                        type="radio"
                        name={`question-${currentQuestion}`}
                        checked={answers[currentQuestion] === index}
                        onChange={() => handleAnswer(currentQuestion, index)}
                        className="text-blue-600"
                      />
                      <span className="flex-1">{option}</span>
                    </label>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Navigation */}
          <div className="flex justify-between items-center mt-6">
            <Button
              variant="outline"
              onClick={prevQuestion}
              disabled={currentQuestion === 0}
            >
              Previous
            </Button>
            
            <div className="text-sm text-gray-600">
              {answers.filter(a => a !== -1).length} of {questions.length} answered
            </div>

            <Button
              onClick={currentQuestion === questions.length - 1 ? () => setShowConfirmDialog(true) : nextQuestion}
              disabled={currentQuestion === questions.length - 1 && answers.some(a => a === -1)}
            >
              {currentQuestion === questions.length - 1 ? "Submit Test" : "Next"}
            </Button>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Mock Test</DialogTitle>
            <DialogDescription>
              Are you sure you want to submit your mock test? You cannot change your answers after submission.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>
              Cancel
            </Button>
            <Button onClick={() => handleSubmitTest()}>
              Submit Test
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}