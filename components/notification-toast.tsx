"use client"

import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Bell, X, User, DollarSign } from "lucide-react"
import { useNotifications } from "@/hooks/use-notifications"
import { useAuth } from "@/components/auth-context"

export function NotificationToast() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications()
  const { user, isOwner } = useAuth()
  const [showToasts, setShowToasts] = useState(false)
  const [displayedNotifications, setDisplayedNotifications] = useState<string[]>([])

  // Show toasts for new notifications when owner logs in
   useEffect(() => {
    if (isOwner() && unreadCount > 0) {
      const unreadNotifications = notifications.filter((n) => !n.read && !displayedNotifications.includes(n.id))

      if (unreadNotifications.length > 0) {
        setShowToasts(true)

        // Mark notifications as displayed
        setDisplayedNotifications((prev) => [...prev, ...unreadNotifications.map((n) => n.id)])

        // Auto-hide toasts after 5 seconds
        setTimeout(() => {
          setShowToasts(false)
        }, 35000)
      }
    }
  }, [notifications, unreadCount, isOwner, displayedNotifications])

  // Reset displayed notifications when user changes
  useEffect(() => {
    setDisplayedNotifications([])
  }, [user?.id])

  if (!isOwner() || !showToasts || unreadCount === 0) {
    return null
  }

  const unreadNotifications = notifications.filter((n) => !n.read).slice(0, 3) // Show max 3 toasts

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
      {unreadNotifications.map((notification) => (
        <Card key={notification.id} className="bg-primary text-primary-foreground shadow-lg border-primary">
          <CardContent className="p-4">
            <div className="flex items-start justify-between space-x-2">
              <div className="flex items-start space-x-2 flex-1">
                <div className="flex-shrink-0 mt-0.5">
                  {notification.type === "sale" ? <DollarSign className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{notification.title}</p>
                  <p className="text-xs opacity-90 mt-1">{notification.message}</p>
                  {notification.staffName && (
                    <div className="flex items-center space-x-1 mt-2">
                      <User className="h-3 w-3" />
                      <span className="text-xs">{notification.staffName}</span>
                      {notification.saleAmount && (
                        <Badge variant="secondary" className="text-xs ml-2">
                          ₦{notification.saleAmount.toLocaleString()}
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-primary-foreground hover:bg-primary-foreground/20"
                onClick={() => {
                  markAsRead(notification.id)
                  setShowToasts(false)
                }}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      {unreadCount > 3 && (
        <Card className="bg-muted">
          <CardContent className="p-3 text-center">
            <p className="text-sm text-muted-foreground">+{unreadCount - 3} more notifications</p>
            <Button
              variant="ghost"
              size="sm"
              className="mt-1 h-6 text-xs"
              onClick={() => {
                markAllAsRead()
                setShowToasts(false)
              }}
            >
              Mark all as read
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
