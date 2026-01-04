declare module 'razorpay' {
  interface RazorpayOptions {
    key_id: string
    key_secret: string
  }

  interface OrderCreateOptions {
    amount: number
    currency: string
    receipt?: string
    notes?: Record<string, string>
    partial_payment?: boolean
  }

  interface Order {
    id: string
    entity: string
    amount: number
    amount_paid: number
    amount_due: number
    currency: string
    receipt: string
    status: string
    notes: Record<string, string>
    created_at: number
  }

  interface Orders {
    create(options: OrderCreateOptions): Promise<Order>
    fetch(orderId: string): Promise<Order>
    fetchAll(options?: { from?: number; to?: number; count?: number; skip?: number }): Promise<{ items: Order[] }>
  }

  interface Payments {
    fetch(paymentId: string): Promise<{
      id: string
      entity: string
      amount: number
      currency: string
      status: string
      order_id: string
      method: string
      captured: boolean
    }>
    capture(paymentId: string, amount: number, currency: string): Promise<unknown>
  }

  class Razorpay {
    constructor(options: RazorpayOptions)
    orders: Orders
    payments: Payments
  }

  export = Razorpay
}
