import React from 'react'

type ProfileProps = {
  name: string
  headline: string
  skills: string[]
  photoUrl?: string
  cvUrl?: string
  language?: string // Consider making this more robust, e.g., an enum or specific type
}

export default function ProfileCard({
  name,
  headline,
  skills,
  photoUrl,
  cvUrl,
  language,
}: ProfileProps) {
  // Placeholder image if no photoUrl is provided
  const displayPhotoUrl = photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0A66C2&color=fff&size=128`

  return (
    <div className="card flex flex-col items-center text-center sm:flex-row sm:text-left sm:items-start space-y-4 sm:space-y-0 sm:space-x-6">
      <img
        src={displayPhotoUrl}
        alt={`${name}'s photo`}
        className="w-24 h-24 object-cover rounded-full border-2 border-primary shadow-sm sm:w-32 sm:h-32"
      />
      <div className="flex-grow">
        <h3 className="text-xl font-bold text-primary">{name}</h3>
        <p className="text-md text-text-secondary">{headline}</p>
        {language && (
          <p className="text-xs text-gray-500 italic mt-1">
            {language === 'ar' ? '🇸🇦 Arabic Speaking' : '🇺🇸 English Speaking'}
          </p>
        )}
        <div className="mt-3">
          <h4 className="text-sm font-semibold text-text-primary mb-1">Skills:</h4>
          {skills && skills.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="bg-blue-100 text-primary text-xs font-semibold px-2.5 py-0.5 rounded-full"
                >
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-text-secondary italic">No skills listed.</p>
          )}
        </div>
        {cvUrl && (
          <div className="mt-4">
            <a
              href={cvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary text-sm inline-flex items-center"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              View CV
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
