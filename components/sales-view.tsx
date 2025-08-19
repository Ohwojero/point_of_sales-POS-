"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Search, Receipt, TrendingUp, DollarSign, ShoppingBag, PieChart, BarChart3 } from "lucide-react"
import { SalesChart } from "@/components/sales-chart"
import { ExpenseTracker } from "@/components/expense-tracker"

interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  sku: string
}

interface Sale {
  id: string
  items: CartItem[]
  total: number
  paymentMethod: "cash" | "transfer" | "pos"
  timestamp: Date
  receiptNumber: string
  staffId?: string
  staffName?: string
}

interface Product {
  id: string
  name: string
  price: number
  cost: number
  stock: number
  sku: string
}

interface Expense {
  id: string
  description: string
  amount: number
  category: string
  timestamp: Date
}

interface SalesViewProps {
  sales: Sale[]
  products?: Product[]
}

export function SalesView({ sales, products = [] }: SalesViewProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedPeriod, setSelectedPeriod] = useState("today")
  const [expenses, setExpenses] = useState<Expense[]>([])

  const getFilteredSales = () => {
    let filtered = sales

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(
        (sale) =>
          sale.receiptNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
          sale.items.some((item) => item.name.toLowerCase().includes(searchTerm.toLowerCase())),
      )
    }

    // Filter by period
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    switch (selectedPeriod) {
      case "today":
        filtered = filtered.filter((sale) => sale.timestamp >= today)
        break
      case "week":
        filtered = filtered.filter((sale) => sale.timestamp >= thisWeek)
        break
      case "month":
        filtered = filtered.filter((sale) => sale.timestamp >= thisMonth)
        break
    }

    return filtered.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
  }

  const filteredSales = getFilteredSales()

  const getTotalRevenue = () => {
    return filteredSales.reduce((total, sale) => total + sale.total, 0)
  }

  const getTotalCost = () => {
    return filteredSales.reduce((total, sale) => {
      return (
        total +
        sale.items.reduce((itemTotal, item) => {
          const product = products.find((p) => p.id === item.id)
          return itemTotal + (product?.cost || 0) * item.quantity
        }, 0)
      )
    }, 0)
  }

  const getTotalExpenses = () => {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    let filteredExpenses = expenses

    switch (selectedPeriod) {
      case "today":
        filteredExpenses = expenses.filter((expense) => expense.timestamp >= today)
        break
      case "week":
        filteredExpenses = expenses.filter((expense) => expense.timestamp >= thisWeek)
        break
      case "month":
        filteredExpenses = expenses.filter((expense) => expense.timestamp >= thisMonth)
        break
    }

    return filteredExpenses.reduce((total, expense) => total + expense.amount, 0)
  }

  const getNetProfit = () => {
    return getTotalRevenue() - getTotalCost() - getTotalExpenses()
  }

  const getTotalTransactions = () => {
    return filteredSales.length
  }

  const getAverageTransaction = () => {
    return filteredSales.length > 0 ? getTotalRevenue() / filteredSales.length : 0
  }

  const getPaymentMethodStats = () => {
    const stats = { cash: 0, transfer: 0, pos: 0 }
    filteredSales.forEach((sale) => {
      stats[sale.paymentMethod]++
    })
    return stats
  }

  const getBestSellingItems = () => {
    const itemSales: Record<string, { name: string; quantity: number; revenue: number; sku: string }> = {}

    filteredSales.forEach((sale) => {
      sale.items.forEach((item) => {
        if (itemSales[item.id]) {
          itemSales[item.id].quantity += item.quantity
          itemSales[item.id].revenue += item.price * item.quantity
        } else {
          itemSales[item.id] = {
            name: item.name,
            quantity: item.quantity,
            revenue: item.price * item.quantity,
            sku: item.sku,
          }
        }
      })
    })

    return Object.values(itemSales)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10)
  }

  const getSalesChartData = () => {
    const chartData: Record<string, number> = {}

    filteredSales.forEach((sale) => {
      const dateKey = sale.timestamp.toLocaleDateString()
      chartData[dateKey] = (chartData[dateKey] || 0) + sale.total
    })

    return Object.entries(chartData)
      .map(([date, amount]) => ({
        date,
        amount,
      }))
      .slice(-7) // Last 7 days
  }

  const paymentMethodStats = getPaymentMethodStats()
  const bestSellingItems = getBestSellingItems()

  const getPaymentMethodBadge = (method: string) => {
    switch (method) {
      case "cash":
        return <Badge className="bg-chart-1 text-foreground">Cash</Badge>
      case "transfer":
        return <Badge className="bg-chart-2 text-foreground">Transfer</Badge>
      case "pos":
        return <Badge className="bg-chart-3 text-foreground">POS</Badge>
      default:
        return <Badge variant="outline">{method}</Badge>
    }
  }

  const addExpense = (expense: Omit<Expense, "id" | "timestamp">) => {
    const newExpense: Expense = {
      ...expense,
      id: Date.now().toString(),
      timestamp: new Date(),
    }
    setExpenses([newExpense, ...expenses])
  }

  return (
    <div className="flex-1 p-6">
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold text-foreground">Sales & Reports</h1>
          <div className="flex space-x-2">
            {["today", "week", "month", "all"].map((period) => (
              <Button
                key={period}
                variant={selectedPeriod === period ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedPeriod(period)}
                className="capitalize"
              >
                {period}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <DollarSign className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Revenue</p>
                  <p className="text-2xl font-bold">₦{getTotalRevenue().toLocaleString()}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-5 w-5 text-chart-1" />
                <div>
                  <p className="text-sm text-muted-foreground">Net Profit</p>
                  <p className={`text-2xl font-bold ${getNetProfit() >= 0 ? "text-chart-1" : "text-destructive"}`}>
                    ₦{getNetProfit().toLocaleString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Receipt className="h-5 w-5 text-chart-2" />
                <div>
                  <p className="text-sm text-muted-foreground">Transactions</p>
                  <p className="text-2xl font-bold">{getTotalTransactions()}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <BarChart3 className="h-5 w-5 text-chart-3" />
                <div>
                  <p className="text-sm text-muted-foreground">Avg. Sale</p>
                  <p className="text-2xl font-bold">₦{getAverageTransaction().toLocaleString()}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <ShoppingBag className="h-5 w-5 text-accent" />
                <div>
                  <p className="text-sm text-muted-foreground">Items Sold</p>
                  <p className="text-2xl font-bold">
                    {filteredSales.reduce(
                      (total, sale) => total + sale.items.reduce((sum, item) => sum + item.quantity, 0),
                      0,
                    )}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="expenses">Expenses</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Sales Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <BarChart3 className="h-5 w-5" />
                  <span>Sales Trend</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <SalesChart data={getSalesChartData()} />
              </CardContent>
            </Card>

            {/* Payment Method Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <PieChart className="h-5 w-5" />
                  <span>Payment Methods</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Cash</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-20 bg-muted rounded-full h-2">
                        <div
                          className="bg-chart-1 h-2 rounded-full"
                          style={{ width: `${(paymentMethodStats.cash / getTotalTransactions()) * 100}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium">{paymentMethodStats.cash}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Transfer</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-20 bg-muted rounded-full h-2">
                        <div
                          className="bg-chart-2 h-2 rounded-full"
                          style={{ width: `${(paymentMethodStats.transfer / getTotalTransactions()) * 100}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium">{paymentMethodStats.transfer}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">POS</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-20 bg-muted rounded-full h-2">
                        <div
                          className="bg-chart-3 h-2 rounded-full"
                          style={{ width: `${(paymentMethodStats.pos / getTotalTransactions()) * 100}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium">{paymentMethodStats.pos}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Best Selling Items */}
          <Card>
            <CardHeader>
              <CardTitle>Best Selling Items</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Quantity Sold</TableHead>
                    <TableHead>Revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bestSellingItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                        No sales data available
                      </TableCell>
                    </TableRow>
                  ) : (
                    bestSellingItems.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell>{item.sku}</TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell className="font-bold">₦{item.revenue.toLocaleString()}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Gross Profit Margin</p>
                  <p className="text-2xl font-bold text-chart-1">
                    {getTotalRevenue() > 0
                      ? (((getTotalRevenue() - getTotalCost()) / getTotalRevenue()) * 100).toFixed(1)
                      : 0}
                    %
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Total Expenses</p>
                  <p className="text-2xl font-bold text-destructive">₦{getTotalExpenses().toLocaleString()}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Net Profit Margin</p>
                  <p className={`text-2xl font-bold ${getNetProfit() >= 0 ? "text-chart-1" : "text-destructive"}`}>
                    {getTotalRevenue() > 0 ? ((getNetProfit() / getTotalRevenue()) * 100).toFixed(1) : 0}%
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="expenses">
          <ExpenseTracker expenses={expenses} onAddExpense={addExpense} />
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Sales History</CardTitle>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search by receipt number or product..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-80"
                />
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Receipt #</TableHead>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Staff Member</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Payment Method</TableHead>
                    <TableHead>Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSales.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No sales found for the selected period
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredSales.map((sale) => (
                      <TableRow key={sale.id}>
                        <TableCell className="font-medium">{sale.receiptNumber}</TableCell>
                        <TableCell>
                          <div>
                            <p className="text-sm">{sale.timestamp.toLocaleDateString()}</p>
                            <p className="text-xs text-muted-foreground">{sale.timestamp.toLocaleTimeString()}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Badge variant="outline" className="text-xs">
                              {sale.staffName || "Unknown"}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {sale.items.map((item, index) => (
                              <p key={index} className="text-xs">
                                {item.quantity}x {item.name}
                              </p>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>{getPaymentMethodBadge(sale.paymentMethod)}</TableCell>
                        <TableCell className="font-bold">₦{sale.total.toLocaleString()}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
