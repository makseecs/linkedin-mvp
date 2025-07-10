'use client'
import { signIn } from 'next-auth/react'

export default function LoginPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6">
      <h1 className="text-2xl mb-4">Login</h1>
      <button className="btn-primary" onClick={() => signIn()}>Sign In</button>
    </div>
  )
}
