import { useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import PuzzleBackdrop from './PuzzleBackdrop'
import Navbar from './Navbar'
import ThemeStudio from '../ui/ThemeStudio'

interface ShellProps {
  children: ReactNode
}

const FOCUS_MODE_ROUTES = ['/analytics', '/new', '/profile']

export default function Shell({ children }: ShellProps) {
  const { pathname } = useLocation()

  const isFocusMode = FOCUS_MODE_ROUTES.some(r => pathname.includes(r))

  return (
    <>
      {/* Fixed background */}
      <PuzzleBackdrop />

      {/* Veil */}
      <div
        className={isFocusMode ? 'focus-mode' : ''}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1,
          pointerEvents: 'none',
        }}
      />

      {/* Navbar */}
      <Navbar />

      {/* Page content */}
      <main
        style={{
          position: 'relative',
          zIndex: 2,
          minHeight: '100vh',
        }}
      >
        {children}
      </main>

      {/* Live Interactive Theme Studio (Floating Color Lab) */}
      <ThemeStudio />
    </>
  )
}
