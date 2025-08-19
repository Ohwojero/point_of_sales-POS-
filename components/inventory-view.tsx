"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Edit, Trash2, Search, AlertTriangle, Package } from "lucide-react"

interface Product {
  id: string
  name: string
  price: number
  cost: number
  stock: number
  sku: string
}

interface InventoryViewProps {
  products: Product[]
  onEditProduct: (product: Product) => void
  onDeleteProduct: (productId: string) => void
  onUpdateStock: (productId: string, newStock: number) => void
  onAddProduct: () => void
}

export function InventoryView({
  products,
  onEditProduct,
  onDeleteProduct,
  onUpdateStock,
  onAddProduct,
}: InventoryViewProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [stockUpdates, setStockUpdates] = useState<Record<string, string>>({})

  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const getStockStatus = (stock: number) => {
    if (stock === 0) return { label: "Out of Stock", color: "bg-destructive text-destructive-foreground" }
    if (stock <= 10) return { label: "Low Stock", color: "bg-chart-2 text-foreground" }
    return { label: "In Stock", color: "bg-chart-1 text-foreground" }
  }

  const handleStockUpdate = (productId: string, newStock: string) => {
    const stockValue = Number.parseInt(newStock)
    if (!isNaN(stockValue) && stockValue >= 0) {
      onUpdateStock(productId, stockValue)
      setStockUpdates({ ...stockUpdates, [productId]: "" })
    }
  }

  const getTotalValue = () => {
    return products.reduce((total, product) => total + product.cost * product.stock, 0)
  }

  const getLowStockCount = () => {
    return products.filter((p) => p.stock <= 10 && p.stock > 0).length
  }

  const getOutOfStockCount = () => {
    return products.filter((p) => p.stock === 0).length
  }

  return (
    <div className="flex-1 p-6">
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold text-foreground">Inventory Management</h1>
          <Button onClick={onAddProduct} className="bg-secondary hover:bg-secondary/90">
            <Plus className="h-4 w-4 mr-2" />
            Add Product
          </Button>
        </div>

        {/* Inventory Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Package className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Total Products</p>
                  <p className="text-2xl font-bold">{products.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="h-5 w-5 text-chart-2" />
                <div>
                  <p className="text-sm text-muted-foreground">Low Stock</p>
                  <p className="text-2xl font-bold">{getLowStockCount()}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                <div>
                  <p className="text-sm text-muted-foreground">Out of Stock</p>
                  <p className="text-2xl font-bold">{getOutOfStockCount()}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div>
                <p className="text-sm text-muted-foreground">Total Inventory Value</p>
                <p className="text-2xl font-bold">₦{getTotalValue().toLocaleString()}</p>
              </div>
            </CardContent>
          </Card>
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

      {/* Products Table */}
      <Card>
        <CardHeader>
          <CardTitle>Product Inventory</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Cost</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.map((product) => {
                const stockStatus = getStockStatus(product.stock)
                return (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.sku}</TableCell>
                    <TableCell>₦{product.cost.toLocaleString()}</TableCell>
                    <TableCell>₦{product.price.toLocaleString()}</TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Input
                          type="number"
                          value={stockUpdates[product.id] ?? product.stock}
                          onChange={(e) => setStockUpdates({ ...stockUpdates, [product.id]: e.target.value })}
                          onBlur={() => {
                            if (stockUpdates[product.id] !== undefined) {
                              handleStockUpdate(product.id, stockUpdates[product.id])
                            }
                          }}
                          onKeyPress={(e) => {
                            if (e.key === "Enter") {
                              handleStockUpdate(product.id, stockUpdates[product.id] ?? product.stock.toString())
                            }
                          }}
                          className="w-20"
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={`${stockStatus.color} text-xs`}>{stockStatus.label}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => onEditProduct(product)}
                          className="h-8 w-8"
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          size="icon"
                          variant="destructive"
                          onClick={() => {
                            if (confirm("Are you sure you want to delete this product?")) {
                              onDeleteProduct(product.id)
                            }
                          }}
                          className="h-8 w-8"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
