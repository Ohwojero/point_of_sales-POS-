"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { X, CreditCard, Banknote, Smartphone } from "lucide-react"

interface PaymentModalProps {
  total: number
  onPayment: (paymentMethod: "cash" | "transfer" | "pos") => void
  onCancel: () => void
}

export function PaymentModal({ total, onPayment, onCancel }: PaymentModalProps) {
  const [selectedMethod, setSelectedMethod] = useState<"cash" | "transfer" | "pos">("cash")
  const [amountReceived, setAmountReceived] = useState<string>(total.toString())
  const [customerPhone, setCustomerPhone] = useState("")

  const getChange = () => {
    const received = Number(amountReceived) || 0
    return Math.max(0, received - total)
  }

  const handlePayment = () => {
    if (selectedMethod === "cash") {
      const received = Number(amountReceived) || 0
      if (received < total) {
        alert("Amount received is less than total!")
        return
      }
    }

    onPayment(selectedMethod)
  }

  const paymentMethods = [
    {
      id: "cash" as const,
      name: "Cash",
      icon: Banknote,
      description: "Cash payment",
    },
    {
      id: "transfer" as const,
      name: "Bank Transfer",
      icon: Smartphone,
      description: "Bank transfer/Mobile money",
    },
    {
      id: "pos" as const,
      name: "POS/Card",
      icon: CreditCard,
      description: "Card payment via POS",
    },
  ]

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-md mx-4">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Process Payment</CardTitle>
          <Button variant="ghost" size="icon" onClick={onCancel}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Total Amount */}
          <div className="text-center p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Total Amount</p>
            <p className="text-3xl font-bold text-primary">₦{total.toLocaleString()}</p>
          </div>

          {/* Payment Method Selection */}
          <div>
            <Label className="text-base font-medium">Select Payment Method</Label>
            <div className="grid grid-cols-1 gap-3 mt-3">
              {paymentMethods.map((method) => {
                const Icon = method.icon
                return (
                  <Button
                    key={method.id}
                    variant={selectedMethod === method.id ? "default" : "outline"}
                    className="h-auto p-4 justify-start"
                    onClick={() => setSelectedMethod(method.id)}
                  >
                    <Icon className="h-5 w-5 mr-3" />
                    <div className="text-left">
                      <p className="font-medium">{method.name}</p>
                      <p className="text-xs opacity-70">{method.description}</p>
                    </div>
                  </Button>
                )
              })}
            </div>
          </div>

          {/* Cash Payment Details */}
          {selectedMethod === "cash" && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="amount-received">Amount Received (₦)</Label>
                <Input
                  id="amount-received"
                  type="number"
                  value={amountReceived}
                  onChange={(e) => setAmountReceived(e.target.value)}
                  placeholder="Enter amount received"
                />
              </div>

              {getChange() > 0 && (
                <div className="p-3 bg-chart-1/10 rounded-lg">
                  <p className="text-sm text-muted-foreground">Change to give:</p>
                  <p className="text-xl font-bold text-chart-1">₦{getChange().toLocaleString()}</p>
                </div>
              )}
            </div>
          )}

          {/* Transfer Payment Details */}
          {selectedMethod === "transfer" && (
            <div>
              <Label htmlFor="customer-phone">Customer Phone (Optional)</Label>
              <Input
                id="customer-phone"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Enter customer phone number"
              />
            </div>
          )}

          {/* POS Payment Confirmation */}
          {selectedMethod === "pos" && (
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground text-center">
                Ensure POS transaction is completed before confirming payment
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex space-x-3 pt-4">
            <Button onClick={handlePayment} className="flex-1 bg-secondary hover:bg-secondary/90" size="lg">
              Complete Sale
            </Button>
            <Button variant="outline" onClick={onCancel} size="lg">
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
