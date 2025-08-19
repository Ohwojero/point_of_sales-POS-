"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import {
  ShoppingCart,
  Package,
  BarChart3,
  Plus,
  Minus,
  Trash2,
  Search,
  AlertTriangle,
  Receipt,
  LogOut,
  User,
  Users,
  Smartphone,
  Menu,
  X,
} from "lucide-react"
import { ProductForm } from "@/components/product-form"
import { InventoryView } from "@/components/inventory-view"
import { SalesView } from "@/components/sales-view"
import { PaymentModal } from "@/components/payment-modal"
import { UserManagement } from "@/components/user-management"
import { SyncStatusIndicator, OfflineNotification } from "@/components/sync-status-indicator"
import { useAuth } from "@/components/auth-context"
import { useOfflineSync } from "@/hooks/use-offline-sync"
import { useNotifications } from "@/hooks/use-notifications"
import { NotificationToast } from "@/components/notification-toast"
import { ExternalIntegrations } from "@/components/external-integrations"

interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  sku: string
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
  staffId: string
  staffName: string
}

export function POSInterface() {
  const [cart, setCart] = useState<CartItem[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [activeTab, setActiveTab] = useState("sales")
  const [showProductForm, setShowProductForm] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [discount, setDiscount] = useState(0)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false)

  const { user, logout, isOwner, isStaff } = useAuth()
  const { addNotification } = useNotifications()
  const { syncStatus, products, sales, saveProductOffline, saveSaleOffline, triggerSync, resolveConflicts } =
    useOfflineSync()

  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const addToCart = (product: Product) => {
    if (product.stock === 0) return

    const existingItem = cart.find((item) => item.id === product.id)
    if (existingItem) {
      setCart(
        cart.map((item) =>
          item.id === product.id ? { ...item, quantity: Math.min(item.quantity + 1, product.stock) } : item,
        ),
      )
    } else {
      setCart([
        ...cart,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          quantity: 1,
          sku: product.sku,
        },
      ])
    }
  }

  const updateQuantity = (id: string, newQuantity: number) => {
    if (newQuantity === 0) {
      setCart(cart.filter((item) => item.id !== id))
    } else {
      setCart(cart.map((item) => (item.id === id ? { ...item, quantity: newQuantity } : item)))
    }
  }

  const removeFromCart = (id: string) => {
    setCart(cart.filter((item) => item.id !== id))
  }

  const getSubtotal = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0)
  }

  const getTotalAmount = () => {
    return getSubtotal() - discount
  }

  const getStockBadgeColor = (stock: number) => {
    if (stock === 0) return "bg-destructive text-destructive-foreground"
    if (stock <= 10) return "bg-chart-2 text-foreground"
    return "bg-chart-1 text-foreground"
  }

  const completeSale = async (paymentMethod: "cash" | "transfer" | "pos") => {
    if (cart.length === 0) return

    // Generate receipt number
    const receiptNumber = `RCP-${Date.now()}`
    const saleAmount = getTotalAmount()

    // Create sale record
    const newSale: Sale = {
      id: Date.now().toString(),
      items: [...cart],
      total: saleAmount,
      paymentMethod,
      timestamp: new Date(),
      receiptNumber,
      syncStatus: "pending",
      staffId: user?.id || "",
      staffName: user?.name || "Unknown Staff",
    }

    if (user?.role === "staff" && user?.name && user?.id) {
      try {
        const staffName = user.name || "Unknown Staff"
        const formattedAmount = saleAmount.toLocaleString()

        addNotification({
          type: "sale",
          title: "New Sale Completed",
          message: staffName + " completed a sale of N" + formattedAmount,
          staffId: user.id,
          staffName: staffName,
          saleAmount: saleAmount,
        })
        console.log("[v0] Staff sale notification created for owner")
      } catch (error) {
        console.error("[v0] Error creating notification:", error)
      }
    }

    // Update inventory locally and save offline
    const updatedProducts = products.map((product) => {
      const cartItem = cart.find((item) => item.id === product.id)
      if (cartItem) {
        const updatedProduct = { ...product, stock: product.stock - cartItem.quantity }
        saveProductOffline(updatedProduct) // Save each updated product
        return updatedProduct
      }
      return product
    })

    // Save sale offline
    await saveSaleOffline(newSale)

    setCart([])
    setDiscount(0)
    setShowPaymentModal(false)

    // Show success message with offline indicator
    const offlineMessage = !syncStatus.isOnline ? " (Saved offline - will sync when online)" : ""
    alert(
      `Sale completed successfully!${offlineMessage}\nReceipt: ${receiptNumber}\nTotal: ₦${getTotalAmount().toLocaleString()}`,
    )
  }

  const addProduct = async (productData: Omit<Product, "id">) => {
    const newProduct: Product = {
      ...productData,
      id: Date.now().toString(),
      syncStatus: "pending",
    }

    await saveProductOffline(newProduct)
    setShowProductForm(false)
  }

  const updateProduct = async (updatedProduct: Product) => {
    await saveProductOffline(updatedProduct)
    setEditingProduct(null)
    setShowProductForm(false)
  }

  const deleteProduct = async (productId: string) => {
    // In a real app, this would add a delete action to pending sync
    console.log("[v0] Delete product offline:", productId)
  }

  const updateStock = async (productId: string, newStock: number) => {
    const product = products.find((p) => p.id === productId)
    if (product) {
      await saveProductOffline({ ...product, stock: newStock })
    }
  }

  const getLowStockProducts = () => {
    return products.filter((p) => p.stock <= 10 && p.stock > 0)
  }

  const getOutOfStockProducts = () => {
    return products.filter((p) => p.stock === 0)
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case "inventory":
        if (!isOwner() && !isStaff()) {
          return (
            <div className="p-6">
              <Card>
                <CardContent className="p-8 text-center">
                  <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Access Restricted</h3>
                  <p className="text-muted-foreground">You don't have permission to access inventory management.</p>
                </CardContent>
              </Card>
            </div>
          )
        }
        return (
          <InventoryView
            products={products}
            onEditProduct={(product) => {
              if (isOwner()) {
                setEditingProduct(product)
                setShowProductForm(true)
              }
            }}
            onDeleteProduct={isOwner() ? deleteProduct : undefined}
            onUpdateStock={updateStock}
            onAddProduct={isOwner() ? () => setShowProductForm(true) : undefined}
            userRole={user?.role}
          />
        )
      case "reports":
        if (!isOwner() && !isStaff()) {
          return (
            <div className="p-6">
              <Card>
                <CardContent className="p-8 text-center">
                  <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Access Restricted</h3>
                  <p className="text-muted-foreground">You don't have permission to access reports.</p>
                </CardContent>
              </Card>
            </div>
          )
        }
        return <SalesView sales={sales} products={products} userRole={user?.role} />
      case "settings":
        return <UserManagement />
      case "integrations":
        return <ExternalIntegrations />
      default:
        return (
          <div className="flex-1 p-6">
            <OfflineNotification isOnline={syncStatus.isOnline} />

            <div className="mb-6">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h1 className="text-2xl font-bold text-foreground">Point of Sale</h1>
                  <p className="text-sm text-muted-foreground">Welcome back, {user?.name}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <SyncStatusIndicator
                    syncStatus={syncStatus}
                    onSync={triggerSync}
                    onResolveConflicts={resolveConflicts}
                  />

                  {getLowStockProducts().length > 0 && (
                    <Badge variant="outline" className="bg-chart-2 text-foreground">
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      {getLowStockProducts().length} Low Stock
                    </Badge>
                  )}
                  {getOutOfStockProducts().length > 0 && (
                    <Badge variant="destructive">
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      {getOutOfStockProducts().length} Out of Stock
                    </Badge>
                  )}
                </div>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search products by name or SKU..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProducts.map((product) => (
                <Card
                  key={product.id}
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => addToCart(product)}
                >
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-sm font-medium">{product.name}</CardTitle>
                      <div className="flex items-center space-x-1">
                        <Badge className={`text-xs ${getStockBadgeColor(product.stock)}`}>{product.stock}</Badge>
                        {product.syncStatus === "pending" && (
                          <Badge variant="outline" className="text-xs">
                            Pending
                          </Badge>
                        )}
                        {product.syncStatus === "conflict" && (
                          <Badge variant="destructive" className="text-xs">
                            Conflict
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-lg font-bold text-primary">₦{product.price.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                      {product.stock === 0 && (
                        <Badge variant="destructive" className="text-xs">
                          Out of Stock
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )
    }
  }

  return (
    <div className="flex h-screen bg-background">
      <NotificationToast />

      <div className="hidden md:flex w-16 bg-sidebar border-r border-sidebar-border flex-col items-center py-4 space-y-4">
        {/* User Profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="w-12 h-12 rounded-full">
              <Avatar className="w-10 h-10">
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {user?.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <div className="px-2 py-1.5">
              <p className="text-sm font-medium">{user?.name}</p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
              <Badge variant="outline" className="mt-1 text-xs">
                {user?.role === "owner" ? "Owner" : "Staff"}
              </Badge>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setActiveTab("settings")}>
              <User className="h-4 w-4 mr-2" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout} className="text-destructive">
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Separator />

        <Button
          variant={activeTab === "sales" ? "default" : "ghost"}
          size="icon"
          onClick={() => setActiveTab("sales")}
          className="w-12 h-12"
        >
          <ShoppingCart className="h-5 w-5" />
        </Button>

        {(isOwner() || isStaff()) && (
          <Button
            variant={activeTab === "inventory" ? "default" : "ghost"}
            size="icon"
            onClick={() => setActiveTab("inventory")}
            className="w-12 h-12"
          >
            <Package className="h-5 w-5" />
          </Button>
        )}

        {(isOwner() || isStaff()) && (
          <Button
            variant={activeTab === "reports" ? "default" : "ghost"}
            size="icon"
            onClick={() => setActiveTab("reports")}
            className="w-12 h-12"
          >
            <BarChart3 className="h-5 w-5" />
          </Button>
        )}

        {isOwner() && (
          <Button
            variant={activeTab === "settings" ? "default" : "ghost"}
            size="icon"
            onClick={() => setActiveTab("settings")}
            className="w-12 h-12"
          >
            <Users className="h-5 w-5" />
          </Button>
        )}

        {isOwner() && (
          <Button
            variant={activeTab === "integrations" ? "default" : "ghost"}
            size="icon"
            onClick={() => setActiveTab("integrations")}
            className="w-12 h-12"
          >
            <Smartphone className="h-5 w-5" />
          </Button>
        )}
      </div>

      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetContent side="left" className="w-64 p-0 md:hidden">
          <SheetHeader className="p-4 border-b">
            <div className="flex items-center space-x-3">
              <Avatar className="w-10 h-10">
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {user?.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <SheetTitle className="text-left">{user?.name}</SheetTitle>
                <SheetDescription className="text-left">{user?.email}</SheetDescription>
                <Badge variant="outline" className="mt-1 text-xs">
                  {user?.role === "owner" ? "Owner" : "Staff"}
                </Badge>
              </div>
            </div>
          </SheetHeader>

          <div className="flex flex-col p-4 space-y-2">
            <Button
              variant={activeTab === "sales" ? "default" : "ghost"}
              className="w-full justify-start h-12"
              onClick={() => {
                setActiveTab("sales")
                setIsMobileMenuOpen(false)
              }}
            >
              <ShoppingCart className="h-5 w-5 mr-3" />
              Sales
            </Button>

            {(isOwner() || isStaff()) && (
              <Button
                variant={activeTab === "inventory" ? "default" : "ghost"}
                className="w-full justify-start h-12"
                onClick={() => {
                  setActiveTab("inventory")
                  setIsMobileMenuOpen(false)
                }}
              >
                <Package className="h-5 w-5 mr-3" />
                Inventory
              </Button>
            )}

            {(isOwner() || isStaff()) && (
              <Button
                variant={activeTab === "reports" ? "default" : "ghost"}
                className="w-full justify-start h-12"
                onClick={() => {
                  setActiveTab("reports")
                  setIsMobileMenuOpen(false)
                }}
              >
                <BarChart3 className="h-5 w-5 mr-3" />
                Reports
              </Button>
            )}

            {isOwner() && (
              <Button
                variant={activeTab === "settings" ? "default" : "ghost"}
                className="w-full justify-start h-12"
                onClick={() => {
                  setActiveTab("settings")
                  setIsMobileMenuOpen(false)
                }}
              >
                <Users className="h-5 w-5 mr-3" />
                User Management
              </Button>
            )}

            {isOwner() && (
              <Button
                variant={activeTab === "integrations" ? "default" : "ghost"}
                className="w-full justify-start h-12"
                onClick={() => {
                  setActiveTab("integrations")
                  setIsMobileMenuOpen(false)
                }}
              >
                <Smartphone className="h-5 w-5 mr-3" />
                Integrations
              </Button>
            )}

            <Separator className="my-4" />

            <Button
              variant="ghost"
              className="w-full justify-start h-12 text-destructive hover:text-destructive"
              onClick={logout}
            >
              <LogOut className="h-5 w-5 mr-3" />
              Sign Out
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex-1 flex flex-col md:flex-row">
        <div className="md:hidden flex items-center justify-between p-4 border-b bg-background">
          <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(true)} className="h-10 w-10">
            <Menu className="h-5 w-5" />
          </Button>

          <h1 className="text-lg font-semibold">POS System</h1>

          {activeTab === "sales" && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMobileCartOpen(true)}
              className="h-10 w-10 relative"
            >
              <ShoppingCart className="h-5 w-5" />
              {cart.length > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                  {cart.length}
                </Badge>
              )}
            </Button>
          )}
        </div>

        <div className="flex-1 overflow-auto">
          {activeTab === "sales" ? (
            <div className="p-4 md:p-6">
              <OfflineNotification isOnline={syncStatus.isOnline} />

              <div className="mb-6">
                <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-4 space-y-2 md:space-y-0">
                  <div>
                    <h1 className="text-xl md:text-2xl font-bold text-foreground">Point of Sale</h1>
                    <p className="text-sm text-muted-foreground">Welcome back, {user?.name}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <SyncStatusIndicator
                      syncStatus={syncStatus}
                      onSync={triggerSync}
                      onResolveConflicts={resolveConflicts}
                    />

                    {getLowStockProducts().length > 0 && (
                      <Badge variant="outline" className="bg-chart-2 text-foreground">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        {getLowStockProducts().length} Low Stock
                      </Badge>
                    )}
                    {getOutOfStockProducts().length > 0 && (
                      <Badge variant="destructive">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        {getOutOfStockProducts().length} Out of Stock
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="Search products by name or SKU..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 h-12"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 md:gap-4">
                {filteredProducts.map((product) => (
                  <Card
                    key={product.id}
                    className="cursor-pointer hover:shadow-md transition-shadow active:scale-95 md:active:scale-100"
                    onClick={() => addToCart(product)}
                  >
                    <CardHeader className="pb-2 p-3 md:p-4">
                      <div className="flex justify-between items-start">
                        <CardTitle className="text-sm font-medium line-clamp-2">{product.name}</CardTitle>
                        <div className="flex items-center space-x-1 flex-shrink-0 ml-2">
                          <Badge className={`text-xs ${getStockBadgeColor(product.stock)}`}>{product.stock}</Badge>
                          {product.syncStatus === "pending" && (
                            <Badge variant="outline" className="text-xs">
                              Pending
                            </Badge>
                          )}
                          {product.syncStatus === "conflict" && (
                            <Badge variant="destructive" className="text-xs">
                              Conflict
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-3 md:p-4 pt-0">
                      <div className="space-y-2">
                        <p className="text-lg font-bold text-primary">₦{product.price.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                        {product.stock === 0 && (
                          <Badge variant="destructive" className="text-xs">
                            Out of Stock
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-4 md:p-6">{renderTabContent()}</div>
          )}
        </div>

        {activeTab === "sales" && (
          <div className="hidden md:block w-96 bg-card border-l border-border p-6">
            <h2 className="text-xl font-bold text-card-foreground mb-4">Current Sale</h2>

            <div className="space-y-4 mb-6 max-h-80 overflow-y-auto">
              {cart.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No items in cart</p>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-background rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium text-sm">{item.name}</p>
                      <p className="text-xs text-muted-foreground">₦{item.price.toLocaleString()} each</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-8 w-8 bg-transparent"
                        onClick={(e) => {
                          e.stopPropagation()
                          updateQuantity(item.id, item.quantity - 1)
                        }}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-8 w-8 bg-transparent"
                        onClick={(e) => {
                          e.stopPropagation()
                          updateQuantity(item.id, item.quantity + 1)
                        }}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                      <Button
                        size="icon"
                        variant="destructive"
                        className="h-8 w-8"
                        onClick={(e) => {
                          e.stopPropagation()
                          removeFromCart(item.id)
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <Separator className="my-4" />

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Subtotal:</span>
                  <span className="text-sm">₦{getSubtotal().toLocaleString()}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm">Discount:</span>
                  <Input
                    type="number"
                    value={discount}
                    onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                    className="w-24 h-8 text-right text-sm"
                    placeholder="0"
                  />
                </div>

                <Separator />

                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold">Total:</span>
                  <span className="text-2xl font-bold text-primary">₦{getTotalAmount().toLocaleString()}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Button
                  className="w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground"
                  size="lg"
                  onClick={() => setShowPaymentModal(true)}
                  disabled={cart.length === 0}
                >
                  <Receipt className="h-4 w-4 mr-2" />
                  Process Payment
                </Button>
                <Button
                  variant="outline"
                  className="w-full bg-transparent"
                  onClick={() => {
                    setCart([])
                    setDiscount(0)
                  }}
                  disabled={cart.length === 0}
                >
                  Clear Cart
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <Sheet open={isMobileCartOpen} onOpenChange={setIsMobileCartOpen}>
        <SheetContent side="right" className="w-full sm:w-96 p-0">
          <SheetHeader className="p-4 border-b">
            <div className="flex items-center justify-between">
              <SheetTitle>Current Sale</SheetTitle>
              <Button variant="ghost" size="icon" onClick={() => setIsMobileCartOpen(false)} className="h-8 w-8">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </SheetHeader>

          <div className="flex flex-col h-full">
            <div className="flex-1 p-4 overflow-y-auto">
              <div className="space-y-4 mb-6">
                {cart.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No items in cart</p>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-3 bg-background rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium text-sm">{item.name}</p>
                        <p className="text-xs text-muted-foreground">₦{item.price.toLocaleString()} each</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-9 w-9 bg-transparent"
                          onClick={(e) => {
                            e.stopPropagation()
                            updateQuantity(item.id, item.quantity - 1)
                          }}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-9 w-9 bg-transparent"
                          onClick={(e) => {
                            e.stopPropagation()
                            updateQuantity(item.id, item.quantity + 1)
                          }}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="destructive"
                          className="h-9 w-9"
                          onClick={(e) => {
                            e.stopPropagation()
                            removeFromCart(item.id)
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="border-t p-4 bg-background">
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Subtotal:</span>
                    <span className="text-sm">₦{getSubtotal().toLocaleString()}</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm">Discount:</span>
                    <Input
                      type="number"
                      value={discount}
                      onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                      className="w-24 h-9 text-right text-sm"
                      placeholder="0"
                    />
                  </div>

                  <Separator />

                  <div className="flex justify-between items-center">
                    <span className="text-lg font-bold">Total:</span>
                    <span className="text-xl font-bold text-primary">₦{getTotalAmount().toLocaleString()}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Button
                    className="w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground h-12"
                    onClick={() => {
                      setShowPaymentModal(true)
                      setIsMobileCartOpen(false)
                    }}
                    disabled={cart.length === 0}
                  >
                    <Receipt className="h-4 w-4 mr-2" />
                    Process Payment
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full bg-transparent h-12"
                    onClick={() => {
                      setCart([])
                      setDiscount(0)
                    }}
                    disabled={cart.length === 0}
                  >
                    Clear Cart
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {showProductForm && isOwner() && (
        <ProductForm
          product={editingProduct}
          onSave={editingProduct ? updateProduct : addProduct}
          onCancel={() => {
            setShowProductForm(false)
            setEditingProduct(null)
          }}
        />
      )}

      {showPaymentModal && (
        <PaymentModal total={getTotalAmount()} onPayment={completeSale} onCancel={() => setShowPaymentModal(false)} />
      )}
    </div>
  )
}
