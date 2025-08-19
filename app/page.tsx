"use client"

import { AuthProvider, useAuth } from "@/components/auth-context"
import { NotificationProvider } from "@/hooks/use-notifications"
import { LoginForm } from "@/components/login-form"
import { POSInterface } from "@/components/pos-interface"

function AppContent() {
  const { isAuthenticated } = useAuth()

  if (!isAuthenticated()) {
    return <LoginForm />
  }

  return <POSInterface />
}

export default function Home() {
  return (
    <NotificationProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </NotificationProvider>
  )
}
