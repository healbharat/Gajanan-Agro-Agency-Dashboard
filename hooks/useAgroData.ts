

import { db } from '../db';
import { Product, Invoice, Customer, User, AuditLog, InvoiceItem } from '../types';

let currentUser: User | null = null;

// --- Initial Data for Seeding ---
const initialProducts: Product[] = [
  { id: 'p1', name: 'Urea Fertilizer', category: 'Fertilizers', stock: 150, price: 550, lowStockThreshold: 50 },
  { id: 'p2', name: 'Cotton Seeds (BT)', category: 'Seeds', stock: 80, price: 1200, lowStockThreshold: 20 },
  { id: 'p3', name: 'Glyphosate Pesticide', category: 'Pesticides', stock: 45, price: 800, lowStockThreshold: 30 },
  { id: 'p4', name: 'Power Sprayer', category: 'Tools', stock: 15, price: 4500, lowStockThreshold: 5 },
  { id: 'p5', name: 'DAP Fertilizer', category: 'Fertilizers', stock: 120, price: 1350, lowStockThreshold: 40 },
  { id: 'p6', name: 'Soybean Seeds', category: 'Seeds', stock: 25, price: 950, lowStockThreshold: 30 },
];
const initialCustomers: Customer[] = [
  { id: 'c1', name: 'Ramesh Patel', phone: '9876543210', aadhar: 'xxxx-xxxx-1234', bankDetails: 'xxxx-5678', consent: { marketing: true } },
  { id: 'c2', name: 'Sita Sharma', phone: '8765432109', aadhar: 'xxxx-xxxx-5678', bankDetails: 'xxxx-1234', consent: { marketing: false } },
];
const initialInvoices: Invoice[] = [
  { id: 'GAA-2024-001', customerId: 'c1', customerName: 'Ramesh Patel', date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), items: [{ productId: 'p1', productName: 'Urea Fertilizer', quantity: 5, price: 550 }], subtotal: 2750, discount: 0, taxPercent: 5, total: 2887.5, paymentMethod: 'Cash', status: 'Paid' },
  { id: 'GAA-2024-002', customerId: 'c2', customerName: 'Sita Sharma', date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), items: [{ productId: 'p2', productName: 'Cotton Seeds (BT)', quantity: 2, price: 1200 }], subtotal: 2400, discount: 100, taxPercent: 5, total: 2415, paymentMethod: 'UPI', status: 'Paid' }
];

// --- Database Initialization ---
export const initDB = async () => {
    const productCount = await db.products.count();
    if (productCount === 0) {
        console.log("Database is empty, seeding with initial data...");
        await db.products.bulkAdd(initialProducts);
        await db.customers.bulkAdd(initialCustomers);
        await db.invoices.bulkAdd(initialInvoices);
        console.log("Seeding complete.");
    }
};

// --- Service Functions ---
const logAction = async (action: string, details: string) => {
    const logEntry: AuditLog = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        user: currentUser?.username || 'System',
        action,
        details,
    };
    await db.auditLogs.add(logEntry);
};

