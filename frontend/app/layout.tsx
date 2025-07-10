import React from 'react'
import '../styles/globals.css'
import { Inter } from 'next/font/google'
import { NextAuthProvider } from '../providers/auth'
import { I18nProvider } from '../providers/i18n'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'LinkedIn MVP',
  description: 'AI-enhanced profile matching platform',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <NextAuthProvider>
          <I18nProvider>
            {children}
          </I18nProvider>
        </NextAuthProvider>
      </body>
    </html>
  )
}
