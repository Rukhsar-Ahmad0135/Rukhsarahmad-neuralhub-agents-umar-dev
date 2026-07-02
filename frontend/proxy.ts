import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

// Public routes that don't require authentication, but are specifically for auth flows
const isAuthRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/change-password(.*)',
  '/2fa(.*)',
  '/sso-callback(.*)',
])

export default clerkMiddleware(async (auth, request) => {
  const { userId } = await auth()

  // If the user is logged in and tries to access authentication pages, redirect to dashboard
  if (userId && isAuthRoute(request)) {
    const isSsoCallback = createRouteMatcher(['/sso-callback(.*)'])
    if (!isSsoCallback(request)) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
  }

  // If the route is not an auth route and user is NOT logged in, protect it
  if (!userId && !isAuthRoute(request)) {
    const isDashboardOrRag = createRouteMatcher(['/dashboard(.*)', '/medical-rag(.*)'])
    if (isDashboardOrRag(request)) {
      return NextResponse.redirect(new URL('/sign-in', request.url))
    }
  }
})

export const config = {
  matcher: [
    // Skip Next.js internals and all static files
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
}