export const agroDataService = {
    setCurrentUser: (user: User | null) => {
        currentUser = user;
        if (user) {
            logAction('User Login', `User '${user.username}' logged in.`);
        }
    },

    addProduct: async (product: Omit<Product, 'id'>) => {
        const newProduct = { ...product, id: `p${Date.now()}` };
        await db.products.add(newProduct);
        await logAction('Product Added', `Added product: ${newProduct.name} (ID: ${newProduct.id})`);
    },

    bulkAddProducts: async (products: Omit<Product, 'id'>[]) => {
        const startTime = Date.now();
        const newProducts = products.map((p, index) => ({ 
            ...p, 
            id: `p${startTime}-${index}` 
        }));
        await db.products.bulkAdd(newProducts);
        await logAction('Bulk Product Import', `Imported ${newProducts.length} products via CSV.`);
    },

    updateProduct: async (updatedProduct: Product) => {
        await db.products.put(updatedProduct);
        await logAction('Product Updated', `Updated product: ${updatedProduct.name} (ID: ${updatedProduct.id})`);
    },

    deleteProduct: async (productId: string) => {
        const product = await db.products.get(productId);
        await db.products.delete(productId);
        await logAction('Product Deleted', `Deleted product: ${product?.name || 'Unknown'} (ID: ${productId})`);
    },

    addCustomer: async (customer: Omit<Customer, 'id'>) => {
        const newCustomer = { ...customer, id: `c${Date.now()}` };
        await db.customers.add(newCustomer);
        await logAction('Customer Added', `Added customer: ${newCustomer.name} (ID: ${newCustomer.id})`);
        return newCustomer;
    },

    updateCustomer: async (updatedCustomer: Customer) => {
        await db.customers.put(updatedCustomer);
        await logAction('Customer Updated', `Updated customer: ${updatedCustomer.name} (ID: ${updatedCustomer.id})`);
    },

    createInvoice: async (invoiceData: Omit<Invoice, 'id' | 'subtotal' | 'total'>) => {
        const subtotal = invoiceData.items.reduce((acc, item) => acc + item.price * item.quantity, 0);
        const taxAmount = (subtotal - invoiceData.discount) * (invoiceData.taxPercent / 100);
        const total = subtotal - invoiceData.discount + taxAmount;
        
        await db.transaction('rw', db.products, db.invoices, db.auditLogs, async () => {
            const allKeys = await db.invoices.toCollection().keys() as string[];
            const maxNum = allKeys.reduce((max, key) => {
                const num = parseInt(key.split('-').pop() || '0', 10);
                return isNaN(num) ? max : Math.max(max, num);
            }, 0);
            const nextInvoiceNumber = maxNum + 1;
            
            const year = new Date().getFullYear();
            const newInvoiceId = `GAA-${year}-${String(nextInvoiceNumber).padStart(3, '0')}`;
            
            const newInvoice: Invoice = {
                ...invoiceData,
                id: newInvoiceId,
                subtotal,
                total,
            };

            for (const item of invoiceData.items) {
                const product = await db.products.get(item.productId);
                if (!product || product.stock < item.quantity) {
                    throw new Error(`Not enough stock for ${item.productName}`);
                }
                await db.products.update(item.productId, { stock: product.stock - item.quantity });
            }
            await db.invoices.add(newInvoice);

            await logAction('Invoice Created', `Created invoice ${newInvoice.id} for ${newInvoice.customerName} with total ₹${total.toFixed(2)}.`);
        });
    },
    
    processReturnExchange: async (data: { originalInvoice: Invoice; returnedItems: { productId: string; name: string; quantity: number; price: number }[]; exchangeItems: InvoiceItem[]; notes: string; }) => {
        const { originalInvoice, returnedItems, exchangeItems, notes } = data;

        await db.transaction('rw', db.products, db.invoices, db.auditLogs, async () => {
            const originalInv = await db.invoices.get(originalInvoice.id);
            if (!originalInv || originalInv.status !== 'Paid') {
                throw new Error('Invoice not found or cannot be returned/exchanged.');
            }

            // 1. Update stock
            for (const item of returnedItems) {
                await db.products.where('id').equals(item.productId).modify(p => { p.stock += item.quantity; });
            }
            for (const item of exchangeItems) {
                const product = await db.products.get(item.productId);
                if (!product || product.stock < item.quantity) {
                    throw new Error(`Not enough stock for exchange item: ${product.name}`);
                }
                await db.products.update(item.productId, { stock: product.stock - item.quantity });
            }

            // 2. Mark original invoice as Returned
            await db.invoices.update(originalInvoice.id, { status: 'Returned' });

            // 3. Create a new invoice record for the transaction
            const returnValue = returnedItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
            const exchangeValue = exchangeItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
            const netTotal = exchangeValue - returnValue;
            
            const returnedItemsText = returnedItems.map(i => `${i.quantity}x ${i.name}`).join(', ');
            const exchangeItemsText = exchangeItems.map(i => `${i.quantity}x ${i.productName}`).join(', ');
            const fullNotes = `Return/Exchange for ${originalInvoice.id}.\nReturned: ${returnedItemsText || 'None'}.\nExchanged: ${exchangeItemsText || 'None'}.\n${notes}`;
            
            const allKeys = await db.invoices.toCollection().keys() as string[];
            const maxNum = allKeys.reduce((max, key) => {
                const num = parseInt(key.split('-').pop() || '0', 10);
                return isNaN(num) ? max : Math.max(max, num);
            }, 0);
            const nextInvoiceNumber = maxNum + 1;
            
            const year = new Date().getFullYear();
            const newRecordId = `GAA-${year}-RTN-${String(nextInvoiceNumber).padStart(3, '0')}`;

            const newRecord: Invoice = {
                id: newRecordId,
                originalInvoiceId: originalInvoice.id,
                customerId: originalInvoice.customerId,
                customerName: originalInvoice.customerName,
                date: new Date().toISOString(),
                items: exchangeItems,
                subtotal: exchangeValue,
                discount: 0,
                taxPercent: 0,
                total: netTotal,
                paymentMethod: 'Cash',
                status: 'Returned',
                notes: fullNotes,
            };
            await db.invoices.add(newRecord);
            await logAction('Return/Exchange', `Processed for invoice ${originalInvoice.id}. New record ${newRecord.id}. Net: ₹${netTotal.toFixed(2)}`);
        });
    },

    exportData: async () => {
        const dataToExport = {
            products: await db.products.toArray(),
            customers: await db.customers.toArray(),
            invoices: await db.invoices.toArray(),
            auditLogs: await db.auditLogs.toArray(),
        };
        const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `gajanan-agro-backup-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        a.remove();
        await logAction('Data Exported', 'User exported all application data to a JSON file.');
    },

    importData: async (jsonData: string) => {
        try {
            const importedData = JSON.parse(jsonData);
            if (!importedData.products || !importedData.customers || !importedData.invoices) {
                throw new Error("Invalid backup file format. Required keys are missing.");
            }
            await db.transaction('rw', db.products, db.customers, db.invoices, db.auditLogs, async () => {
                await Promise.all([
                    db.products.clear(),
                    db.customers.clear(),
                    db.invoices.clear(),
                    db.auditLogs.clear()
                ]);
                await db.products.bulkAdd(importedData.products);
                await db.customers.bulkAdd(importedData.customers);
                await db.invoices.bulkAdd(importedData.invoices);
                if (importedData.auditLogs) {
                    await db.auditLogs.bulkAdd(importedData.auditLogs);
                }
            });
            await logAction('Data Imported', 'User imported data from a backup file, overwriting existing data.');
        } catch (error) {
            console.error("Failed to import data:", error);
            const message = error instanceof Error ? error.message : "An unknown error occurred.";
            alert(`Failed to import data: ${message}`);
        }
    }
};