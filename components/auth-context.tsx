"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

interface User {
  id: string
  name: string
  email: string
  role: "owner" | "staff"
  createdAt: Date
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<boolean>
  logout: () => void
  isOwner: () => boolean
  isStaff: () => boolean
  isAuthenticated: () => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Default users for demo
const defaultUsers: (User & { password: string })[] = [
  {
    id: "1",
    name: "John Doe",
    email: "owner@shop.com",
    password: "owner123",
    role: "owner",
    createdAt: new Date(),
  },
  {
    id: "2",
    name: "Jane Smith",
    email: "staff@shop.com",
    password: "staff123",
    role: "staff",
    createdAt: new Date(),
  },
]

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const getAllUsers = (): (User & { password: string })[] => {
    try {
      console.log("[v0] Loading users from localStorage...")
      const storedUsers = localStorage.getItem("pos_users")
      console.log("[v0] Raw stored users:", storedUsers)

      if (!storedUsers) {
        console.log("[v0] No stored users, using defaults")
        return defaultUsers
      }

      const parsedUsers = JSON.parse(storedUsers)
      console.log("[v0] Parsed users:", parsedUsers)

      const userMap = new Map<string, User & { password: string }>()

      // First add default users
      defaultUsers.forEach((user) => {
        userMap.set(user.email, user)
      })

      // Then add/override with localStorage users that have passwords
      parsedUsers.forEach((user: any) => {
        if (user.password) {
          userMap.set(user.email, {
            ...user,
            createdAt: new Date(user.createdAt),
          })
        }
      })

      const allUsers = Array.from(userMap.values())
      console.log("[v0] Final users for login:", allUsers)
      console.log(
        "[v0] Users with passwords:",
        allUsers.map((u) => ({ email: u.email, hasPassword: !!u.password })),
      )

      return allUsers
    } catch (error) {
      console.error("Error loading users:", error)
      return defaultUsers
    }
  }

  useEffect(() => {
    // Check for stored user session
    const storedUser = localStorage.getItem("pos_user")
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser))
      } catch (error) {
        localStorage.removeItem("pos_user")
      }
    }
    setIsLoading(false)
  }, [])

  const login = async (email: string, password: string): Promise<boolean> => {
    console.log("[v0] Login attempt:", { email, password })

    const allUsers = getAllUsers()
    console.log(
      "[v0] Checking against users:",
      allUsers.map((u) => ({ email: u.email, hasPassword: !!u.password })),
    )

    const foundUser = allUsers.find((u) => u.email === email && u.password === password)
    console.log("[v0] Found user:", foundUser ? "Yes" : "No")

    if (foundUser) {
      const { password: _, ...userWithoutPassword } = foundUser
      setUser(userWithoutPassword)
      localStorage.setItem("pos_user", JSON.stringify(userWithoutPassword))
      return true
    }

    return false
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem("pos_user")
  }

  const isOwner = () => user?.role === "owner"
  const isStaff = () => user?.role === "staff"
  const isAuthenticated = () => user !== null

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isOwner,
        isStaff,
        isAuthenticated,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
