"use client"

import { useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface GeneratedContent {
  title: string
  description: string
  lessons: Array<{
    title: string
    topics: Array<{
      title: string
      description: string
    }>
  }>
}

export default function AdminGenerate() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [exams, setExams] = useState<any[]>([])
  const [topics, setTopics] = useState<any[]>([])
  const [selectedExam, setSelectedExam] = useState("")
  const [selectedTopic, setSelectedTopic] = useState("")
  const [prompt, setPrompt] = useState("")
  const [summaryPrompt, setSummaryPrompt] = useState("")
  const [flashcardPrompt, setFlashcardPrompt] = useState("")
  const [mcqPrompt, setMcqPrompt] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent | null>(null)
  const [generatedSummary, setGeneratedSummary] = useState("")
  const [generatedFlashcards, setGeneratedFlashcards] = useState<Array<{front: string, back: string}>>([])
  const [generatedMCQs, setGeneratedMCQs] = useState<Array<{
    question: string
    options: string[]
    correctAnswer: number
    explanation?: string
  }>>([])

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin")
    } else if (status === "authenticated" && session.user?.role !== "ADMIN") {
      router.push("/dashboard")
    }
  }, [status, session, router])

  useEffect(() => {
    if (session?.user?.role === "ADMIN") {
      fetchExams()
    }
  }, [session])

  useEffect(() => {
    if (selectedExam) {
      fetchTopics()
    }
  }, [selectedExam])

  const fetchExams = async () => {
    try {
      const response = await fetch("/api/admin/exams")
      if (response.ok) {
        const data = await response.json()
        setExams(data)
      }
    } catch (error) {
      console.error("Error fetching exams:", error)
    }
  }

  const fetchTopics = async () => {
    try {
      const response = await fetch(`/api/admin/topics?examId=${selectedExam}`)
      if (response.ok) {
        const data = await response.json()
        setTopics(data)
      }
    } catch (error) {
      console.error("Error fetching topics:", error)
    }
  }

  const generateSyllabus = async () => {
    if (!selectedExam || !prompt) {
      setError("Please select an exam and provide a prompt")
      return
    }

    setLoading(true)
    setError("")

    try {
      const response = await fetch("/api/admin/generate/syllabus", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          examId: selectedExam,
          prompt
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setGeneratedContent(data)
      } else {
        const data = await response.json()
        setError(data.error || "Failed to generate syllabus")
      }
    } catch (error) {
      setError("An error occurred while generating syllabus")
    } finally {
      setLoading(false)
    }
  }

  const generateSummary = async () => {
    if (!selectedTopic || !summaryPrompt) {
      setError("Please select a topic and provide a prompt")
      return
    }

    setLoading(true)
    setError("")

    try {
      const response = await fetch("/api/admin/generate/summary", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topicId: selectedTopic,
          prompt: summaryPrompt
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setGeneratedSummary(data.summary)
      } else {
        const data = await response.json()
        setError(data.error || "Failed to generate summary")
      }
    } catch (error) {
      setError("An error occurred while generating summary")
    } finally {
      setLoading(false)
    }
  }

  const generateFlashcards = async () => {
    if (!selectedTopic || !flashcardPrompt) {
      setError("Please select a topic and provide a prompt")
      return
    }

    setLoading(true)
    setError("")

    try {
      const response = await fetch("/api/admin/generate/flashcards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topicId: selectedTopic,
          prompt: flashcardPrompt
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setGeneratedFlashcards(data.flashcards)
      } else {
        const data = await response.json()
        setError(data.error || "Failed to generate flashcards")
      }
    } catch (error) {
      setError("An error occurred while generating flashcards")
    } finally {
      setLoading(false)
    }
  }

  const generateMCQs = async () => {
    if (!selectedTopic || !mcqPrompt) {
      setError("Please select a topic and provide a prompt")
      return
    }

    setLoading(true)
    setError("")

    try {
      const response = await fetch("/api/admin/generate/mcqs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topicId: selectedTopic,
          prompt: mcqPrompt
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setGeneratedMCQs(data.mcqs)
      } else {
        const data = await response.json()
        setError(data.error || "Failed to generate MCQs")
      }
    } catch (error) {
      setError("An error occurred while generating MCQs")
    } finally {
      setLoading(false)
    }
  }

  const saveGeneratedContent = async () => {
    if (!generatedContent || !selectedExam) return

    setLoading(true)
    setError("")

    try {
      const response = await fetch("/api/admin/generate/save-syllabus", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          examId: selectedExam,
          content: generatedContent
        }),
      })

      if (response.ok) {
        setGeneratedContent(null)
        setPrompt("")
        setSelectedExam("")
        alert("Syllabus saved successfully!")
      } else {
        const data = await response.json()
        setError(data.error || "Failed to save syllabus")
      }
    } catch (error) {
      setError("An error occurred while saving syllabus")
    } finally {
      setLoading(false)
    }
  }

  const saveSummary = async () => {
    if (!generatedSummary || !selectedTopic) return

    setLoading(true)
    setError("")

    try {
      const response = await fetch("/api/admin/generate/save-summary", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topicId: selectedTopic,
          summary: generatedSummary
        }),
      })

      if (response.ok) {
        setGeneratedSummary("")
        setSummaryPrompt("")
        setSelectedTopic("")
        alert("Summary saved successfully!")
      } else {
        const data = await response.json()
        setError(data.error || "Failed to save summary")
      }
    } catch (error) {
      setError("An error occurred while saving summary")
    } finally {
      setLoading(false)
    }
  }

  const saveFlashcards = async () => {
    if (!generatedFlashcards.length || !selectedTopic) return

    setLoading(true)
    setError("")

    try {
      const response = await fetch("/api/admin/generate/save-flashcards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topicId: selectedTopic,
          flashcards: generatedFlashcards
        }),
      })

      if (response.ok) {
        setGeneratedFlashcards([])
        setFlashcardPrompt("")
        setSelectedTopic("")
        alert("Flashcards saved successfully!")
      } else {
        const data = await response.json()
        setError(data.error || "Failed to save flashcards")
      }
    } catch (error) {
      setError("An error occurred while saving flashcards")
    } finally {
      setLoading(false)
    }
  }

  const saveMCQs = async () => {
    if (!generatedMCQs.length || !selectedTopic) return

    setLoading(true)
    setError("")

    try {
      const response = await fetch("/api/admin/generate/save-mcqs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topicId: selectedTopic,
          mcqs: generatedMCQs
        }),
      })

      if (response.ok) {
        setGeneratedMCQs([])
        setMcqPrompt("")
        setSelectedTopic("")
        alert("MCQs saved successfully!")
      } else {
        const data = await response.json()
        setError(data.error || "Failed to save MCQs")
      }
    } catch (error) {
      setError("An error occurred while saving MCQs")
    } finally {
      setLoading(false)
    }
  }

  if (status === "loading") {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (!session || session.user?.role !== "ADMIN") {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">AI Content Generation</h1>
            <p className="text-gray-600">Generate syllabus and content using AI</p>
          </div>
          <Button onClick={() => router.push("/admin")}>
            Back to Admin Dashboard
          </Button>
        </div>

        <Tabs defaultValue="syllabus" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="syllabus">Generate Syllabus</TabsTrigger>
            <TabsTrigger value="summaries">Generate Summaries</TabsTrigger>
            <TabsTrigger value="flashcards">Generate Flashcards</TabsTrigger>
            <TabsTrigger value="mcqs">Generate MCQs</TabsTrigger>
          </TabsList>

          <TabsContent value="syllabus" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Generate Exam Syllabus</CardTitle>
                <CardDescription>
                  Use AI to generate a complete syllabus structure for your exam
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div>
                  <Label htmlFor="exam">Select Exam</Label>
                  <Select value={selectedExam} onValueChange={setSelectedExam}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an exam" />
                    </SelectTrigger>
                    <SelectContent>
                      {exams.map((exam) => (
                        <SelectItem key={exam.id} value={exam.id}>
                          {exam.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="prompt">Generation Prompt</Label>
                  <Textarea
                    id="prompt"
                    placeholder="Describe the exam subject, topics to cover, difficulty level, and any specific requirements..."
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    rows={4}
                  />
                </div>

                <Button 
                  onClick={generateSyllabus} 
                  disabled={loading || !selectedExam || !prompt}
                >
                  {loading ? "Generating..." : "Generate Syllabus"}
                </Button>
              </CardContent>
            </Card>

            {generatedContent && (
              <Card>
                <CardHeader>
                  <CardTitle>Generated Syllabus</CardTitle>
                  <CardDescription>
                    Review the generated content before saving
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h3 className="font-semibold">{generatedContent.title}</h3>
                    <p className="text-gray-600">{generatedContent.description}</p>
                  </div>

                  <div className="space-y-4">
                    {generatedContent.lessons.map((lesson, index) => (
                      <div key={index} className="border rounded-lg p-4">
                        <h4 className="font-medium mb-2">Lesson {index + 1}: {lesson.title}</h4>
                        <div className="space-y-2">
                          {lesson.topics.map((topic, topicIndex) => (
                            <div key={topicIndex} className="flex items-center gap-2">
                              <Badge variant="outline">Topic {topicIndex + 1}</Badge>
                              <span>{topic.title}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <Button onClick={saveGeneratedContent} disabled={loading}>
                    {loading ? "Saving..." : "Save Syllabus"}
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="summaries" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Generate Topic Summaries</CardTitle>
                <CardDescription>
                  Generate comprehensive summaries for existing topics
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div>
                  <Label htmlFor="exam">Select Exam</Label>
                  <Select value={selectedExam} onValueChange={setSelectedExam}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an exam" />
                    </SelectTrigger>
                    <SelectContent>
                      {exams.map((exam) => (
                        <SelectItem key={exam.id} value={exam.id}>
                          {exam.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="topic">Select Topic</Label>
                  <Select value={selectedTopic} onValueChange={setSelectedTopic}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a topic" />
                    </SelectTrigger>
                    <SelectContent>
                      {topics.map((topic) => (
                        <SelectItem key={topic.id} value={topic.id}>
                          {topic.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="summaryPrompt">Generation Prompt</Label>
                  <Textarea
                    id="summaryPrompt"
                    placeholder="Provide context about the topic, key points to cover, and any specific requirements..."
                    value={summaryPrompt}
                    onChange={(e) => setSummaryPrompt(e.target.value)}
                    rows={4}
                  />
                </div>

                <Button 
                  onClick={generateSummary} 
                  disabled={loading || !selectedTopic || !summaryPrompt}
                >
                  {loading ? "Generating..." : "Generate Summary"}
                </Button>
              </CardContent>
            </Card>

            {generatedSummary && (
              <Card>
                <CardHeader>
                  <CardTitle>Generated Summary</CardTitle>
                  <CardDescription>
                    Review the generated summary before saving
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="prose max-w-none">
                    <p className="whitespace-pre-wrap">{generatedSummary}</p>
                  </div>

                  <Button onClick={saveSummary} disabled={loading}>
                    {loading ? "Saving..." : "Save Summary"}
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="flashcards" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Generate Flashcards</CardTitle>
                <CardDescription>
                  Generate flashcards for existing topics
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div>
                  <Label htmlFor="exam">Select Exam</Label>
                  <Select value={selectedExam} onValueChange={setSelectedExam}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an exam" />
                    </SelectTrigger>
                    <SelectContent>
                      {exams.map((exam) => (
                        <SelectItem key={exam.id} value={exam.id}>
                          {exam.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="topic">Select Topic</Label>
                  <Select value={selectedTopic} onValueChange={setSelectedTopic}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a topic" />
                    </SelectTrigger>
                    <SelectContent>
                      {topics.map((topic) => (
                        <SelectItem key={topic.id} value={topic.id}>
                          {topic.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="flashcardPrompt">Generation Prompt</Label>
                  <Textarea
                    id="flashcardPrompt"
                    placeholder="Describe the type of flashcards needed, key concepts, and any specific format requirements..."
                    value={flashcardPrompt}
                    onChange={(e) => setFlashcardPrompt(e.target.value)}
                    rows={4}
                  />
                </div>

                <Button 
                  onClick={generateFlashcards} 
                  disabled={loading || !selectedTopic || !flashcardPrompt}
                >
                  {loading ? "Generating..." : "Generate Flashcards"}
                </Button>
              </CardContent>
            </Card>

            {generatedFlashcards.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Generated Flashcards</CardTitle>
                  <CardDescription>
                    Review the generated flashcards before saving
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    {generatedFlashcards.map((flashcard, index) => (
                      <Card key={index} className="p-4">
                        <div className="space-y-2">
                          <div>
                            <Label className="text-sm font-medium">Front:</Label>
                            <p className="text-sm">{flashcard.front}</p>
                          </div>
                          <div>
                            <Label className="text-sm font-medium">Back:</Label>
                            <p className="text-sm">{flashcard.back}</p>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>

                  <Button onClick={saveFlashcards} disabled={loading}>
                    {loading ? "Saving..." : "Save Flashcards"}
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="mcqs" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Generate MCQs</CardTitle>
                <CardDescription>
                  Generate multiple choice questions for existing topics
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div>
                  <Label htmlFor="exam">Select Exam</Label>
                  <Select value={selectedExam} onValueChange={setSelectedExam}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an exam" />
                    </SelectTrigger>
                    <SelectContent>
                      {exams.map((exam) => (
                        <SelectItem key={exam.id} value={exam.id}>
                          {exam.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="topic">Select Topic</Label>
                  <Select value={selectedTopic} onValueChange={setSelectedTopic}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a topic" />
                    </SelectTrigger>
                    <SelectContent>
                      {topics.map((topic) => (
                        <SelectItem key={topic.id} value={topic.id}>
                          {topic.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="mcqPrompt">Generation Prompt</Label>
                  <Textarea
                    id="mcqPrompt"
                    placeholder="Describe the type of questions needed, difficulty level, and any specific topics to focus on..."
                    value={mcqPrompt}
                    onChange={(e) => setMcqPrompt(e.target.value)}
                    rows={4}
                  />
                </div>

                <Button 
                  onClick={generateMCQs} 
                  disabled={loading || !selectedTopic || !mcqPrompt}
                >
                  {loading ? "Generating..." : "Generate MCQs"}
                </Button>
              </CardContent>
            </Card>

            {generatedMCQs.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Generated MCQs</CardTitle>
                  <CardDescription>
                    Review the generated questions before saving
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    {generatedMCQs.map((mcq, index) => (
                      <Card key={index} className="p-4">
                        <div className="space-y-3">
                          <div>
                            <Label className="text-sm font-medium">Question {index + 1}:</Label>
                            <p className="text-sm font-medium">{mcq.question}</p>
                          </div>
                          <div>
                            <Label className="text-sm font-medium">Options:</Label>
                            <div className="space-y-1">
                              {mcq.options.map((option, optIndex) => (
                                <div key={optIndex} className="flex items-center gap-2">
                                  <Badge variant={optIndex === mcq.correctAnswer ? "default" : "outline"}>
                                    {optIndex === mcq.correctAnswer ? "Correct" : `Option ${optIndex + 1}`}
                                  </Badge>
                                  <span className="text-sm">{option}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                          {mcq.explanation && (
                            <div>
                              <Label className="text-sm font-medium">Explanation:</Label>
                              <p className="text-sm text-gray-600">{mcq.explanation}</p>
                            </div>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>

                  <Button onClick={saveMCQs} disabled={loading}>
                    {loading ? "Saving..." : "Save MCQs"}
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}