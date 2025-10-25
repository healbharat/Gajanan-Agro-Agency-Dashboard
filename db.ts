import Dexie, { type Table } from 'dexie';
import { Product, Customer, Invoice, AuditLog } from './types';

// FIX: Refactored Dexie database initialization to avoid subclassing, which was causing TypeScript type errors.
// The new implementation directly creates a Dexie instance and casts it to the correct type,
// which resolves the "Property 'version' does not exist" and subsequent "Property 'transaction' does not exist" errors.
export const db = new Dexie('GajananAgroDB') as Dexie & {
  products: Table<Product, string>;
  customers: Table<Customer, string>;
  invoices: Table<Invoice, string>;
  auditLogs: Table<AuditLog, string>;
};

db.version(1).stores({
  products: 'id, name, category',
  customers: 'id, name, phone',
  invoices: 'id, customerId, date, status',
  auditLogs: 'id, timestamp',
});
