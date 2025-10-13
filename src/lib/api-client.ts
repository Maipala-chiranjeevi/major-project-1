export interface ApiError {
  message: string
  code?: string
  details?: any
  status?: number
}

export class ApiClientError extends Error {
  public readonly code?: string
  public readonly details?: any
  public readonly status?: number

  constructor(message: string, options?: { code?: string; details?: any; status?: number }) {
    super(message)
    this.name = 'ApiClientError'
    this.code = options?.code
    this.details = options?.details
    this.status = options?.status
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof Error && 'status' in error
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.message
  }
  
  if (error instanceof Error) {
    return error.message
  }
  
  if (typeof error === 'string') {
    return error
  }
  
  return 'An unknown error occurred'
}

export async function handleApiResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let errorMessage = 'An error occurred'
    let errorDetails: any = null
    
    try {
      const errorData = await response.json()
      errorMessage = errorData.message || errorData.error || errorMessage
      errorDetails = errorData
    } catch {
      // If we can't parse the error response, use the status text
      errorMessage = response.statusText || errorMessage
    }
    
    throw new ApiClientError(errorMessage, {
      status: response.status,
      details: errorDetails
    })
  }
  
  return response.json()
}

export interface ApiRequestOptions extends RequestInit {
  skipErrorHandler?: boolean
}

export async function apiRequest<T>(
  url: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { skipErrorHandler = false, ...fetchOptions } = options
  
  try {
    const response = await fetch(url, {
      ...fetchOptions,
      headers: {
        'Content-Type': 'application/json',
        ...fetchOptions.headers,
      },
    })
    
    return await handleApiResponse<T>(response)
  } catch (error) {
    if (!skipErrorHandler) {
      console.error('API Request failed:', error)
    }
    throw error
  }
}

export async function apiGet<T>(url: string, options?: ApiRequestOptions): Promise<T> {
  return apiRequest<T>(url, { ...options, method: 'GET' })
}

export async function apiPost<T>(
  url: string, 
  data: any, 
  options?: ApiRequestOptions
): Promise<T> {
  return apiRequest<T>(url, {
    ...options,
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function apiPut<T>(
  url: string, 
  data: any, 
  options?: ApiRequestOptions
): Promise<T> {
  return apiRequest<T>(url, {
    ...options,
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function apiDelete<T>(url: string, options?: ApiRequestOptions): Promise<T> {
  return apiRequest<T>(url, { ...options, method: 'DELETE' })
}

export function createApiHook() {
  return {
    get: apiGet,
    post: apiPost,
    put: apiPut,
    delete: apiDelete,
    request: apiRequest,
    handleError: handleApiResponse,
    getErrorMessage,
    isApiError,
  }
}