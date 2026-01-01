"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { PlusCircle, Edit, Trash2 } from "lucide-react"
import AppLayout from "@/components/app-layout"


interface Exam {
  id: string
  title: string
  description?: string
  isActive: boolean
  createdAt: string
  _count?: {
    lessons: number
    userExams: number
  }
}

export default function AdminExams() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [exams, setExams] = useState<Exam[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [newExam, setNewExam] = useState({ title: "", description: "", isActive: true })

  // Redirect if not admin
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

  const fetchExams = async () => {
    setLoading(true)
    setError("")
    try {
      const response = await fetch("/api/admin/exams")
      if (response.ok) {
        const data = await response.json()
        setExams(data)
      } else {
        setError("Failed to fetch exams")
      }
    } catch (error) {
      setError("An error occurred while fetching exams")
    } finally {
      setLoading(false)
    }
  }

  const createExam = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newExam.title || !newExam.description) {
      setError("Title and description are required.")
      return
    }

    setIsSubmitting(true)
    setError("")

    try {
      const response = await fetch("/api/admin/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newExam),
      })

      if (response.ok) {
        setNewExam({ title: "", description: "", isActive: true })
        setIsDialogOpen(false)
        fetchExams()
      } else {
        const data = await response.json()
        setError(data.error || "Failed to create exam.")
      }
    } catch (error) {
      setError("An error occurred while creating the exam.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const toggleExamStatus = async (examId: string, isActive: boolean) => {
    setIsSubmitting(true)
    setError("")
    try {
      const response = await fetch(`/api/admin/exams/${examId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      })

      if (response.ok) {
        fetchExams()
      } else {
        setError("Failed to update exam status")
      }
    } catch (error) {
      setError("An error occurred while updating exam status")
    } finally {
      setIsSubmitting(false)
    }
  }

  const deleteExam = async (examId: string, examTitle: string) => {
    if (!confirm(`Are you sure you want to delete the exam: ${examTitle}? This action cannot be undone.`)) {
      return
    }

    setIsSubmitting(true)
    setError("")
    try {
      const response = await fetch(`/api/admin/exams/${examId}`, { method: "DELETE" })
      if (response.ok) {
        fetchExams()
      } else {
        const data = await response.json()
        setError(data.error || "Failed to delete exam")
      }
    } catch (error) {
      setError("An error occurred while deleting the exam")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (status === "loading" || loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (!session || session.user?.role !== "ADMIN") {
    return null
  }

  return (
    <AppLayout>
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Manage Exams</h1>
              <p className="text-gray-600">Create, view, and manage available exams.</p>
            </div>
            <Button onClick={() => router.push("/admin")}>Back to Admin Dashboard</Button>
          </div>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="mb-8">
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <PlusCircle className="mr-2 h-4 w-4" /> Add New Exam
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Create New Exam</DialogTitle>
                  <DialogDescription>Enter the details for the new exam. Click save when done.</DialogDescription>
                </DialogHeader>
                <form onSubmit={createExam} className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="title">Title</Label>
                    <Input
                      id="title"
                      value={newExam.title}
                      onChange={(e) => setNewExam({ ...newExam, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={newExam.description}
                      onChange={(e) => setNewExam({ ...newExam, description: e.target.value })}
                      required
                    />
                  </div>
                  <DialogFooter>
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? "Saving..." : "Save Exam"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {exams.length === 0 ? (
              <p className="text-gray-500">No exams have been created yet.</p>
            ) : (
              exams.map((exam) => (
                <Card key={exam.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-lg">{exam.title}</CardTitle>
                    </div>
                    <CardDescription>{exam.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600">
                      Lessons: {exam._count?.lessons || 0} | Enrolled Users: {exam._count?.userExams || 0}
                    </p>
                    <p className="text-sm text-gray-600">Created: {new Date(exam.createdAt).toLocaleDateString()}</p>
                    <div className="flex gap-2 mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleExamStatus(exam.id, !exam.isActive)}
                        disabled={isSubmitting}
                      >
                        {exam.isActive ? "Deactivate" : "Activate"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/admin/lessons?examId=${exam.id}`)}
                        disabled={isSubmitting}
                      >
                        Manage Lessons
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => deleteExam(exam.id, exam.title)}
                        disabled={isSubmitting}
                      >
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
