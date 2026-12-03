import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

function isPublicRoute(pathname: string) {
  // Auth & protected non-app pages
  if (pathname.startsWith('/loginaccesscrrdc2026')) return true
  if (pathname.startsWith('/signup')) return true
  if (pathname.startsWith('/access')) return true
  if (pathname.startsWith('/auth')) return true
  if (pathname.startsWith('/error')) return true
  if (pathname.startsWith('/api/auth')) return true
  if (pathname.startsWith('/api/public/')) return true

  // Public-facing website pages (no login required)
  if (pathname === '/') return true
  if (pathname.startsWith('/products')) return true
  if (pathname.startsWith('/services')) return true
  if (pathname.startsWith('/extension-activities')) return true
  if (pathname.startsWith('/privacy')) return true
  if (pathname.startsWith('/terms')) return true
  if (pathname.startsWith('/sitemap')) return true
  if (pathname === '/robots.txt') return true
  // Google Search Console ownership file (public/google<token>.html).
  if (/^\/google[0-9a-f]+\.html$/.test(pathname)) return true

  return false
}

export async function updateSession(request: NextRequest) {
  // Sign-in links can land on the home page with ?code=...; hand them to the
  // auth callback here so the home page itself can stay statically rendered.
  if (request.nextUrl.pathname === '/' && request.nextUrl.searchParams.has('code')) {
    const callback = request.nextUrl.clone()
    callback.pathname = '/auth/callback'
    return NextResponse.redirect(callback)
  }

  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, 
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Do not run code between createServerClient and
  // supabase.auth.getUser(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  // IMPORTANT: DO NOT REMOVE auth.getUser()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (
    !user &&
    !isPublicRoute(request.nextUrl.pathname)
  ) {
    // no user, potentially respond by redirecting the user to the login page
    const url = request.nextUrl.clone()
    url.pathname = '/loginaccesscrrdc2026'
    return NextResponse.redirect(url)
  }

  // IMPORTANT: You *must* return the supabaseResponse object as it is.
  // If you're creating a new response object with NextResponse.next() make sure to:
  // 1. Pass the request in it, like so:
  //    const myNewResponse = NextResponse.next({ request })
  // 2. Copy over the cookies, like so:
  //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
  // 3. Change the myNewResponse object to fit your needs, but avoid changing
  //    the cookies!
  // 4. Finally:
  //    return myNewResponse
  // If this is not done, you may be causing the browser and server to go out
  // of sync and terminate the user's session prematurely!

  return supabaseResponse
}