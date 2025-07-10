'use client'

import { useState, useEffect } from 'react'
import { signIn, useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { BarLoader } from 'react-spinners'
import { registerUser } from '../../services/api'; // Import registerUser
import { UserCreate } from '../../types'

export default function SignupPage() {
  const router = useRouter()
  const { data: session, status } = useSession()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (status === 'authenticated') {
      router.push('/profile') // Redirect if already logged in
    }
  }, [status, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return;
    }

    setIsLoading(true)
    try {
      // Step 1: Register user directly using api.ts service
      const registrationData: UserCreate = { email, password };
      // The 'name' field is not part of UserCreate for the /auth/register backend endpoint.
      // The Python backend's /auth/register only takes email and password.
      // The user's name will be part of their profile, created/updated after login.
      await registerUser(registrationData); 

      // Step 2: Attempt to sign in the user
      const signInResult = await signIn('credentials', {
        redirect: false, // Don't redirect automatically, handle it manually
        email,
        password,
      });

      if (signInResult?.ok) {
        // If sign-in is successful, NextAuth session is established.
        // Redirect to profile page. If profile doesn't exist, profile page will show creation form.
        // The 'name' collected here can be passed to profile page or profile page can ask for it again.
        // For now, let's assume profile page will handle initial name input if needed.
        router.push('/profile?message=SignupSuccessful&name=' + encodeURIComponent(name));
      } else {
        // Sign-in failed after registration.
        setError(signInResult?.error || 'Registration successful, but auto-login failed. Please try logging in.');
        // Redirect to login page, as registration was successful.
        router.push('/login?message=SignupSuccessfulPleaseLogin');
      }
    } catch (err: any) {
      console.error('Signup error:', err);
      // err.message from api.ts should be descriptive (e.g., from backend response)
      setError(err.message || 'Failed to create account. The email might already be in use or input is invalid.');
    } finally {
      setIsLoading(false)
    }
  }

  if (status === 'loading' || (status === 'authenticated' && isLoading === false) ) { // also show loader if redirecting post-auth
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-200px)]">
        <BarLoader color="var(--primary-color)" width={150}/>
        <p className="ml-4 text-text-secondary">Loading...</p>
      </div>
    );
  }


  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-200px)] bg-accent py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 card">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-primary">
            Create your account
          </h2>
        </div>
        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
              <span className="block sm:inline">{error}</span>
            </div>
          )}
          <div className="rounded-md shadow-sm -space-y-px">
            <div>
              <label htmlFor="name" className="sr-only">
                Full name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input rounded-t-md"
                placeholder="Full name"
                disabled={isLoading}
              />
            </div>
            <div>
              <label htmlFor="email-address-signup" className="sr-only">
                Email address
              </label>
              <input
                id="email-address-signup"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder="Email address"
                disabled={isLoading}
              />
            </div>
            <div>
              <label htmlFor="password_signup" className="sr-only">
                Password
              </label>
              <input
                id="password_signup"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder="Password (min. 6 characters)"
                disabled={isLoading}
              />
            </div>
            <div>
              <label htmlFor="confirm-password" className="sr-only">
                Confirm password
              </label>
              <input
                id="confirm-password"
                name="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input rounded-b-md"
                placeholder="Confirm password"
                disabled={isLoading}
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              className="group relative w-full flex justify-center btn-primary"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Creating account...
                </>
              ) : (
                'Sign up'
              )}
            </button>
          </div>
        </form>
        <p className="mt-4 text-center text-sm text-text-secondary">
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-primary hover:text-secondary">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
