'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation' // For "Go Back" functionality

export default function UnauthorizedPage() {
  const router = useRouter()

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] bg-accent text-center px-4">
      <div className="card max-w-md w-full">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20 text-error mx-auto mb-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /> {/* Simple X mark / Ban icon */}
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /> {/* Alternative: Warning Triangle */}
        </svg>
        <h1 className="text-4xl font-extrabold text-primary mb-3">Access Denied</h1>
        <p className="text-lg text-text-secondary mb-8">
          Sorry, you do not have the necessary permissions to access this page.
        </p>
        <div className="space-y-4 sm:space-y-0 sm:flex sm:justify-center sm:space-x-4">
          <button
            onClick={() => router.back()}
            className="btn-secondary w-full sm:w-auto"
          >
            Go Back
          </button>
          <Link href="/" className="btn-primary w-full sm:w-auto">
            Go to Homepage
          </Link>
        </div>
         <p className="mt-8 text-sm text-text-secondary">
            If you believe this is an error, please contact support.
        </p>
      </div>
    </div>
  )
}
