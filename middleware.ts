import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// This middleware is disabled to prevent redirect loops
// Authentication is now handled at the page level
export async function middleware(request: NextRequest) {
  // Allow all requests to proceed without authentication checks
  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths
     */
    "/((?!api/auth|_next/static|_next/image|favicon.ico).*)",
  ],
}