"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CreditCard, Smartphone, Banknote, Loader2 } from "lucide-react"
import { MobileMoneyService } from "@/lib/external-apis"

interface EnhancedPaymentModalProps {
  total: number
  onPayment: (paymentMethod: "cash" | "transfer" | "pos" | "mobile_money", details?: any) => void
  onCancel: () => void
}

export function EnhancedPaymentModal({ total, onPayment, onCancel }: EnhancedPaymentModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "transfer" | "pos" | "mobile_money">("cash")
  const [mobileMoneyProvider, setMobileMoneyProvider] = useState<"mtn" | "airtel" | "glo" | "9mobile">("mtn")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [customerPhone, setCustomerPhone] = useState("")
  const [sendReceipt, setSendReceipt] = useState(false)

  const mobileMoneyService = new MobileMoneyService()

  const handlePayment = async () => {
    setIsProcessing(true)

    try {
      if (paymentMethod === "mobile_money") {
        const result = await mobileMoneyService.initiatePayment({
          amount: total,
          phoneNumber: phoneNumber,
          provider: mobileMoneyProvider,
          reference: `POS-${Date.now()}`,
        })

        if (result.success) {
          onPayment(paymentMethod, {
            provider: mobileMoneyProvider,
            phoneNumber: phoneNumber,
            transactionId: result.transactionId,
            customerPhone: sendReceipt ? customerPhone : undefined,
          })
        } else {
          alert(result.message)
          setIsProcessing(false)
          return
        }
      } else {
        onPayment(paymentMethod, {
          customerPhone: sendReceipt ? customerPhone : undefined,
        })
      }
    } catch (error) {
      console.error("[v0] Payment processing error:", error)
      alert("Payment processing failed. Please try again.")
      setIsProcessing(false)
    }
  }

  return (
    <Dialog open={true} onOpenChange={onCancel}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Process Payment</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="text-center">
            <p className="text-2xl font-bold text-primary">₦{total.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground">Total Amount</p>
          </div>

          <div className="space-y-4">
            <div>
              <Label>Payment Method</Label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <Button
                  variant={paymentMethod === "cash" ? "default" : "outline"}
                  onClick={() => setPaymentMethod("cash")}
                  className="flex items-center space-x-2"
                >
                  <Banknote className="h-4 w-4" />
                  <span>Cash</span>
                </Button>
                <Button
                  variant={paymentMethod === "transfer" ? "default" : "outline"}
                  onClick={() => setPaymentMethod("transfer")}
                  className="flex items-center space-x-2"
                >
                  <CreditCard className="h-4 w-4" />
                  <span>Transfer</span>
                </Button>
                <Button
                  variant={paymentMethod === "pos" ? "default" : "outline"}
                  onClick={() => setPaymentMethod("pos")}
                  className="flex items-center space-x-2"
                >
                  <CreditCard className="h-4 w-4" />
                  <span>POS</span>
                </Button>
                <Button
                  variant={paymentMethod === "mobile_money" ? "default" : "outline"}
                  onClick={() => setPaymentMethod("mobile_money")}
                  className="flex items-center space-x-2"
                >
                  <Smartphone className="h-4 w-4" />
                  <span>Mobile Money</span>
                </Button>
              </div>
            </div>

            {paymentMethod === "mobile_money" && (
              <div className="space-y-3">
                <div>
                  <Label htmlFor="provider">Provider</Label>
                  <Select value={mobileMoneyProvider} onValueChange={(value: any) => setMobileMoneyProvider(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mtn">MTN Mobile Money</SelectItem>
                      <SelectItem value="airtel">Airtel Money</SelectItem>
                      <SelectItem value="glo">Glo Mobile Money</SelectItem>
                      <SelectItem value="9mobile">9Mobile Money</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="phone">Customer Phone Number</Label>
                  <Input
                    id="phone"
                    placeholder="08012345678"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="send-receipt"
                  checked={sendReceipt}
                  onChange={(e) => setSendReceipt(e.target.checked)}
                  className="rounded"
                />
                <Label htmlFor="send-receipt">Send digital receipt</Label>
              </div>

              {sendReceipt && (
                <div>
                  <Label htmlFor="customer-phone">Customer Phone (for receipt)</Label>
                  <Input
                    id="customer-phone"
                    placeholder="08012345678"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex space-x-2">
            <Button variant="outline" onClick={onCancel} className="flex-1 bg-transparent" disabled={isProcessing}>
              Cancel
            </Button>
            <Button
              onClick={handlePayment}
              className="flex-1"
              disabled={isProcessing || (paymentMethod === "mobile_money" && !phoneNumber)}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                `Complete Payment`
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
