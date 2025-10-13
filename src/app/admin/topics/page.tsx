"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plus, Edit, Trash2, FileText, Video, BookOpen, Brain } from "lucide-react"
import AppLayout from "@/components/app-layout"

interface Topic {
  id: string
  title: string
  lessonId: string
  position: number
  lesson: {
    title: string
    exam: {
      title: string
    }
  }
  summary?: {
    id: string
  }
  video?: {
    id: string
  }
  _count: {
    flashcards: number
    mcqs: number
  }
}

export default function AdminTopicsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin")
    } else if (status === "authenticated" && session.user?.role !== "ADMIN") {
      router.push("/dashboard")
    }
  }, [status, session, router])

  useEffect(() => {
    if (status === "authenticated" && session.user?.role === "ADMIN") {
      fetchTopics()
    }
  }, [status, session])

  const fetchTopics = async () => {
    try {
      const response = await fetch("/api/admin/topics")
      if (response.ok) {
        const data = await response.json()
        setTopics(data)
      }
    } catch (error) {
      console.error("Error fetching topics:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this topic? This will also delete all associated content.")) {
      return
    }

    try {
      const response = await fetch(`/api/admin/topics/${id}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setTopics(topics.filter(topic => topic.id !== id))
      }
    } catch (error) {
      console.error("Error deleting topic:", error)
    }
  }

  if (status === "loading" || loading) {
    return (
      <AppLayout>
        <div className="min-h-screen flex items-center justify-center">Loading...</div>
      </AppLayout>
    )
  }

  if (status === "unauthenticated" || !session || session.user?.role !== "ADMIN") {
    return null
  }

  return (
    <AppLayout>
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Manage Topics</h1>
            <p className="text-gray-600">Create detailed topics with content</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => router.push("/admin")}
            >
              Back to Admin
            </Button>
            <Button
              onClick={() => router.push("/admin/topics/create")}
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Topic
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {topics.map((topic) => (
            <Card key={topic.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{topic.title}</CardTitle>
                    <CardDescription>
                      {topic.lesson.title} - {topic.lesson.exam.title}
                    </CardDescription>
                  </div>
                  <Badge variant="secondary">#{topic.position}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-4">
                      {topic.summary && (
                        <div className="flex items-center gap-1 text-green-600">
                          <FileText className="w-4 h-4" />
                          <span>Summary</span>
                        </div>
                      )}
                      {topic.video && (
                        <div className="flex items-center gap-1 text-blue-600">
                          <Video className="w-4 h-4" />
                          <span>Video</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1">
                        <Brain className="w-4 h-4" />
                        <span>{topic._count.flashcards} flashcards</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <BookOpen className="w-4 h-4" />
                        <span>{topic._count.mcqs} MCQs</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push(`/admin/topics/${topic.id}/edit`)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push(`/admin/topics/${topic.id}/content`)}
                    >
                      Content
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(topic.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {topics.length === 0 && (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No topics found</h3>
            <p className="text-gray-600 mb-4">Create your first topic to get started</p>
            <Button onClick={() => router.push("/admin/topics/create")}>
              <Plus className="w-4 h-4 mr-2" />
              Create Topic
            </Button>
          </div>
        )}
      </div>
    </AppLayout>
  )
}