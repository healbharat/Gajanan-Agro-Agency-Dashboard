export interface Product {
  id: string;
  name: string;
  category: 'Seeds' | 'Fertilizers' | 'Pesticides' | 'Tools';
  stock: number;
  price: number;
  lowStockThreshold: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  aadhar?: string;
  bankDetails?: string;
  consent: {
    marketing: boolean;
  };
}

export interface InvoiceItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number; // price per unit at time of sale
}

export interface Invoice {
  id: string; // e.g., GAA-2024-001
  customerId: string;
  customerName: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number; // fixed amount
  taxPercent: number; // percentage
  total: number;
  paymentMethod: 'Cash' | 'Bank' | 'UPI' | 'Card';
  status: 'Paid' | 'Due' | 'Returned';
  date: string; // ISO string format
  notes?: string;
  originalInvoiceId?: string;
}


export type Page = 'dashboard' | 'inventory' | 'billing' | 'advisor' | 'security';

export interface ChatMessage {
    sender: 'user' | 'ai';
    text: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  details: string;
}

export interface User {
    id: string;
    username: string;
    role: 'admin' | 'staff';
}

export interface PriceSuggestion {
    suggestedPrice: number;
    reasoning: string;
}

export interface InvoiceCustomizationSettings {
  logo: string; // base64 string
  companyName: string;
  address: string;
  gstin: string;
  footerNotes: string;
}
