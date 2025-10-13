"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"

interface Topic {
  id: string
  title: string
  lesson: {
    exam: {
      title: string
    }
    title: string
  }
  video?: {
    id: string
    videoId: string
    title: string
    description?: string
    thumbnail?: string
    duration?: number
  }
}

interface YouTubeVideo {
  id: {
    videoId: string
  }
  snippet: {
    title: string
    description: string
    thumbnails: {
      medium: {
        url: string
      }
    }
  }
  contentDetails?: {
    duration: string
  }
}

export default function AdminVideos() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [topics, setTopics] = useState<Topic[]>([])
  const [exams, setExams] = useState<any[]>([])
  const [selectedExam, setSelectedExam] = useState("")
  const [selectedTopic, setSelectedTopic] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)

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

  const handleAttachVideo = async () => {
    if (!selectedTopic) {
      setError("Please select a topic first")
      return
    }

    setIsProcessing(true)
    setError("")

    try {
      const topicToAttach = topics.find(t => t.id === selectedTopic)
      if (!topicToAttach) {
        setError("Selected topic not found.")
        setIsProcessing(false)
        return
      }

      // Step 1: Search for videos using the topic title as the query
      const searchResponse = await fetch("/api/admin/videos/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query: topicToAttach.title }),
      })

      if (!searchResponse.ok) {
        const data = await searchResponse.json()
        setError(data.error || "Failed to search for videos")
        setIsProcessing(false)
        return
      }
      const searchResults: YouTubeVideo[] = await searchResponse.json()

      if (searchResults.length === 0) {
        setError("No videos found for this topic.")
        setIsProcessing(false)
        return
      }

      // Step 2: Automatically attach the first video found
      const videoToAttach = searchResults[0]
      const attachResponse = await fetch("/api/admin/videos/attach", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topicId: selectedTopic,
          video: {
            videoId: videoToAttach.id.videoId,
            title: videoToAttach.snippet.title,
            description: videoToAttach.snippet.description,
            thumbnail: videoToAttach.snippet.thumbnails.medium.url,
            duration: parseDuration(videoToAttach.contentDetails?.duration)
          }
        }),
      })

      if (attachResponse.ok) {
        setSelectedTopic("")
        fetchTopics()
      } else {
        const data = await attachResponse.json()
        setError(data.error || "Failed to attach video")
      }
    } catch (error) {
      setError("An error occurred during the video attachment process")
      console.error("Error attaching video:", error)
    } finally {
      setIsProcessing(false)
    }
  }

  const parseDuration = (duration?: string): number | undefined => {
    if (!duration) return undefined
    
    // Parse YouTube duration format (PT1H2M3S)
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
    if (!match) return undefined
    
    const hours = parseInt(match[1] || "0")
    const minutes = parseInt(match[2] || "0")
    const seconds = parseInt(match[3] || "0")
    
    return hours * 3600 + minutes * 60 + seconds
  }

  const removeVideo = async (topicId: string) => {
    if (!confirm("Are you sure you want to remove this video?")) return

    setIsProcessing(true)
    setError("")

    try {
      const response = await fetch(`/api/admin/videos/${topicId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        fetchTopics()
      } else {
        const data = await response.json()
        setError(data.error || "Failed to remove video")
      }
    } catch (error) {
      setError("An error occurred while removing video")
    } finally {
      setIsProcessing(false)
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
            <h1 className="text-3xl font-bold text-gray-900">Manage Videos</h1>
            <p className="text-gray-600">Attach videos to topics automatically</p>
          </div>
          <Button onClick={() => router.push("/admin")}>
            Back to Admin Dashboard
          </Button>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>Attach Video to Topic</CardTitle>
                <CardDescription>
                  Select a topic to automatically search and attach a video.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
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

                <Button className="w-full" onClick={handleAttachVideo} disabled={isProcessing || !selectedTopic}>
                  {isProcessing ? "Attaching..." : "Auto-Attach Video"}
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Topic Videos</CardTitle>
                <CardDescription>
                  Current videos attached to topics
                </CardDescription>
              </CardHeader>
              <CardContent>
                {topics.length === 0 ? (
                  <p className="text-gray-500">Select an exam to view topics</p>
                ) : (
                  <div className="space-y-4">
                    {topics.map((topic) => (
                      <Card key={topic.id} className="p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-medium">{topic.title}</h4>
                            <p className="text-sm text-gray-600">
                              {topic.lesson.exam.title} - {topic.lesson.title}
                            </p>
                            {topic.video ? (
                              <div className="mt-2 flex items-center space-x-4">
                                <Badge variant="outline">
                                  Video Attached
                                </Badge>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => removeVideo(topic.id)}
                                  disabled={isProcessing}
                                >
                                  Remove
                                </Button>
                              </div>
                            ) : (
                              <Badge variant="secondary" className="mt-2">
                                No Video
                              </Badge>
                            )}
                          </div>
                        </div>
                        {topic.video && (
                            <div className="mt-4 flex gap-4">
                                <img
                                  src={topic.video.thumbnail || ""}
                                  alt={topic.video.title}
                                  className="w-32 h-24 object-cover rounded"
                                />
                                <div>
                                    <h5 className="font-medium text-sm">{topic.video.title}</h5>
                                    <p className="text-xs text-gray-600 mt-1">
                                    Duration: {topic.video.duration ? `${Math.floor(topic.video.duration / 60)}m ${topic.video.duration % 60}s` : "Unknown"}
                                    </p>
                                </div>
                            </div>
                        )}
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
