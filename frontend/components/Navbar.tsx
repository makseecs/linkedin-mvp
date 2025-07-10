'use client'

import { signOut, useSession } from 'next-auth/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation' // To highlight active links

export default function Navbar() {
  const { data: session, status } = useSession()
  const pathname = usePathname()

  const navLinkClasses = (path: string) =>
    `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      pathname === path
        ? 'bg-primary text-white'
        : 'text-text-secondary hover:bg-gray-100 hover:text-text-primary'
    }`

  return (
    <header className="bg-white shadow-md sticky top-0 z-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="text-2xl font-bold text-primary">
              LinkedIn MVP
            </Link>
          </div>
          <nav className="hidden md:flex items-center space-x-4">
            <Link href="/" className={navLinkClasses('/')}>
              Home
            </Link>
            {session && (
              <>
                <Link href="/profile" className={navLinkClasses('/profile')}>
                  Profile
                </Link>
                <Link href="/settings" className={navLinkClasses('/settings')}>
                  Settings
                </Link>
                {/* Show Admin link only if the user is an admin */}
                {(session.user as any)?.isAdmin && (
                  <Link href="/admin" className={navLinkClasses('/admin')}>
                    Admin
                  </Link>
                )}
              </>
            )}
          </nav>
          <div className="flex items-center">
            {status === 'loading' ? (
              <div className="w-8 h-8 border-2 border-dashed rounded-full animate-spin border-primary"></div>
            ) : session ? (
              <div className="flex items-center space-x-3">
                <span className="text-sm text-text-secondary hidden sm:block">
                  {session.user?.name || session.user?.email}
                </span>
                <button
                  onClick={() => signOut()}
                  className="btn-secondary text-sm"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link href="/login" className="btn-primary text-sm">
                Login
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
