"use client"

import { useSession, signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import NotificationBell from "@/components/notification-bell"
import {
  LayoutDashboard,
  BookOpen,
  Target,
  BarChart3,
  Settings,
  User,
  LogOut,
  Menu,
  X,
  Shield,
  Users,
  TrendingUp
} from "lucide-react"
import Link from "next/link"

interface NavigationProps {
  currentPath?: string
}

export default function Navigation({ currentPath }: NavigationProps) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const handleSignOut = () => {
    signOut({ callbackUrl: "/" })
  }

  const navigationItems = [
    {
      label: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      roles: ["USER", "ADMIN"]
    },
    {
      label: "My Exams",
      href: "/exams",
      icon: BookOpen,
      roles: ["USER", "ADMIN"]
    },
    {
      label: "Progress",
      href: "/progress",
      icon: BarChart3,
      roles: ["USER", "ADMIN"]
    }
  ]

  const adminItems = [
    {
      label: "Admin Dashboard",
      href: "/admin",
      icon: Shield,
      roles: ["ADMIN"]
    },
    {
      label: "Manage Exams",
      href: "/admin/exams",
      icon: BookOpen,
      roles: ["ADMIN"]
    },
    {
      label: "Manage Lessons",
      href: "/admin/lessons",
      icon: Target,
      roles: ["ADMIN"]
    },
    {
      label: "Manage Topics",
      href: "/admin/topics",
      icon: BookOpen,
      roles: ["ADMIN"]
    },
    {
      label: "Manage Users",
      href: "/admin/users",
      icon: Users,
      roles: ["ADMIN"]
    },
    {
      label: "Analytics",
      href: "/admin/analytics",
      icon: TrendingUp,
      roles: ["ADMIN"]
    }
  ]

  const allItems = [...navigationItems, ...adminItems]

  const isActive = (href: string) => {
    return currentPath === href || currentPath?.startsWith(href + "/")
  }

  const filteredItems = allItems.filter(item => 
    session?.user?.role && item.roles.includes(session.user.role)
  )

  if (status === "loading") {
    return (
      <nav className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center h-16">
            <div className="text-xl font-bold text-gray-900">Exam Prep</div>
            <div className="animate-pulse">Loading...</div>
          </div>
        </div>
      </nav>
    )
  }

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Brand */}
          <div className="flex items-center flex-shrink-0">
            <Link href="/" className="text-lg sm:text-xl font-bold text-gray-900 hover:text-gray-700">
              Exam Prep
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1 lg:space-x-4">
            {filteredItems.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center px-2 lg:px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive(item.href)
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  <Icon className="w-4 h-4 mr-1 lg:mr-2" />
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              )
            })}
          </div>

          {/* User Menu */}
          <div className="flex items-center space-x-2 sm:space-x-4">
            {session ? (
              <>
                <div className="hidden sm:flex items-center space-x-2">
                  <Badge variant={session.user.role === "ADMIN" ? "default" : "secondary"} className="text-xs">
                    {session.user.role}
                  </Badge>
                  <span className="text-sm text-gray-600 truncate max-w-32">
                    {session.user.name || session.user.email}
                  </span>
                </div>
                
                {/* Notification Bell */}
                <NotificationBell />
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={session.user.image} alt={session.user.name || ""} />
                        <AvatarFallback className="text-xs">
                          {(session.user.name || session.user.email || "U").charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56" align="end" forceMount>
                    <DropdownMenuLabel className="font-normal">
                      <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium leading-none truncate">
                          {session.user.name}
                        </p>
                        <p className="text-xs leading-none text-muted-foreground truncate">
                          {session.user.email}
                        </p>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => router.push("/dashboard")}>
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      <span>Dashboard</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push("/progress")}>
                      <BarChart3 className="mr-2 h-4 w-4" />
                      <span>Progress</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push("/settings")}>
                      <Settings className="mr-2 h-4 w-4" />
                      <span>Settings</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut}>
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Log out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {/* Mobile menu button */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="md:hidden"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                >
                  {isMobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </Button>
              </>
            ) : (
              <div className="flex items-center space-x-1 sm:space-x-2">
                <Link href="/auth/signin">
                  <Button variant="ghost" size="sm" className="text-xs sm:text-sm">
                    Sign In
                  </Button>
                </Link>
                <Link href="/auth/signup">
                  <Button size="sm" className="text-xs sm:text-sm">
                    Sign Up
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Navigation */}
        {session && isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 bg-white">
            <div className="px-2 pt-2 pb-3 space-y-1 max-h-96 overflow-y-auto">
              {filteredItems.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center px-3 py-3 rounded-md text-base font-medium transition-colors ${
                      isActive(item.href)
                        ? "bg-blue-100 text-blue-700"
                        : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Icon className="w-5 h-5 mr-3 flex-shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}