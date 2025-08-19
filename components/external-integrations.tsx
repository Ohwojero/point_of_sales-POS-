"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  MessageSquare,
  Smartphone,
  CreditCard,
  MessageCircle,
  Cloud,
  Wifi,
  CheckCircle,
  AlertCircle,
} from "lucide-react"
import { WhatsAppService, USSDService, MobileMoneyService, SMSService, CloudBackupService } from "@/lib/external-apis"

interface IntegrationSettings {
  whatsapp: {
    enabled: boolean
    phoneNumber: string
    autoReceipts: boolean
    lowStockAlerts: boolean
  }
  ussd: {
    enabled: boolean
    shortCode: string
  }
  mobileMoney: {
    enabled: boolean
    providers: string[]
  }
  sms: {
    enabled: boolean
    phoneNumber: string
    autoReceipts: boolean
  }
  cloudBackup: {
    enabled: boolean
    autoBackup: boolean
    frequency: string
  }
}

export function ExternalIntegrations() {
  const [settings, setSettings] = useState<IntegrationSettings>({
    whatsapp: {
      enabled: false,
      phoneNumber: "",
      autoReceipts: false,
      lowStockAlerts: false,
    },
    ussd: {
      enabled: false,
      shortCode: "*123*456#",
    },
    mobileMoney: {
      enabled: false,
      providers: [],
    },
    sms: {
      enabled: false,
      phoneNumber: "",
      autoReceipts: false,
    },
    cloudBackup: {
      enabled: false,
      autoBackup: false,
      frequency: "daily",
    },
  })

  const [testResults, setTestResults] = useState<Record<string, "success" | "error" | "pending">>({})

  const whatsappService = new WhatsAppService()
  const ussdService = new USSDService()
  const mobileMoneyService = new MobileMoneyService()
  const smsService = new SMSService()
  const cloudBackupService = new CloudBackupService()

  const updateSettings = (integration: keyof IntegrationSettings, updates: any) => {
    setSettings((prev) => ({
      ...prev,
      [integration]: { ...prev[integration], ...updates },
    }))
  }

  const testIntegration = async (integration: string) => {
    setTestResults((prev) => ({ ...prev, [integration]: "pending" }))

    try {
      let success = false

      switch (integration) {
        case "whatsapp":
          success = await whatsappService.sendReceipt(settings.whatsapp.phoneNumber, {
            receiptNumber: "TEST-001",
            items: [{ name: "Test Item", quantity: 1, price: 1000 }],
            total: 1000,
            paymentMethod: "cash",
          })
          break

        case "ussd":
          const ussdResponse = await ussdService.handleUSSDRequest({
            sessionId: "test-session",
            phoneNumber: "2348000000000",
            text: "",
          })
          success = ussdResponse.includes("Welcome")
          break

        case "mobileMoney":
          const paymentResult = await mobileMoneyService.initiatePayment({
            amount: 100,
            phoneNumber: "2348000000000",
            provider: "mtn",
            reference: "TEST-" + Date.now(),
          })
          success = paymentResult.success
          break

        case "sms":
          success = await smsService.sendReceipt(settings.sms.phoneNumber, {
            receiptNumber: "TEST-001",
            total: 1000,
            paymentMethod: "cash",
          })
          break

        case "cloudBackup":
          success = await cloudBackupService.backupData({
            products: [],
            sales: [],
            users: [],
          })
          break
      }

      setTestResults((prev) => ({ ...prev, [integration]: success ? "success" : "error" }))
    } catch (error) {
      console.error("[v0] Integration test error:", error)
      setTestResults((prev) => ({ ...prev, [integration]: "error" }))
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "error":
        return <AlertCircle className="h-4 w-4 text-red-500" />
      case "pending":
        return <div className="h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      default:
        return <Wifi className="h-4 w-4 text-muted-foreground" />
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">External Integrations</h2>
        <p className="text-muted-foreground">Configure external services and APIs for enhanced functionality.</p>
      </div>

      {/* WhatsApp Business API */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <MessageSquare className="h-5 w-5 text-green-600" />
              <CardTitle>WhatsApp Business API</CardTitle>
              <Badge variant={settings.whatsapp.enabled ? "default" : "secondary"}>
                {settings.whatsapp.enabled ? "Enabled" : "Disabled"}
              </Badge>
            </div>
            <div className="flex items-center space-x-2">
              {getStatusIcon(testResults.whatsapp)}
              <Button
                variant="outline"
                size="sm"
                onClick={() => testIntegration("whatsapp")}
                disabled={!settings.whatsapp.enabled || !settings.whatsapp.phoneNumber}
              >
                Test
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <Switch
              checked={settings.whatsapp.enabled}
              onCheckedChange={(enabled) => updateSettings("whatsapp", { enabled })}
            />
            <Label>Enable WhatsApp integration</Label>
          </div>

          {settings.whatsapp.enabled && (
            <>
              <div className="space-y-2">
                <Label htmlFor="whatsapp-phone">Business Phone Number</Label>
                <Input
                  id="whatsapp-phone"
                  placeholder="+234800000000"
                  value={settings.whatsapp.phoneNumber}
                  onChange={(e) => updateSettings("whatsapp", { phoneNumber: e.target.value })}
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={settings.whatsapp.autoReceipts}
                    onCheckedChange={(autoReceipts) => updateSettings("whatsapp", { autoReceipts })}
                  />
                  <Label>Send automatic receipts</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    checked={settings.whatsapp.lowStockAlerts}
                    onCheckedChange={(lowStockAlerts) => updateSettings("whatsapp", { lowStockAlerts })}
                  />
                  <Label>Send low stock alerts</Label>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* USSD Interface */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Smartphone className="h-5 w-5 text-blue-600" />
              <CardTitle>USSD Interface</CardTitle>
              <Badge variant={settings.ussd.enabled ? "default" : "secondary"}>
                {settings.ussd.enabled ? "Enabled" : "Disabled"}
              </Badge>
            </div>
            <div className="flex items-center space-x-2">
              {getStatusIcon(testResults.ussd)}
              <Button
                variant="outline"
                size="sm"
                onClick={() => testIntegration("ussd")}
                disabled={!settings.ussd.enabled}
              >
                Test
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <Switch
              checked={settings.ussd.enabled}
              onCheckedChange={(enabled) => updateSettings("ussd", { enabled })}
            />
            <Label>Enable USSD interface</Label>
          </div>

          {settings.ussd.enabled && (
            <div className="space-y-2">
              <Label htmlFor="ussd-code">USSD Short Code</Label>
              <Input
                id="ussd-code"
                placeholder="*123*456#"
                value={settings.ussd.shortCode}
                onChange={(e) => updateSettings("ussd", { shortCode: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                Customers can dial this code for quick access to sales info and basic operations.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mobile Money Payments */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CreditCard className="h-5 w-5 text-purple-600" />
              <CardTitle>Mobile Money Payments</CardTitle>
              <Badge variant={settings.mobileMoney.enabled ? "default" : "secondary"}>
                {settings.mobileMoney.enabled ? "Enabled" : "Disabled"}
              </Badge>
            </div>
            <div className="flex items-center space-x-2">
              {getStatusIcon(testResults.mobileMoney)}
              <Button
                variant="outline"
                size="sm"
                onClick={() => testIntegration("mobileMoney")}
                disabled={!settings.mobileMoney.enabled}
              >
                Test
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <Switch
              checked={settings.mobileMoney.enabled}
              onCheckedChange={(enabled) => updateSettings("mobileMoney", { enabled })}
            />
            <Label>Enable mobile money payments</Label>
          </div>

          {settings.mobileMoney.enabled && (
            <div className="space-y-3">
              <Label>Supported Providers</Label>
              <div className="grid grid-cols-2 gap-2">
                {["MTN", "Airtel", "Glo", "9Mobile"].map((provider) => (
                  <div key={provider} className="flex items-center space-x-2">
                    <Switch
                      checked={settings.mobileMoney.providers.includes(provider.toLowerCase())}
                      onCheckedChange={(checked) => {
                        const providers = checked
                          ? [...settings.mobileMoney.providers, provider.toLowerCase()]
                          : settings.mobileMoney.providers.filter((p) => p !== provider.toLowerCase())
                        updateSettings("mobileMoney", { providers })
                      }}
                    />
                    <Label>{provider}</Label>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* SMS Notifications */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <MessageCircle className="h-5 w-5 text-orange-600" />
              <CardTitle>SMS Notifications</CardTitle>
              <Badge variant={settings.sms.enabled ? "default" : "secondary"}>
                {settings.sms.enabled ? "Enabled" : "Disabled"}
              </Badge>
            </div>
            <div className="flex items-center space-x-2">
              {getStatusIcon(testResults.sms)}
              <Button
                variant="outline"
                size="sm"
                onClick={() => testIntegration("sms")}
                disabled={!settings.sms.enabled || !settings.sms.phoneNumber}
              >
                Test
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <Switch checked={settings.sms.enabled} onCheckedChange={(enabled) => updateSettings("sms", { enabled })} />
            <Label>Enable SMS notifications</Label>
          </div>

          {settings.sms.enabled && (
            <>
              <div className="space-y-2">
                <Label htmlFor="sms-phone">Business Phone Number</Label>
                <Input
                  id="sms-phone"
                  placeholder="+234800000000"
                  value={settings.sms.phoneNumber}
                  onChange={(e) => updateSettings("sms", { phoneNumber: e.target.value })}
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  checked={settings.sms.autoReceipts}
                  onCheckedChange={(autoReceipts) => updateSettings("sms", { autoReceipts })}
                />
                <Label>Send automatic SMS receipts</Label>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Cloud Backup */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Cloud className="h-5 w-5 text-indigo-600" />
              <CardTitle>Cloud Backup</CardTitle>
              <Badge variant={settings.cloudBackup.enabled ? "default" : "secondary"}>
                {settings.cloudBackup.enabled ? "Enabled" : "Disabled"}
              </Badge>
            </div>
            <div className="flex items-center space-x-2">
              {getStatusIcon(testResults.cloudBackup)}
              <Button
                variant="outline"
                size="sm"
                onClick={() => testIntegration("cloudBackup")}
                disabled={!settings.cloudBackup.enabled}
              >
                Test
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <Switch
              checked={settings.cloudBackup.enabled}
              onCheckedChange={(enabled) => updateSettings("cloudBackup", { enabled })}
            />
            <Label>Enable cloud backup</Label>
          </div>

          {settings.cloudBackup.enabled && (
            <>
              <div className="flex items-center space-x-2">
                <Switch
                  checked={settings.cloudBackup.autoBackup}
                  onCheckedChange={(autoBackup) => updateSettings("cloudBackup", { autoBackup })}
                />
                <Label>Automatic backup</Label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="backup-frequency">Backup Frequency</Label>
                <Select
                  value={settings.cloudBackup.frequency}
                  onValueChange={(frequency) => updateSettings("cloudBackup", { frequency })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hourly">Hourly</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button size="lg" className="bg-primary hover:bg-primary/90">
          Save Integration Settings
        </Button>
      </div>
    </div>
  )
}
