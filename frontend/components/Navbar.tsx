'use client'

import { signOut, useSession } from 'next-auth/react'
import Link from 'next/link'

export default function Navbar() {
  const { data: session } = useSession()

  return (
    <nav className="flex justify-between items-center px-6 py-4 border-b shadow-sm bg-white">
      <Link href="/" className="text-xl font-bold">LinkedIn MVP</Link>
      <div>
        {session ? (
          <>
            <span className="mr-4">{session.user?.email}</span>
            <button onClick={() => signOut()} className="btn-primary">Sign Out</button>
          </>
        ) : (
          <Link href="/login" className="btn-primary">Login</Link>
        )}
      </div>
    </nav>
  )
}
