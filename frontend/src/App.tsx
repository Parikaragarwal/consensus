import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './hooks/useAuth'
import { ToastProvider } from './components/ui/ToastContext'
import Shell from './components/layout/Shell'

import Landing from './pages/Landing'
import Login from './pages/Login'
import CreatePoll from './pages/CreatePoll'
import CreateSurvey from './pages/CreateSurvey'
import PollView from './pages/PollView'
import Analytics from './pages/Analytics'
import SurveyView from './pages/SurveyView'
import Profile from './pages/Profile'
import PollManage from './pages/PollManage'
import PrivacyPolicy from './pages/PrivacyPolicy'
import TermsOfService from './pages/TermsOfService'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <ToastProvider>
          <Shell>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route
                path="/polls/new"
                element={
                  <ProtectedRoute>
                    <CreatePoll />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/surveys/new"
                element={
                  <ProtectedRoute>
                    <CreateSurvey />
                  </ProtectedRoute>
                }
              />
              <Route path="/polls/:id" element={<PollView />} />
              <Route
                path="/polls/:id/manage"
                element={
                  <ProtectedRoute>
                    <PollManage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/polls/:id/edit"
                element={
                  <ProtectedRoute>
                    <PollManage />
                  </ProtectedRoute>
                }
              />
              <Route path="/polls/:id/analytics" element={<Analytics />} />
              <Route path="/surveys/:id" element={<SurveyView />} />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/data-policy" element={<PrivacyPolicy />} />
              <Route path="/terms" element={<TermsOfService />} />
              <Route path="/terms-of-service" element={<TermsOfService />} />
              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Shell>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
