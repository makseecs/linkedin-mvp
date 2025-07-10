import React from 'react'
import '../styles/globals.css'
import { Inter } from 'next/font/google'
import { NextAuthProvider } from '../providers/auth'
import { I18nProvider } from '../providers/i18n'
import Navbar from '../components/Navbar' // Import Navbar

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' }) // Add variable for Tailwind

export const metadata = {
  title: 'LinkedIn MVP - Production Ready', // Updated title
  description: 'AI-enhanced profile matching platform for professionals.', // Updated description
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} font-sans`}> {/* Apply font variable */}
      <body className="bg-accent text-text-primary flex flex-col min-h-screen">
        <NextAuthProvider>
          <I18nProvider>
            <Navbar /> {/* Add Navbar to the layout */}
            <main className="flex-grow container mx-auto px-4 py-8"> {/* Add main content area with container styling */}
              {children}
            </main>
            <footer className="bg-white border-t border-border-color py-6 text-center text-text-secondary"> {/* Add a simple footer */}
              <p>&copy; {new Date().getFullYear()} LinkedIn MVP. All rights reserved.</p>
            </footer>
          </I18nProvider>
        </NextAuthProvider>
      </body>
    </html>
  )
}
