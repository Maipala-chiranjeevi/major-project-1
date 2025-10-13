"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { User, Settings, Bell, Shield, Database, Download, Upload } from "lucide-react"
import AppLayout from "@/components/app-layout"

interface UserProfile {
  id: string
  email: string
  name?: string
  role: string
  createdAt: string
  updatedAt: string
}

interface UserPreferences {
  emailNotifications: boolean
  pushNotifications: boolean
  darkMode: boolean
  language: string
  timezone: string
}

export default function SettingsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)
  const [preferences, setPreferences] = useState<UserPreferences>({
    emailNotifications: true,
    pushNotifications: true,
    darkMode: false,
    language: "en",
    timezone: "UTC"
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [editMode, setEditMode] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    email: ""
  })

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin")
    }
  }, [status, router])

  useEffect(() => {
    if (session?.user) {
      fetchUserProfile()
      loadPreferences()
    }
  }, [session])

  const fetchUserProfile = async () => {
    try {
      const response = await fetch("/api/user/profile")
      if (response.ok) {
        const data = await response.json()
        setUserProfile(data)
        setFormData({
          name: data.name || "",
          email: data.email
        })
      }
    } catch (error) {
      setError("Failed to fetch user profile")
    } finally {
      setLoading(false)
    }
  }

  const loadPreferences = () => {
    const savedPreferences = localStorage.getItem("userPreferences")
    if (savedPreferences) {
      setPreferences(JSON.parse(savedPreferences))
    }
  }

  const savePreferences = (newPreferences: UserPreferences) => {
    localStorage.setItem("userPreferences", JSON.stringify(newPreferences))
    setPreferences(newPreferences)
    
    // Apply dark mode
    if (newPreferences.darkMode) {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
  }

  const updateProfile = async () => {
    setSaving(true)
    setError("")
    setSuccess("")

    try {
      const response = await fetch("/api/user/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        setSuccess("Profile updated successfully")
        setEditMode(false)
        fetchUserProfile()
      } else {
        const data = await response.json()
        setError(data.error || "Failed to update profile")
      }
    } catch (error) {
      setError("An error occurred while updating profile")
    } finally {
      setSaving(false)
    }
  }

  const [exportFormat, setExportFormat] = useState<"json" | "csv">("json")
  const [exportType, setExportType] = useState<"all" | "progress" | "quizzes" | "mocktests">("all")

  const exportData = async () => {
    try {
      const response = await fetch(`/api/user/export?format=${exportFormat}&type=${exportType}`)
      
      if (response.ok) {
        const blob = await response.blob()
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `learning-data-${new Date().toISOString().split('T')[0]}.${exportFormat}`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
        
        setSuccess("Data exported successfully")
      } else {
        setError("Failed to export data")
      }
    } catch (error) {
      setError("Failed to export data")
    }
  }

  if (status === "loading" || loading) {
    return (
      <AppLayout>
        <div className="min-h-screen flex items-center justify-center">Loading...</div>
      </AppLayout>
    )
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
              <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
              <p className="text-gray-600">Manage your profile and preferences</p>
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

          {success && (
            <Alert className="mb-4 border-green-200 bg-green-50">
              <AlertDescription className="text-green-800">{success}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Profile Summary */}
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Profile Summary
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {userProfile && (
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-gray-500">Name</p>
                        <p className="font-medium">{userProfile.name || "Not set"}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Email</p>
                        <p className="font-medium">{userProfile.email}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Role</p>
                        <Badge variant={userProfile.role === "ADMIN" ? "default" : "secondary"}>
                          {userProfile.role}
                        </Badge>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Member Since</p>
                        <p className="font-medium">{new Date(userProfile.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Settings Tabs */}
            <div className="lg:col-span-2">
              <Tabs defaultValue="profile" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="profile">Profile</TabsTrigger>
                  <TabsTrigger value="preferences">Preferences</TabsTrigger>
                  <TabsTrigger value="notifications">Notifications</TabsTrigger>
                  <TabsTrigger value="data">Data</TabsTrigger>
                </TabsList>

                <TabsContent value="profile" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Profile Information</CardTitle>
                      <CardDescription>
                        Update your personal information
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="name">Full Name</Label>
                          <Input
                            id="name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            disabled={!editMode}
                          />
                        </div>
                        <div>
                          <Label htmlFor="email">Email Address</Label>
                          <Input
                            id="email"
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            disabled={!editMode}
                          />
                        </div>
                        <div className="flex gap-2">
                          {editMode ? (
                            <>
                              <Button onClick={updateProfile} disabled={saving}>
                                {saving ? "Saving..." : "Save Changes"}
                              </Button>
                              <Button variant="outline" onClick={() => setEditMode(false)}>
                                Cancel
                              </Button>
                            </>
                          ) : (
                            <Button onClick={() => setEditMode(true)}>
                              Edit Profile
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="preferences" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Display Preferences</CardTitle>
                      <CardDescription>
                        Customize your learning experience
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Dark Mode</Label>
                            <p className="text-sm text-gray-500">Enable dark theme</p>
                          </div>
                          <Switch
                            checked={preferences.darkMode}
                            onCheckedChange={(checked) => 
                              savePreferences({ ...preferences, darkMode: checked })
                            }
                          />
                        </div>
                        <div>
                          <Label htmlFor="language">Language</Label>
                          <Select 
                            value={preferences.language} 
                            onValueChange={(value) => 
                              savePreferences({ ...preferences, language: value })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="en">English</SelectItem>
                              <SelectItem value="es">Spanish</SelectItem>
                              <SelectItem value="fr">French</SelectItem>
                              <SelectItem value="de">German</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="timezone">Timezone</Label>
                          <Select 
                            value={preferences.timezone} 
                            onValueChange={(value) => 
                              savePreferences({ ...preferences, timezone: value })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="UTC">UTC</SelectItem>
                              <SelectItem value="EST">Eastern Time</SelectItem>
                              <SelectItem value="PST">Pacific Time</SelectItem>
                              <SelectItem value="GMT">GMT</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="notifications" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Notification Settings</CardTitle>
                      <CardDescription>
                        Manage how you receive notifications
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Email Notifications</Label>
                            <p className="text-sm text-gray-500">Receive updates via email</p>
                          </div>
                          <Switch
                            checked={preferences.emailNotifications}
                            onCheckedChange={(checked) => 
                              savePreferences({ ...preferences, emailNotifications: checked })
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Push Notifications</Label>
                            <p className="text-sm text-gray-500">Receive browser notifications</p>
                          </div>
                          <Switch
                            checked={preferences.pushNotifications}
                            onCheckedChange={(checked) => 
                              savePreferences({ ...preferences, pushNotifications: checked })
                            }
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="data" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Data Management</CardTitle>
                      <CardDescription>
                        Export or manage your learning data
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-6">
                        <div>
                          <h4 className="font-medium mb-4">Export Learning Data</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                              <Label htmlFor="exportFormat">Export Format</Label>
                              <Select value={exportFormat} onValueChange={(value: "json" | "csv") => setExportFormat(value)}>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="json">JSON</SelectItem>
                                  <SelectItem value="csv">CSV</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label htmlFor="exportType">Data Type</Label>
                              <Select value={exportType} onValueChange={(value: "all" | "progress" | "quizzes" | "mocktests") => setExportType(value)}>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="all">All Data</SelectItem>
                                  <SelectItem value="progress">Progress Only</SelectItem>
                                  <SelectItem value="quizzes">Quiz Attempts Only</SelectItem>
                                  <SelectItem value="mocktests">Mock Tests Only</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          <Button onClick={exportData} className="w-full">
                            <Download className="h-4 w-4 mr-2" />
                            Export {exportType === "all" ? "All Data" : exportType === "progress" ? "Progress" : exportType === "quizzes" ? "Quiz Attempts" : "Mock Tests"} ({exportFormat.toUpperCase()})
                          </Button>
                          <p className="text-sm text-gray-500 mt-2">
                            Download your learning data in {exportFormat.toUpperCase()} format
                          </p>
                        </div>
                        
                        <div className="pt-4 border-t">
                          <h4 className="font-medium mb-2">Data Usage Summary</h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span>Total Exams Enrolled</span>
                              <span>0</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Topics Completed</span>
                              <span>0</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Quiz Attempts</span>
                              <span>0</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Mock Test Attempts</span>
                              <span>0</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Study Time</span>
                              <span>0 hours</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Average Quiz Score</span>
                              <span>0%</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="pt-4 border-t">
                          <h4 className="font-medium mb-2">Data Privacy</h4>
                          <p className="text-sm text-gray-600 mb-4">
                            Your data is stored securely and is never shared with third parties. 
                            You can export your data at any time or request account deletion.
                          </p>
                          <Button variant="outline" className="w-full">
                            <Shield className="h-4 w-4 mr-2" />
                            Request Account Deletion
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}