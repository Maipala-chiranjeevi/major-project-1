"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, Filter } from "lucide-react"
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

interface UserExam {
  id: string
  examId: string
  enrolledAt: string
  completedAt?: string
}

export default function ExamsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [exams, setExams] = useState<Exam[]>([])
  const [userExams, setUserExams] = useState<UserExam[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [enrollingExamId, setEnrollingExamId] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all")
  const [enrollmentFilter, setEnrollmentFilter] = useState<"all" | "enrolled" | "not-enrolled">("all")

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin")
    }
  }, [status, router])

  useEffect(() => {
    if (session?.user) {
      fetchExams()
      fetchUserExams()
    }
  }, [session])

  const fetchExams = async () => {
    try {
      const response = await fetch("/api/exams/available")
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

  const fetchUserExams = async () => {
    try {
      const response = await fetch("/api/user/exams")
      if (response.ok) {
        const data = await response.json()
        setUserExams(data)
      }
    } catch (error) {
      console.error("Error fetching user exams:", error)
    }
  }

  const enrollInExam = async (examId: string) => {
    setEnrollingExamId(examId)
    setError("")

    try {
      const response = await fetch("/api/user/exams/enroll", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ examId }),
      })

      if (response.ok) {
        fetchUserExams()
      } else {
        const data = await response.json()
        setError(data.error || "Failed to enroll in exam")
      }
    } catch (error) {
      setError("An error occurred while enrolling in exam")
    } finally {
      setEnrollingExamId("")
    }
  }

  const isUserEnrolled = (examId: string) => {
    return userExams.some(ue => ue.examId === examId)
  }

  const getUserExamStatus = (examId: string) => {
    const userExam = userExams.find(ue => ue.examId === examId)
    return userExam?.completedAt ? "Completed" : "Enrolled"
  }

  const filteredExams = exams.filter((exam) => {
    const matchesSearch = exam.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (exam.description && exam.description.toLowerCase().includes(searchTerm.toLowerCase()))
    
    const matchesStatus = statusFilter === "all" || 
                         (statusFilter === "active" && exam.isActive) ||
                         (statusFilter === "inactive" && !exam.isActive)
    
    const matchesEnrollment = enrollmentFilter === "all" ||
                            (enrollmentFilter === "enrolled" && isUserEnrolled(exam.id)) ||
                            (enrollmentFilter === "not-enrolled" && !isUserEnrolled(exam.id))
    
    return matchesSearch && matchesStatus && matchesEnrollment
  })

  if (status === "loading" || loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (!session) {
    return null
  }

  return (
    <AppLayout>
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Available Exams</h1>
              <p className="text-gray-600">Browse and enroll in exams</p>
            </div>
            <Button onClick={() => router.push("/dashboard")}>
              Back to Dashboard
            </Button>
          </div>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Search and Filters */}
          <div className="mb-6 space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search exams by title or description..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex gap-2">
                <Select value={statusFilter} onValueChange={(value: "all" | "active" | "inactive") => setStatusFilter(value)}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={enrollmentFilter} onValueChange={(value: "all" | "enrolled" | "not-enrolled") => setEnrollmentFilter(value)}>
                  <SelectTrigger className="w-[160px]">
                    <SelectValue placeholder="Enrollment" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Exams</SelectItem>
                    <SelectItem value="enrolled">Enrolled</SelectItem>
                    <SelectItem value="not-enrolled">Not Enrolled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Showing {filteredExams.length} of {exams.length} exams
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchTerm("")
                  setStatusFilter("all")
                  setEnrollmentFilter("all")
                }}
              >
                Clear Filters
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredExams.map((exam) => (
            <Card key={exam.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{exam.title}</CardTitle>
                  <div className="flex flex-col gap-1">
                    <Badge variant={exam.isActive ? "default" : "secondary"}>
                      {exam.isActive ? "Active" : "Inactive"}
                    </Badge>
                    {isUserEnrolled(exam.id) && (
                      <Badge variant="outline">
                        {getUserExamStatus(exam.id)}
                      </Badge>
                    )}
                  </div>
                </div>
                <CardDescription>{exam.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="text-sm text-gray-600">
                    Lessons: {exam._count?.lessons || 0}
                  </p>
                  <p className="text-sm text-gray-600">
                    Enrolled: {exam._count?.userExams || 0}
                  </p>
                  <p className="text-sm text-gray-600">
                    Created: {new Date(exam.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2 mt-4">
                  {isUserEnrolled(exam.id) ? (
                    <Button
                      className="flex-1"
                      onClick={() => router.push(`/exams/${exam.id}`)}
                    >
                      Continue Learning
                    </Button>
                  ) : (
                    <Button
                      className="flex-1"
                      onClick={() => enrollInExam(exam.id)}
                      disabled={enrollingExamId === exam.id || !exam.isActive}
                    >
                      {enrollingExamId === exam.id ? "Enrolling..." : "Enroll Now"}
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/exams/${exam.id}/preview`)}
                  >
                    Preview
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredExams.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">
              {exams.length === 0 
                ? "No exams available at the moment." 
                : "No exams match your search criteria."
              }
            </p>
          </div>
        )}
      </div>
    </div>
    </AppLayout>
  )
}