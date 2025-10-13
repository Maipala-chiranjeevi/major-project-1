"use client"

import { ReactNode } from "react"

interface ResponsiveContainerProps {
  children: ReactNode
  className?: string
}

export function ResponsiveContainer({ children, className = "" }: ResponsiveContainerProps) {
  return (
    <div className={`container mx-auto px-4 sm:px-6 lg:px-8 ${className}`}>
      {children}
    </div>
  )
}

interface ResponsiveGridProps {
  children: ReactNode
  cols?: {
    default?: number
    sm?: number
    md?: number
    lg?: number
    xl?: number
  }
  gap?: {
    default?: number
    sm?: number
    md?: number
    lg?: number
  }
  className?: string
}

export function ResponsiveGrid({ 
  children, 
  cols = { default: 1, sm: 2, lg: 3 }, 
  gap = { default: 4, sm: 6 },
  className = "" 
}: ResponsiveGridProps) {
  const gridClasses = [
    "grid",
    gap.default !== undefined && `gap-${gap.default}`,
    gap.sm !== undefined && `sm:gap-${gap.sm}`,
    gap.md !== undefined && `md:gap-${gap.md}`,
    gap.lg !== undefined && `lg:gap-${gap.lg}`,
    cols.default !== undefined && `grid-cols-${cols.default}`,
    cols.sm !== undefined && `sm:grid-cols-${cols.sm}`,
    cols.md !== undefined && `md:grid-cols-${cols.md}`,
    cols.lg !== undefined && `lg:grid-cols-${cols.lg}`,
    cols.xl !== undefined && `xl:grid-cols-${cols.xl}`,
  ].filter(Boolean).join(" ")

  return (
    <div className={`${gridClasses} ${className}`}>
      {children}
    </div>
  )
}

interface ResponsiveTextProps {
  children: ReactNode
  size?: "xs" | "sm" | "base" | "lg" | "xl" | "2xl" | "3xl" | "4xl"
  weight?: "normal" | "medium" | "semibold" | "bold"
  className?: string
}

export function ResponsiveText({ 
  children, 
  size = "base", 
  weight = "normal", 
  className = "" 
}: ResponsiveTextProps) {
  const sizeClasses = {
    xs: "text-xs",
    sm: "text-sm",
    base: "text-base",
    lg: "text-lg",
    xl: "text-xl",
    "2xl": "text-2xl",
    "3xl": "text-3xl",
    "4xl": "text-4xl"
  }

  const weightClasses = {
    normal: "font-normal",
    medium: "font-medium",
    semibold: "font-semibold",
    bold: "font-bold"
  }

  return (
    <span className={`${sizeClasses[size]} ${weightClasses[weight]} ${className}`}>
      {children}
    </span>
  )
}

interface ResponsiveSpacingProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl"
  className?: string
}

export function ResponsiveSpacing({ size = "md", className = "" }: ResponsiveSpacingProps) {
  const sizeClasses = {
    xs: "h-2",
    sm: "h-4",
    md: "h-8",
    lg: "h-12",
    xl: "h-16",
    "2xl": "h-24"
  }

  return <div className={`${sizeClasses[size]} ${className}`} />
}