"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Plus, Edit, Trash2, BookOpen, AlertCircle } from "lucide-react"
import AppLayout from "@/components/app-layout"
import { LoadingSkeleton } from "@/components/loading-skeleton"
import { useApi } from "@/hooks/use-api"
import { ErrorBoundary } from "@/components/error-boundary"

interface Lesson {
  id: string
  title: string
  examId: string
  position: number
  exam: {
    title: string
  }
  _count: {
    topics: number
  }
}

function AdminLessonsContent() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const { data: lessons, loading, error, refetch } = useApi<Lesson[]>("/api/admin/lessons", {
    immediate: true,
    onError: (error) => {
      console.error("Error fetching lessons:", error)
    }
  })

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this lesson?")) {
      return
    }

    try {
      const response = await fetch(`/api/admin/lessons/${id}`, {
        method: "DELETE",
      })

      if (response.ok) {
        refetch()
      } else {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to delete lesson")
      }
    } catch (error) {
      console.error("Error deleting lesson:", error)
      alert("Failed to delete lesson. Please try again.")
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Manage Lessons</h1>
            <p className="text-gray-600">Create and organize lessons for exams</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => router.push("/admin")}
            >
              Back to Admin
            </Button>
            <Button
              onClick={() => router.push("/admin/lessons/create")}
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Lesson
            </Button>
          </div>
        </div>
        <LoadingSkeleton type="card" count={6} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Manage Lessons</h1>
            <p className="text-gray-600">Create and organize lessons for exams</p>
          </div>
          <Button
            variant="outline"
            onClick={() => router.push("/admin")}
          >
            Back to Admin
          </Button>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load lessons. Please try again later.
          </AlertDescription>
        </Alert>
        <div className="mt-4">
          <Button onClick={() => refetch()}>Retry</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Manage Lessons</h1>
          <p className="text-gray-600">Create and organize lessons for exams</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => router.push("/admin")}
          >
            Back to Admin
          </Button>
          <Button
            onClick={() => router.push("/admin/lessons/create")}
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Lesson
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {lessons?.map((lesson) => (
          <Card key={lesson.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">{lesson.title}</CardTitle>
                  <CardDescription>
                    Exam: {lesson.exam.title}
                  </CardDescription>
                </div>
                <Badge variant="secondary">#{lesson.position}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <BookOpen className="w-4 h-4" />
                  {lesson._count.topics} topics
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/admin/lessons/${lesson.id}/edit`)}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(lesson.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {(!lessons || lessons.length === 0) && (
        <div className="text-center py-12">
          <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No lessons found</h3>
          <p className="text-gray-600 mb-4">Create your first lesson to get started</p>
          <Button onClick={() => router.push("/admin/lessons/create")}>
            <Plus className="w-4 h-4 mr-2" />
            Create Lesson
          </Button>
        </div>
      )}
    </div>
  )
}

export default function AdminLessonsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin")
    } else if (status === "authenticated" && session.user?.role !== "ADMIN") {
      router.push("/dashboard")
    }
  }, [status, session, router])

  if (status === "loading") {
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
      <ErrorBoundary fallback={
        <div className="container mx-auto px-4 py-8">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Something went wrong while loading the lessons page.
            </AlertDescription>
          </Alert>
        </div>
      }>
        <AdminLessonsContent />
      </ErrorBoundary>
    </AppLayout>
  )
}