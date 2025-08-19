"use client"

import { useState, useEffect, useCallback } from "react"
import { offlineDB } from "@/lib/offline-db"

interface Product {
  id: string
  name: string
  price: number
  cost: number
  stock: number
  sku: string
  lastModified?: number
  syncStatus?: "synced" | "pending" | "conflict"
}

interface Sale {
  id: string
  items: any[]
  total: number
  paymentMethod: "cash" | "transfer" | "pos"
  timestamp: Date
  receiptNumber: string
  syncStatus?: "synced" | "pending"
}

interface SyncStatus {
  isOnline: boolean
  isSyncing: boolean
  lastSync: Date | null
  pendingItems: number
  hasConflicts: boolean
}

export function useOfflineSync() {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    isOnline: navigator.onLine,
    isSyncing: false,
    lastSync: null,
    pendingItems: 0,
    hasConflicts: false,
  })

  const [products, setProducts] = useState<Product[]>([])
  const [sales, setSales] = useState<Sale[]>([])

  // Initialize offline database
  useEffect(() => {
    const initDB = async () => {
      try {
        await offlineDB.init()
        await loadOfflineData()
      } catch (error) {
        console.error("Failed to initialize offline database:", error)
      }
    }

    initDB()
  }, [])

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setSyncStatus((prev) => ({ ...prev, isOnline: true }))
      syncWithServer()
    }

    const handleOffline = () => {
      setSyncStatus((prev) => ({ ...prev, isOnline: false }))
    }

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)

    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  // Load data from offline storage
  const loadOfflineData = async () => {
    try {
      const [offlineProducts, offlineSales, lastSyncTime, pendingItems] = await Promise.all([
        offlineDB.getProducts(),
        offlineDB.getSales(),
        offlineDB.getLastSync(),
        offlineDB.getPendingSyncItems(),
      ])

      setProducts(offlineProducts)
      setSales(offlineSales)
      setSyncStatus((prev) => ({
        ...prev,
        lastSync: lastSyncTime ? new Date(lastSyncTime) : null,
        pendingItems: pendingItems.length,
        hasConflicts: offlineProducts.some((p) => p.syncStatus === "conflict"),
      }))
    } catch (error) {
      console.error("Failed to load offline data:", error)
    }
  }

  // Save product changes offline
  const saveProductOffline = async (product: Product) => {
    try {
      const updatedProduct = {
        ...product,
        lastModified: Date.now(),
        syncStatus: "pending" as const,
      }

      const updatedProducts = products.map((p) => (p.id === product.id ? updatedProduct : p))

      if (!products.find((p) => p.id === product.id)) {
        updatedProducts.push(updatedProduct)
      }

      setProducts(updatedProducts)
      await offlineDB.saveProducts(updatedProducts)

      // Add to pending sync
      await offlineDB.addToPendingSync({
        id: `product-${product.id}`,
        type: "product",
        action: products.find((p) => p.id === product.id) ? "update" : "create",
        data: updatedProduct,
        timestamp: Date.now(),
      })

      setSyncStatus((prev) => ({ ...prev, pendingItems: prev.pendingItems + 1 }))
    } catch (error) {
      console.error("Failed to save product offline:", error)
    }
  }

  // Save sale offline
  const saveSaleOffline = async (sale: Sale) => {
    try {
      const updatedSales = [sale, ...sales]
      setSales(updatedSales)
      await offlineDB.saveSale(sale)
      setSyncStatus((prev) => ({ ...prev, pendingItems: prev.pendingItems + 1 }))
    } catch (error) {
      console.error("Failed to save sale offline:", error)
    }
  }

  // Sync with server
  const syncWithServer = async () => {
    if (!syncStatus.isOnline || syncStatus.isSyncing) return

    setSyncStatus((prev) => ({ ...prev, isSyncing: true }))

    try {
      const pendingItems = await offlineDB.getPendingSyncItems()

      // Simulate server sync (in real app, this would be API calls)
      for (const item of pendingItems) {
        console.log(`[v0] Syncing ${item.type} ${item.action}:`, item.data)

        // Simulate network delay
        await new Promise((resolve) => setTimeout(resolve, 500))

        // Mark as synced and remove from pending
        await offlineDB.clearPendingSyncItem(item.id)

        // Update local data sync status
        if (item.type === "product") {
          setProducts((prev) => prev.map((p) => (p.id === item.data.id ? { ...p, syncStatus: "synced" } : p)))
        } else if (item.type === "sale") {
          setSales((prev) => prev.map((s) => (s.id === item.data.id ? { ...s, syncStatus: "synced" } : s)))
        }
      }

      await offlineDB.updateLastSync()

      setSyncStatus((prev) => ({
        ...prev,
        isSyncing: false,
        lastSync: new Date(),
        pendingItems: 0,
        hasConflicts: false,
      }))

      console.log("[v0] Sync completed successfully")
    } catch (error) {
      console.error("Sync failed:", error)
      setSyncStatus((prev) => ({ ...prev, isSyncing: false }))
    }
  }

  // Manual sync trigger
  const triggerSync = useCallback(() => {
    if (syncStatus.isOnline) {
      syncWithServer()
    }
  }, [syncStatus.isOnline])

  // Resolve conflicts (simple last-write-wins strategy)
  const resolveConflicts = async () => {
    try {
      const conflictedProducts = products.filter((p) => p.syncStatus === "conflict")

      for (const product of conflictedProducts) {
        await saveProductOffline({ ...product, syncStatus: "pending" })
      }

      setSyncStatus((prev) => ({ ...prev, hasConflicts: false }))
    } catch (error) {
      console.error("Failed to resolve conflicts:", error)
    }
  }

  return {
    syncStatus,
    products,
    sales,
    saveProductOffline,
    saveSaleOffline,
    triggerSync,
    resolveConflicts,
    loadOfflineData,
  }
}
