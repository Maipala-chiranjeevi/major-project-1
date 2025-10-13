"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import AppLayout from "@/components/app-layout"

export default function AdminDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    // Only redirect if we're sure about the authentication status
    if (status === "unauthenticated") {
      console.log("User is unauthenticated, redirecting to signin")
      router.push("/auth/signin")
    } else if (status === "authenticated" && session.user?.role !== "ADMIN") {
      console.log("User is not admin, redirecting to dashboard")
      router.push("/dashboard")
    }
  }, [status, session, router])

  // Show loading state while checking authentication
  if (status === "loading") {
    return (
      <AppLayout>
        <div className="min-h-screen flex items-center justify-center">Loading...</div>
      </AppLayout>
    )
  }

  // If user is not authenticated or not admin, don't render anything (redirect will happen)
  if (status === "unauthenticated" || !session || session.user?.role !== "ADMIN") {
    return null
  }

  console.log("Admin dashboard rendered for user:", session.user?.email, "with role:", session.user?.role)

  return (
    <AppLayout>
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-gray-600">Manage exams, lessons, and topics</p>
            <p className="text-sm text-gray-500">Welcome, {session.user?.name} (Admin)</p>
          </div>
          <Button
            variant="outline"
            onClick={() => router.push("/dashboard")}
          >
            Back to Dashboard
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push("/admin/exams")}>
            <CardHeader>
              <CardTitle>Manage Exams</CardTitle>
              <CardDescription>Create and manage exams</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">Add new exams, edit existing ones, and manage exam settings</p>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push("/admin/lessons")}>
            <CardHeader>
              <CardTitle>Manage Lessons</CardTitle>
              <CardDescription>Create and organize lessons</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">Structure your exam content with lessons and topics</p>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push("/admin/topics")}>
            <CardHeader>
              <CardTitle>Manage Topics</CardTitle>
              <CardDescription>Create detailed topics with content</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">Add topics with videos, summaries, flashcards, and MCQs</p>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push("/admin/videos")}>
            <CardHeader>
              <CardTitle>Manage Videos</CardTitle>
              <CardDescription>Search and attach videos to topics</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">Find and link educational videos to your course topics</p>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push("/admin/generate")}>
            <CardHeader>
              <CardTitle>AI Content Generation</CardTitle>
              <CardDescription>Generate content with AI</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">Use AI to generate syllabus, summaries, flashcards, and MCQs</p>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push("/admin/users")}>
            <CardHeader>
              <CardTitle>Manage Users</CardTitle>
              <CardDescription>View and manage user accounts</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">Monitor user progress and manage user roles</p>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push("/admin/analytics")}>
            <CardHeader>
              <CardTitle>Analytics</CardTitle>
              <CardDescription>View platform statistics</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">Track user engagement, completion rates, and performance</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  )
}
