"use client"

import { useState, useCallback } from "react"

interface UseApiFetchOptions {
  onSuccess?: (data: any) => void
  onError?: (error: string) => void
  showLoading?: boolean
}

interface UseApiFetchReturn {
  data: any | null
  loading: boolean
  error: string | null
  fetch: (url: string, options?: RequestInit) => Promise<void>
  reset: () => void
}

export function useApiFetch(options: UseApiFetchOptions = {}): UseApiFetchReturn {
  const [data, setData] = useState<any | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reset = useCallback(() => {
    setData(null)
    setLoading(false)
    setError(null)
  }, [])

  const fetch = useCallback(async (url: string, fetchOptions: RequestInit = {}) => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(url, {
        headers: {
          "Content-Type": "application/json",
          ...fetchOptions.headers,
        },
        ...fetchOptions,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        const errorMessage = errorData.error || `HTTP error! status: ${response.status}`
        throw new Error(errorMessage)
      }

      const result = await response.json()
      setData(result)
      
      if (options.onSuccess) {
        options.onSuccess(result)
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred"
      setError(errorMessage)
      
      if (options.onError) {
        options.onError(errorMessage)
      }
    } finally {
      setLoading(false)
    }
  }, [options])

  return {
    data,
    loading,
    error,
    fetch,
    reset,
  }
}

interface UseApiMutationOptions {
  onSuccess?: (data: any) => void
  onError?: (error: string) => void
  showLoading?: boolean
}

interface UseApiMutationReturn {
  data: any | null
  loading: boolean
  error: string | null
  mutate: (url: string, data?: any, options?: RequestInit) => Promise<void>
  reset: () => void
}

export function useApiMutation(options: UseApiMutationOptions = {}): UseApiMutationReturn {
  const [data, setData] = useState<any | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reset = useCallback(() => {
    setData(null)
    setLoading(false)
    setError(null)
  }, [])

  const mutate = useCallback(async (url: string, body?: any, fetchOptions: RequestInit = {}) => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...fetchOptions.headers,
        },
        body: body ? JSON.stringify(body) : undefined,
        ...fetchOptions,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        const errorMessage = errorData.error || `HTTP error! status: ${response.status}`
        throw new Error(errorMessage)
      }

      const result = await response.json()
      setData(result)
      
      if (options.onSuccess) {
        options.onSuccess(result)
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred"
      setError(errorMessage)
      
      if (options.onError) {
        options.onError(errorMessage)
      }
    } finally {
      setLoading(false)
    }
  }, [options])

  return {
    data,
    loading,
    error,
    mutate,
    reset,
  }
}