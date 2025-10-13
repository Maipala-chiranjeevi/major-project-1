"use client"

import { useState, useCallback, useEffect } from 'react'
import { apiGet, apiPost, apiPut, apiDelete } from '@/lib/api-client'

interface UseApiState<T> {
  data: T | null
  loading: boolean
  error: Error | null
}

interface UseApiOptions {
  immediate?: boolean
  onSuccess?: (data: any) => void
  onError?: (error: Error) => void
  skipErrorHandler?: boolean
}

export function useApi<T = any>(
  url: string,
  options: UseApiOptions = {}
) {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: false,
    error: null,
  })

  const execute = useCallback(async (customUrl?: string) => {
    const targetUrl = customUrl || url
    
    setState(prev => ({ ...prev, loading: true, error: null }))
    
    try {
      const data = await apiGet<T>(targetUrl, {
        skipErrorHandler: options.skipErrorHandler,
      })
      
      setState(prev => ({ ...prev, data, loading: false }))
      options.onSuccess?.(data)
      
      return data
    } catch (error) {
      const err = error as Error
      setState(prev => ({ ...prev, error: err, loading: false }))
      options.onError?.(err)
      throw err
    }
  // only re-create if url or skipErrorHandler changes
  }, [url, options.skipErrorHandler, options.onSuccess, options.onError])

  useEffect(() => {
    if (options.immediate && url) {
      execute()
    }
    // intentionally NOT including execute to avoid re-trigger loops
  }, [url, options.immediate]) 

  return {
    ...state,
    execute,
    refetch: execute,
    reset: () => setState({ data: null, loading: false, error: null }),
  }
}

export function usePostApi<T = any>(
  url: string,
  options: UseApiOptions = {}
) {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: false,
    error: null,
  })

  const execute = useCallback(async (data: any, customUrl?: string) => {
    const targetUrl = customUrl || url
    
    setState(prev => ({ ...prev, loading: true, error: null }))
    
    try {
      const response = await apiPost<T>(targetUrl, data, {
        skipErrorHandler: options.skipErrorHandler,
      })
      
      setState(prev => ({ ...prev, data: response, loading: false }))
      options.onSuccess?.(response)
      
      return response
    } catch (error) {
      const err = error as Error
      setState(prev => ({ ...prev, error: err, loading: false }))
      options.onError?.(err)
      throw err
    }
  }, [url, options.skipErrorHandler, options.onSuccess, options.onError])

  return {
    ...state,
    execute,
    reset: () => setState({ data: null, loading: false, error: null }),
  }
}

export function usePutApi<T = any>(
  url: string,
  options: UseApiOptions = {}
) {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: false,
    error: null,
  })

  const execute = useCallback(async (data: any, customUrl?: string) => {
    const targetUrl = customUrl || url
    
    setState(prev => ({ ...prev, loading: true, error: null }))
    
    try {
      const response = await apiPut<T>(targetUrl, data, {
        skipErrorHandler: options.skipErrorHandler,
      })
      
      setState(prev => ({ ...prev, data: response, loading: false }))
      options.onSuccess?.(response)
      
      return response
    } catch (error) {
      const err = error as Error
      setState(prev => ({ ...prev, error: err, loading: false }))
      options.onError?.(err)
      throw err
    }
  }, [url, options.skipErrorHandler, options.onSuccess, options.onError])

  return {
    ...state,
    execute,
    reset: () => setState({ data: null, loading: false, error: null }),
  }
}

export function useDeleteApi<T = any>(
  url: string,
  options: UseApiOptions = {}
) {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: false,
    error: null,
  })

  const execute = useCallback(async (customUrl?: string) => {
    const targetUrl = customUrl || url
    
    setState(prev => ({ ...prev, loading: true, error: null }))
    
    try {
      const response = await apiDelete<T>(targetUrl, {
        skipErrorHandler: options.skipErrorHandler,
      })
      
      setState(prev => ({ ...prev, data: response, loading: false }))
      options.onSuccess?.(response)
      
      return response
    } catch (error) {
      const err = error as Error
      setState(prev => ({ ...prev, error: err, loading: false }))
      options.onError?.(err)
      throw err
    }
  }, [url, options.skipErrorHandler, options.onSuccess, options.onError])

  return {
    ...state,
    execute,
    reset: () => setState({ data: null, loading: false, error: null }),
  }
}

export function useAsyncOperation<T = any>() {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: false,
    error: null,
  })

  const execute = useCallback(async (
    operation: () => Promise<T>,
    options: UseApiOptions = {}
  ) => {
    setState(prev => ({ ...prev, loading: true, error: null }))
    
    try {
      const result = await operation()
      
      setState(prev => ({ ...prev, data: result, loading: false }))
      options.onSuccess?.(result)
      
      return result
    } catch (error) {
      const err = error as Error
      setState(prev => ({ ...prev, error: err, loading: false }))
      options.onError?.(err)
      throw err
    }
  }, [])

  return {
    ...state,
    execute,
    reset: () => setState({ data: null, loading: false, error: null }),
  }
}
