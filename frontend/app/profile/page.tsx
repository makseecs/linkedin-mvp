'use client'

import { useState } from 'react'

export default function ProfilePage() {
  const [form, setForm] = useState({
    name: '',
    headline: '',
    skills: '',
    experience: '',
    summary: '',
    language: 'en',
  })
  const [photo, setPhoto] = useState(null as File | null)
  const [cv, setCv] = useState(null as File | null)

  const handleSubmit = async () => {
    let photoUrl = ''
    let cvUrl = ''

    if (photo) {
      const formData = new FormData()
      formData.append('file', photo)
      const res = await fetch('http://localhost:8000/upload/photo', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      photoUrl = data.url
    }

    if (cv) {
      const formData = new FormData()
      formData.append('file', cv)
      const res = await fetch('http://localhost:8000/upload/cv', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      cvUrl = data.url
    }

    await fetch('http://localhost:8000/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        skills: form.skills.split(',').map(s => s.trim()),
        photoUrl,
        cvUrl,
      }),
    })

    alert('Profile created successfully!')
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-4">
      <h2 className="text-2xl font-semibold">Create Profile</h2>
      <input className="input" placeholder="Name" onChange={e => setForm({ ...form, name: e.target.value })} />
      <input className="input" placeholder="Headline" onChange={e => setForm({ ...form, headline: e.target.value })} />
      <input className="input" placeholder="Skills (comma-separated)" onChange={e => setForm({ ...form, skills: e.target.value })} />
      <textarea className="input" placeholder="Experience" onChange={e => setForm({ ...form, experience: e.target.value })} />
      <textarea className="input" placeholder="Summary" onChange={e => setForm({ ...form, summary: e.target.value })} />
      <select className="input" onChange={e => setForm({ ...form, language: e.target.value })}>
        <option value="en">English</option>
        <option value="ar">Arabic</option>
      </select>
      <input type="file" onChange={e => setPhoto(e.target.files?.[0] || null)} />
      <input type="file" onChange={e => setCv(e.target.files?.[0] || null)} />
      <button className="btn-primary" onClick={handleSubmit}>Submit</button>
    </div>
  )
}
