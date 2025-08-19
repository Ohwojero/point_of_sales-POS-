"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { WifiOff, RefreshCw, AlertTriangle, CheckCircle, Clock } from "lucide-react"

interface SyncStatus {
  isOnline: boolean
  isSyncing: boolean
  lastSync: Date | null
  pendingItems: number
  hasConflicts: boolean
}

interface SyncStatusIndicatorProps {
  syncStatus: SyncStatus
  onSync: () => void
  onResolveConflicts?: () => void
}

export function SyncStatusIndicator({ syncStatus, onSync, onResolveConflicts }: SyncStatusIndicatorProps) {
  const { isOnline, isSyncing, lastSync, pendingItems, hasConflicts } = syncStatus

  const getStatusColor = () => {
    if (!isOnline) return "bg-destructive text-destructive-foreground"
    if (hasConflicts) return "bg-chart-2 text-foreground"
    if (pendingItems > 0) return "bg-chart-2 text-foreground"
    return "bg-chart-1 text-foreground"
  }

  const getStatusText = () => {
    if (!isOnline) return "Offline"
    if (isSyncing) return "Syncing..."
    if (hasConflicts) return "Conflicts"
    if (pendingItems > 0) return `${pendingItems} Pending`
    return "Synced"
  }

  const getStatusIcon = () => {
    if (!isOnline) return <WifiOff className="h-3 w-3" />
    if (isSyncing) return <RefreshCw className="h-3 w-3 animate-spin" />
    if (hasConflicts) return <AlertTriangle className="h-3 w-3" />
    if (pendingItems > 0) return <Clock className="h-3 w-3" />
    return <CheckCircle className="h-3 w-3" />
  }

  return (
    <div className="flex items-center space-x-2">
      <Badge className={`${getStatusColor()} text-xs flex items-center space-x-1`}>
        {getStatusIcon()}
        <span>{getStatusText()}</span>
      </Badge>

      {isOnline && !isSyncing && pendingItems > 0 && (
        <Button size="sm" variant="outline" onClick={onSync} className="h-6 px-2 text-xs bg-transparent">
          <RefreshCw className="h-3 w-3 mr-1" />
          Sync
        </Button>
      )}

      {hasConflicts && onResolveConflicts && (
        <Button size="sm" variant="destructive" onClick={onResolveConflicts} className="h-6 px-2 text-xs">
          <AlertTriangle className="h-3 w-3 mr-1" />
          Resolve
        </Button>
      )}

      {lastSync && <span className="text-xs text-muted-foreground">Last sync: {lastSync.toLocaleTimeString()}</span>}
    </div>
  )
}

export function OfflineNotification({ isOnline }: { isOnline: boolean }) {
  if (isOnline) return null

  return (
    <Card className="mb-4 border-destructive">
      <CardContent className="p-4">
        <div className="flex items-center space-x-2">
          <WifiOff className="h-5 w-5 text-destructive" />
          <div>
            <p className="font-medium text-destructive">You're offline</p>
            <p className="text-sm text-muted-foreground">
              Your data is being saved locally and will sync when you're back online.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
