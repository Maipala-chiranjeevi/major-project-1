import { NextRequest } from "next/server"
import { getToken } from "next-auth/jwt"

export async function auth(request: NextRequest) {
  try {
    // Get the JWT token from the request
    const token = await getToken({ 
      req: request,
      secret: process.env.NEXTAUTH_SECRET 
    })
    
    if (!token) {
      return null
    }
    
    // Return a session-like object
    return {
      user: {
        id: token.sub!,
        email: token.email!,
        name: token.name,
        role: token.role
      },
      expires: new Date(token.exp! * 1000).toISOString()
    }
  } catch (error) {
    console.error("Auth error:", error)
    return null
  }
}