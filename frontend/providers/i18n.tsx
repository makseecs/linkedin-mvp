'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export const I18nProvider = ({ children }) => {
  const router = useRouter()

  useEffect(() => {
    const lang = navigator.language.startsWith('ar') ? 'ar' : 'en'
    router.push(`/${lang}`)
  }, [])

  return <>{children}</>
}
