'use client'

import { useEffect, useState } from 'react'

export default function AdminPage() {
  type User = {
    name: string
    headline: string
    skills: string[]
  }
  const [users, setUsers] = useState<User[]>([])

  const fetchUsers = async () => {
    const res = await fetch('http://localhost:8000/users')
    const data = await res.json()
    setUsers(data)
  }

  const deleteUser = async (name: string) => {
    await fetch(`http://localhost:8000/users/${name}`, { method: 'DELETE' })
    fetchUsers()
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Admin Dashboard</h2>
      <div className="space-y-3">
        {users.map((u, i) => (
          <div key={i} className="border p-3 rounded shadow-sm flex justify-between">
            <div>
              <p className="font-bold">{u.name}</p>
              <p className="text-sm">{u.headline}</p>
              <p className="text-xs text-gray-500">{u.skills.join(', ')}</p>
            </div>
            <button onClick={() => deleteUser(u.name)} className="text-red-600 hover:underline">Delete</button>
          </div>
        ))}
      </div>
    </div>
  )
}
