import React from 'react'

type ProfileProps = {
  name: string
  headline: string
  skills: string[]
  photoUrl?: string
  cvUrl?: string
  language?: string
}

export default function ProfileCard({
  name,
  headline,
  skills,
  photoUrl,
  cvUrl,
  language
}: ProfileProps) {
  return (
    <div className="border rounded-lg shadow-sm p-4 bg-white space-y-2">
      {photoUrl && (
        <img
          src={photoUrl}
          alt={`${name}'s photo`}
          className="w-20 h-20 object-cover rounded-full mb-2"
        />
      )}
      <h3 className="text-lg font-bold">{name}</h3>
      <p className="text-sm text-gray-700">{headline}</p>
      <p className="text-xs text-gray-500 italic">{language === 'ar' ? '🇸🇦 Arabic' : '🇺🇸 English'}</p>
      <div className="text-sm text-blue-600">
        Skills: <span className="text-gray-800">{skills.join(', ')}</span>
      </div>
      {cvUrl && (
        <a
          href={cvUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-green-600 hover:underline"
        >
          📄 View CV
        </a>
      )}
    </div>
  )
}
