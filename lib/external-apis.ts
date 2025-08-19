// External API integrations for POS system
export interface WhatsAppMessage {
  to: string
  message: string
  type: "receipt" | "notification" | "alert"
}

export interface USSDRequest {
  sessionId: string
  phoneNumber: string
  text: string
}

export interface MobileMoneyPayment {
  amount: number
  phoneNumber: string
  provider: "mtn" | "airtel" | "glo" | "9mobile"
  reference: string
}

export interface SMSMessage {
  to: string
  message: string
}

// WhatsApp Business API integration
export class WhatsAppService {
  private apiKey: string
  private baseUrl: string

  constructor() {
    this.apiKey = process.env.NEXT_PUBLIC_WHATSAPP_API_KEY || "demo-key"
    this.baseUrl = "https://api.whatsapp.com/v1"
  }

  async sendReceipt(phoneNumber: string, receiptData: any): Promise<boolean> {
    try {
      const message = this.formatReceiptMessage(receiptData)
      const response = await fetch(`${this.baseUrl}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: phoneNumber,
          type: "text",
          text: { body: message },
        }),
      })

      return response.ok
    } catch (error) {
      console.error("[v0] WhatsApp API error:", error)
      return false
    }
  }

  async sendLowStockAlert(phoneNumber: string, products: any[]): Promise<boolean> {
    try {
      const message = `🚨 Low Stock Alert!\n\nThe following items are running low:\n${products.map((p) => `• ${p.name}: ${p.stock} left`).join("\n")}\n\nPlease restock soon.`

      const response = await fetch(`${this.baseUrl}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: phoneNumber,
          type: "text",
          text: { body: message },
        }),
      })

      return response.ok
    } catch (error) {
      console.error("[v0] WhatsApp API error:", error)
      return false
    }
  }

  private formatReceiptMessage(receiptData: any): string {
    return `🧾 Receipt: ${receiptData.receiptNumber}\n\n${receiptData.items.map((item: any) => `${item.name} x${item.quantity} - ₦${(item.price * item.quantity).toLocaleString()}`).join("\n")}\n\nTotal: ₦${receiptData.total.toLocaleString()}\nPayment: ${receiptData.paymentMethod.toUpperCase()}\n\nThank you for your business!`
  }
}

// USSD Service for basic operations
export class USSDService {
  async handleUSSDRequest(request: USSDRequest): Promise<string> {
    const { text, phoneNumber } = request
    const menuLevels = text.split("*")

    try {
      switch (menuLevels[0]) {
        case "":
          return "CON Welcome to POS System\n1. Check Sales Today\n2. Low Stock Items\n3. Add Quick Sale\n4. Business Summary"

        case "1":
          const todaySales = await this.getTodaySales()
          return `END Today's Sales: ₦${todaySales.toLocaleString()}\nTransactions: ${await this.getTodayTransactionCount()}`

        case "2":
          const lowStockItems = await this.getLowStockItems()
          return `END Low Stock Items:\n${lowStockItems.map((item: any) => `${item.name}: ${item.stock}`).join("\n")}`

        case "3":
          if (menuLevels.length === 1) {
            return "CON Enter amount for quick cash sale:"
          } else if (menuLevels.length === 2) {
            const amount = Number.parseFloat(menuLevels[1])
            if (isNaN(amount) || amount <= 0) {
              return "END Invalid amount. Please try again."
            }
            await this.recordQuickSale(amount, phoneNumber)
            return `END Quick sale of ₦${amount.toLocaleString()} recorded successfully!`
          }
          break

        case "4":
          const summary = await this.getBusinessSummary()
          return `END Business Summary:\nToday: ₦${summary.todayRevenue.toLocaleString()}\nThis Week: ₦${summary.weekRevenue.toLocaleString()}\nProducts: ${summary.totalProducts}`

        default:
          return "END Invalid option. Please try again."
      }
    } catch (error) {
      console.error("[v0] USSD error:", error)
      return "END Service temporarily unavailable. Please try again later."
    }

    return "END Invalid request."
  }

  private async getTodaySales(): Promise<number> {
    // Mock implementation - would connect to actual database
    return 125000
  }

  private async getTodayTransactionCount(): Promise<number> {
    return 23
  }

  private async getLowStockItems(): Promise<any[]> {
    return [
      { name: "Rice 50kg", stock: 3 },
      { name: "Cooking Oil", stock: 7 },
    ]
  }

  private async recordQuickSale(amount: number, phoneNumber: string): Promise<void> {
    // Record quick sale in database
    console.log("[v0] Recording quick sale:", { amount, phoneNumber })
  }

