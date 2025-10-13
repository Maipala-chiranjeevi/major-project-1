import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
            Exam Preparation Platform
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 mb-8 max-w-3xl mx-auto">
            Comprehensive exam preparation with AI-powered content generation, interactive learning, and progress tracking
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/auth/signup">
              <Button size="lg" className="text-lg px-8 py-3 bg-black text-white hover:bg-red-900">
                Get Started
              </Button>
            </Link>
            <Link href="/auth/signin">
              <Button  size="lg" className="text-lg px-8 py-3 bg-black text-white hover:bg-red-900">
                Sign In
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                📚 AI-Powered Content
              </CardTitle>
              <CardDescription>
                Automatically generate syllabus, summaries, flashcards, and MCQs
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Our AI creates comprehensive learning materials tailored to your exam requirements
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                🎥 Video Integration
              </CardTitle>
              <CardDescription>
                YouTube video integration for visual learning
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Each topic includes relevant YouTube videos for enhanced understanding
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                📊 Progress Tracking
              </CardTitle>
              <CardDescription>
                Monitor your learning progress and quiz performance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Track completed topics, quiz scores, and overall exam readiness
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                🎯 Interactive Quizzes
              </CardTitle>
              <CardDescription>
                Practice with MCQs and mock tests
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Test your knowledge with interactive quizzes and timed mock tests
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                👥 Role-Based Access
              </CardTitle>
              <CardDescription>
                Admin and user roles with tailored experiences
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Admins can create content, while students focus on learning
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                🔒 Secure Platform
              </CardTitle>
              <CardDescription>
                Safe and secure learning environment
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Your data and progress are securely stored and protected
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Ready to Start Learning?
          </h2>
          <p className="text-lg text-gray-600 mb-8">
            Join thousands of students preparing for their exams with our platform
          </p>
          <Link href="/auth/signup">
            <Button size="lg" className="text-lg px-8 py-3 bg-black text-white hover:bg-red-900">
              Sign Up Now
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}