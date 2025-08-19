// IndexedDB wrapper for offline data storage
interface DBSchema {
  products: Product[]
  sales: Sale[]
  pendingSync: PendingSyncItem[]
  lastSync: { timestamp: number }
}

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
  items: CartItem[]
  total: number
  paymentMethod: "cash" | "transfer" | "pos"
  timestamp: Date
  receiptNumber: string
  syncStatus?: "synced" | "pending"
}

interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  sku: string
}

interface PendingSyncItem {
  id: string
  type: "product" | "sale" | "inventory"
  action: "create" | "update" | "delete"
  data: any
  timestamp: number
}

class OfflineDB {
  private dbName = "pos-offline-db"
  private version = 1
  private db: IDBDatabase | null = null

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        this.db = request.result
        resolve()
      }

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result

        // Products store
        if (!db.objectStoreNames.contains("products")) {
          const productsStore = db.createObjectStore("products", { keyPath: "id" })
          productsStore.createIndex("sku", "sku", { unique: true })
          productsStore.createIndex("syncStatus", "syncStatus")
        }

        // Sales store
        if (!db.objectStoreNames.contains("sales")) {
          const salesStore = db.createObjectStore("sales", { keyPath: "id" })
          salesStore.createIndex("timestamp", "timestamp")
          salesStore.createIndex("syncStatus", "syncStatus")
        }

        // Pending sync store
        if (!db.objectStoreNames.contains("pendingSync")) {
          const pendingSyncStore = db.createObjectStore("pendingSync", { keyPath: "id" })
          pendingSyncStore.createIndex("type", "type")
          pendingSyncStore.createIndex("timestamp", "timestamp")
        }

        // Last sync store
        if (!db.objectStoreNames.contains("lastSync")) {
          db.createObjectStore("lastSync", { keyPath: "id" })
        }
      }
    })
  }

  async getProducts(): Promise<Product[]> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["products"], "readonly")
      const store = transaction.objectStore("products")
      const request = store.getAll()

      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(request.error)
    })
  }

  async saveProducts(products: Product[]): Promise<void> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["products"], "readwrite")
      const store = transaction.objectStore("products")

      products.forEach((product) => {
        store.put({ ...product, lastModified: Date.now() })
      })

      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
    })
  }

  async getSales(): Promise<Sale[]> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["sales"], "readonly")
      const store = transaction.objectStore("sales")
      const request = store.getAll()

      request.onsuccess = () => {
        const sales = request.result || []
        // Convert timestamp strings back to Date objects
        const processedSales = sales.map((sale) => ({
          ...sale,
          timestamp: new Date(sale.timestamp),
        }))
        resolve(processedSales)
      }
      request.onerror = () => reject(request.error)
    })
  }

  async saveSale(sale: Sale): Promise<void> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["sales", "pendingSync"], "readwrite")
      const salesStore = transaction.objectStore("sales")
      const pendingSyncStore = transaction.objectStore("pendingSync")

      // Save sale with pending sync status
      const saleToSave = { ...sale, syncStatus: "pending" as const }
      salesStore.put(saleToSave)

      // Add to pending sync queue
      const pendingItem: PendingSyncItem = {
        id: `sale-${sale.id}`,
        type: "sale",
        action: "create",
        data: saleToSave,
        timestamp: Date.now(),
      }
      pendingSyncStore.put(pendingItem)

      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
    })
  }

  async addToPendingSync(item: PendingSyncItem): Promise<void> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["pendingSync"], "readwrite")
      const store = transaction.objectStore("pendingSync")

      store.put(item)

      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
    })
  }

  async getPendingSyncItems(): Promise<PendingSyncItem[]> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["pendingSync"], "readonly")
      const store = transaction.objectStore("pendingSync")
      const request = store.getAll()

      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(request.error)
    })
  }

  async clearPendingSyncItem(id: string): Promise<void> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["pendingSync"], "readwrite")
      const store = transaction.objectStore("pendingSync")

      store.delete(id)

      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
    })
  }

  async updateLastSync(): Promise<void> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["lastSync"], "readwrite")
      const store = transaction.objectStore("lastSync")

      store.put({ id: "lastSync", timestamp: Date.now() })

      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
    })
  }

  async getLastSync(): Promise<number> {
    if (!this.db) throw new Error("Database not initialized")

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["lastSync"], "readonly")
      const store = transaction.objectStore("lastSync")
      const request = store.get("lastSync")

      request.onsuccess = () => {
        const result = request.result
        resolve(result ? result.timestamp : 0)
      }
      request.onerror = () => reject(request.error)
    })
  }
}

export const offlineDB = new OfflineDB()
