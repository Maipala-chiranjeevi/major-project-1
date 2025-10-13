"use client"

import { usePathname } from "next/navigation"
import Navigation from "@/components/navigation"
import { ErrorBoundary } from "@/components/error-boundary"
import { FullPageLoader } from "@/components/loading-spinner"

interface AppLayoutProps {
  children: React.ReactNode
  showNavigation?: boolean
  loading?: boolean
}

export default function AppLayout({ children, showNavigation = true, loading = false }: AppLayoutProps) {
  const pathname = usePathname()

  // Don't show navigation on auth pages
  const shouldShowNavigation = showNavigation && !pathname.startsWith("/auth")

  if (loading) {
    return <FullPageLoader />
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {shouldShowNavigation && <Navigation currentPath={pathname} />}
      <main>
        <ErrorBoundary>
          {children}
        </ErrorBoundary>
      </main>
    </div>
  )
}