export interface Mocktail {
  id: string;
  name: string;
  price: number;
  category: string;
}

export interface OrderItem {
  mocktailId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Order {
  orderId: string;
  customerName: string;
  phone?: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  discount: number;
  totalAmount: number;
  amountPaid: number;
  paymentMode: 'Cash' | 'Card' | 'UPI' | 'Wallet';
  staff: string;
  timestamp: string;
}
