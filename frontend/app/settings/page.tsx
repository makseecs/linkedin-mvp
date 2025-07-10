'use client'

import { useSession, signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { BarLoader } from 'react-spinners'
import Link from 'next/link'

// Example of what a settings form could look like
interface UserSettings {
  language: string;
  receiveNotifications: boolean;
  // Add other settings fields here
}

export default function SettingsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [settings, setSettings] = useState<UserSettings>({
    language: 'en', // Default or fetched from user profile
    receiveNotifications: true,
  })
  const [isLoading, setIsLoading] = useState(false) // For form submission
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    if (status === 'unauthenticated') {
      signIn() // Or router.push('/login?callbackUrl=/settings')
    } else if (status === 'authenticated') {
      // Fetch current user settings if they exist
      // For now, we'll use default or potentially from session/profile if available
      // Example: setSettings(prev => ({ ...prev, language: session.user.languagePreference || 'en' }))
    }
  }, [status, router, session])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
        const { checked } = e.target as HTMLInputElement;
        setSettings(prev => ({ ...prev, [name]: checked }));
    } else {
        setSettings(prev => ({ ...prev, [name]: value }));
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setSuccess(null)

    try {
      // TODO: Implement API endpoint to save user settings
      // For example: await fetch('/api/users/me/settings', { method: 'PUT', body: JSON.stringify(settings) })
      console.log('Saving settings:', settings)
      await new Promise(resolve => setTimeout(resolve, 1000)) // Simulate API call
      setSuccess('Settings saved successfully!')
    } catch (err) {
      console.error('Failed to save settings:', err)
      setError('Failed to save settings. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  if (status === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
        <BarLoader color="var(--primary-color)" width={150} />
        <p className="mt-4 text-text-secondary">Loading settings...</p>
      </div>
    )
  }

  if (!session) {
    // Should be handled by redirect, but as a fallback
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] card">
        <p className="text-text-secondary mb-4">Please sign in to access settings.</p>
        <button onClick={() => signIn()} className="btn-primary">Sign In</button>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <section className="card">
        <h1 className="text-3xl font-bold text-primary mb-6">Account Settings</h1>
        <p className="text-text-secondary mb-6">Manage your account preferences and settings.</p>

        {error && <div className="bg-red-100 border-l-4 border-error text-error p-4 rounded-md mb-6" role="alert"><p>{error}</p></div>}
        {success && <div className="bg-green-100 border-l-4 border-success text-green-700 p-4 rounded-md mb-6" role="alert"><p>{success}</p></div>}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="language" className="block text-sm font-medium text-text-secondary mb-1">
              Preferred Language
            </label>
            <select
              id="language"
              name="language"
              value={settings.language}
              onChange={handleInputChange}
              className="input"
              disabled={isLoading}
            >
              <option value="en">English</option>
              <option value="ar">Arabic</option>
              {/* Add more languages as supported */}
            </select>
             <p className="text-xs text-gray-500 mt-1">This will set the language for the UI (if multi-language is fully implemented).</p>
          </div>

          <div className="relative flex items-start">
            <div className="flex items-center h-5">
              <input
                id="receiveNotifications"
                name="receiveNotifications"
                type="checkbox"
                checked={settings.receiveNotifications}
                onChange={handleInputChange}
                className="focus:ring-primary h-4 w-4 text-primary border-gray-300 rounded"
                disabled={isLoading}
              />
            </div>
            <div className="ml-3 text-sm">
              <label htmlFor="receiveNotifications" className="font-medium text-text-primary">
                Receive Email Notifications
              </label>
              <p className="text-text-secondary">Get notified about new matches or important updates.</p>
            </div>
          </div>

          {/* Placeholder for Password Change */}
          <div className="pt-4 border-t border-border-color">
             <h3 className="text-lg font-medium text-text-primary">Change Password</h3>
             <p className="text-sm text-text-secondary mt-1 mb-3">For security, password changes are handled through a separate process or your provider.</p>
             {/* Typically, you might link to a forgot password flow or a dedicated change password page if not using OAuth exclusively */}
             <button type="button" className="btn-secondary text-sm" disabled>
                Change Password (Not Implemented)
            </button>
          </div>


          <div className="pt-5">
            <button
              type="submit"
              className="btn-primary min-w-[120px]"
              disabled={isLoading}
            >
              {isLoading ? (
                 <div className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Saving...
                </div>
              ) : (
                'Save Settings'
              )}
            </button>
          </div>
        </form>
      </section>

       <section className="card">
            <h2 className="text-xl font-semibold text-text-primary mb-3">Profile Management</h2>
            <p className="text-text-secondary mb-4">Update your professional information, skills, and documents.</p>
            <Link href="/profile" className="btn-secondary">
                Go to My Profile
            </Link>
        </section>
    </div>
  )
}