  private async getBusinessSummary(): Promise<any> {
    return {
      todayRevenue: 125000,
      weekRevenue: 750000,
      totalProducts: 45,
    }
  }
}

// Mobile Money Payment Service
export class MobileMoneyService {
  private apiKeys: Record<string, string>

  constructor() {
    this.apiKeys = {
      mtn: process.env.NEXT_PUBLIC_MTN_API_KEY || "demo-mtn-key",
      airtel: process.env.NEXT_PUBLIC_AIRTEL_API_KEY || "demo-airtel-key",
      glo: process.env.NEXT_PUBLIC_GLO_API_KEY || "demo-glo-key",
      "9mobile": process.env.NEXT_PUBLIC_9MOBILE_API_KEY || "demo-9mobile-key",
    }
  }

  async initiatePayment(
    payment: MobileMoneyPayment,
  ): Promise<{ success: boolean; transactionId?: string; message: string }> {
    try {
      const response = await fetch(`/api/mobile-money/${payment.provider}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKeys[payment.provider]}`,
        },
        body: JSON.stringify({
          amount: payment.amount,
          phoneNumber: payment.phoneNumber,
          reference: payment.reference,
          description: `POS Payment - ${payment.reference}`,
        }),
      })

      const result = await response.json()

      if (response.ok) {
        return {
          success: true,
          transactionId: result.transactionId,
          message: "Payment initiated successfully. Please check your phone for confirmation.",
        }
      } else {
        return {
          success: false,
          message: result.message || "Payment failed. Please try again.",
        }
      }
    } catch (error) {
      console.error("[v0] Mobile money payment error:", error)
      return {
        success: false,
        message: "Network error. Please check your connection and try again.",
      }
    }
  }

  async checkPaymentStatus(
    transactionId: string,
    provider: string,
  ): Promise<{ status: "pending" | "success" | "failed"; message: string }> {
    try {
      const response = await fetch(`/api/mobile-money/${provider}/status/${transactionId}`, {
        headers: {
          Authorization: `Bearer ${this.apiKeys[provider as keyof typeof this.apiKeys]}`,
        },
      })

      const result = await response.json()
      return {
        status: result.status,
        message: result.message,
      }
    } catch (error) {
      console.error("[v0] Payment status check error:", error)
      return {
        status: "failed",
        message: "Unable to check payment status",
      }
    }
  }
}

// SMS Service for notifications
export class SMSService {
  private apiKey: string
  private baseUrl: string

  constructor() {
    this.apiKey = process.env.NEXT_PUBLIC_SMS_API_KEY || "demo-sms-key"
    this.baseUrl = "https://api.sms-service.com/v1"
  }

  async sendReceipt(phoneNumber: string, receiptData: any): Promise<boolean> {
    try {
      const message = `Receipt ${receiptData.receiptNumber}: Total ₦${receiptData.total.toLocaleString()}. Payment: ${receiptData.paymentMethod.toUpperCase()}. Thank you!`

      const response = await fetch(`${this.baseUrl}/send`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: phoneNumber,
          message: message,
          from: "POS-SYSTEM",
        }),
      })

      return response.ok
    } catch (error) {
      console.error("[v0] SMS API error:", error)
      return false
    }
  }

  async sendLowStockAlert(phoneNumber: string, products: any[]): Promise<boolean> {
    try {
      const message = `Low Stock Alert: ${products.map((p) => `${p.name}(${p.stock})`).join(", ")}. Please restock.`

      const response = await fetch(`${this.baseUrl}/send`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: phoneNumber,
          message: message,
          from: "POS-SYSTEM",
        }),
      })

      return response.ok
    } catch (error) {
      console.error("[v0] SMS API error:", error)
      return false
    }
  }
}

// Cloud Backup Service
export class CloudBackupService {
  private apiKey: string
  private baseUrl: string

  constructor() {
    this.apiKey = process.env.NEXT_PUBLIC_BACKUP_API_KEY || "demo-backup-key"
    this.baseUrl = "https://api.cloud-backup.com/v1"
  }

  async backupData(data: { products: any[]; sales: any[]; users: any[] }): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/backup`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          timestamp: new Date().toISOString(),
          data: data,
        }),
      })

      return response.ok
    } catch (error) {
      console.error("[v0] Cloud backup error:", error)
      return false
    }
  }

  async restoreData(backupId: string): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/restore/${backupId}`, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
      })

      if (response.ok) {
        return await response.json()
      }
      return null
    } catch (error) {
      console.error("[v0] Cloud restore error:", error)
      return null
    }
  }
}
