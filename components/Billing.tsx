import React, { useState, useMemo, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { agroDataService } from '../hooks/useAgroData';
import { Invoice, InvoiceItem, Customer, Product, PriceSuggestion, InvoiceCustomizationSettings } from '../types';
import { suggestProductPrice } from '../services/geminiService';
import { Modal } from './Modal';
import { PrintableInvoice } from './PrintableInvoice';
import { Spinner } from './Spinner';

// Let TypeScript know about the global libraries
declare global {
  interface Window {
    jspdf: any;
    html2canvas: any;
  }
}

// --- Constants for consistent styling ---
const formInputClasses = "mt-1 block w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors duration-200";
const tableInputClasses = "bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors duration-200";
const searchInputClasses = "w-full pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors duration-200";

// --- Helper Functions ---
const maskString = (str: string | undefined, visibleChars = 4) => {
    if (!str) return 'N/A';
    if (str.length <= visibleChars) return str;
    return `****-****-${str.slice(-visibleChars)}`;
};

// --- CustomerForm Component ---
const CustomerForm: React.FC<{ customer?: Customer | null; onSave: () => void; onCancel: () => void; }> = ({ customer, onSave, onCancel }) => {
    const [formData, setFormData] = useState({
        name: customer?.name || '',
        phone: customer?.phone || '',
        aadhar: customer?.aadhar || '',
        bankDetails: customer?.bankDetails || '',
        consent: customer?.consent || { marketing: false },
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        if (name === 'marketing') {
            setFormData(prev => ({ ...prev, consent: { marketing: checked } }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (customer) {
            await agroDataService.updateCustomer({ ...customer, ...formData });
        } else {
            await agroDataService.addCustomer(formData);
        }
        onSave();
    };

    return (
         <form onSubmit={handleSubmit} className="space-y-5 p-2">
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                <input type="text" name="name" value={formData.name} onChange={handleChange} required className={formInputClasses}/>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
                <input type="tel" name="phone" value={formData.phone} onChange={handleChange} required className={formInputClasses}/>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Aadhar No.</label>
                <input type="text" name="aadhar" value={formData.aadhar} onChange={handleChange} className={formInputClasses}/>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bank Details</label>
                <input type="text" name="bankDetails" value={formData.bankDetails} onChange={handleChange} className={formInputClasses}/>
            </div>
            <div className="flex items-center">
                <input type="checkbox" name="marketing" id="marketing" checked={formData.consent.marketing} onChange={handleChange} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"/>
                <label htmlFor="marketing" className="ml-2 text-sm text-gray-700 dark:text-gray-300">Send marketing communications</label>
            </div>
            <div className="flex justify-end space-x-3 pt-5">
                <button type="button" onClick={onCancel} className="flex items-center justify-center space-x-2 bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                    <span>Cancel</span>
                </button>
                <button type="submit" className="flex items-center justify-center space-x-2 bg-primary hover:bg-primary-dark text-white font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                    <span>Save Customer</span>
                </button>
            </div>
        </form>
    );
};


// --- CustomerManager Component ---
const CustomerManager: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const customers = useLiveQuery(() => db.customers.toArray());
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

    const handleEdit = (customer: Customer) => {
        setEditingCustomer(customer);
        setIsFormOpen(true);
    };

    const handleAdd = () => {
        setEditingCustomer(null);
        setIsFormOpen(true);
    };

    const handleSave = () => {
        setIsFormOpen(false);
        setEditingCustomer(null);
    };

    if (!customers) return <div className="flex justify-center"><Spinner /></div>

    return (
        <div>
            {!isFormOpen ? (
                <>
                    <button onClick={handleAdd} className="bg-primary hover:bg-primary-dark text-white font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed mb-4 flex items-center space-x-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>
                        <span>Add New Customer</span>
                    </button>
                    <div className="max-h-[50vh] overflow-y-auto">
                        <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                             <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                                <tr>
                                    <th scope="col" className="px-6 py-3">Name</th>
                                    <th scope="col" className="px-6 py-3">Phone</th>
                                    <th scope="col" className="px-6 py-3">Aadhar</th>
                                    <th scope="col" className="px-6 py-3">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {customers.map(c => (
                                    <tr key={c.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                                        <td className="px-6 py-4 font-medium text-gray-900 dark:text-white whitespace-nowrap">{c.name}</td>
                                        <td className="px-6 py-4">{c.phone}</td>
                                        <td className="px-6 py-4">{maskString(c.aadhar)}</td>
                                        <td className="px-6 py-4">
                                            <button 
                                                onClick={() => handleEdit(c)} 
                                                className="flex items-center justify-center px-3 py-1.5 text-xs font-semibold text-primary-dark dark:text-primary-light bg-primary/10 hover:bg-primary/20 dark:bg-primary/20 dark:hover:bg-primary/30 rounded-md transition-all duration-200 transform hover:scale-105"
                                                aria-label={`Edit ${c.name}`}
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L15.232 5.232z" />
                                                </svg>
                                                Edit
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            ) : (
                <CustomerForm customer={editingCustomer} onSave={handleSave} onCancel={() => setIsFormOpen(false)} />
            )}
        </div>
    );
};


// --- InvoiceForm Component ---
const InvoiceForm: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const products = useLiveQuery(() => db.products.toArray());
    const customers = useLiveQuery(() => db.customers.toArray());
    const allInvoices = useLiveQuery(() => db.invoices.toArray());

    const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
    const [items, setItems] = useState<InvoiceItem[]>([]);
    const [discount, setDiscount] = useState(0);
    const [taxPercent, setTaxPercent] = useState(5);
    const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Bank' | 'UPI' | 'Card'>('Cash');
    const [status, setStatus] = useState<'Paid' | 'Due'>('Paid');
    const [productSearch, setProductSearch] = useState('');

    const [suggestionLoadingProductId, setSuggestionLoadingProductId] = useState<string | null>(null);
    const [suggestionData, setSuggestionData] = useState<{ product: Product; suggestion: PriceSuggestion } | null>(null);

    const subtotal = useMemo(() => items.reduce((acc, item) => acc + item.price * item.quantity, 0), [items]);
    const taxAmount = useMemo(() => (subtotal - discount) * (taxPercent / 100), [subtotal, discount, taxPercent]);
    const total = useMemo(() => subtotal - discount + taxAmount, [subtotal, discount, taxAmount]);

    const handleAddItem = (product: Product) => {
        if (items.find(item => item.productId === product.id)) return;
        if(product.stock <= 0) {
             alert(`Product ${product.name} is out of stock.`);
             return;
        }
        setItems(prev => [...prev, { productId: product.id, productName: product.name, quantity: 1, price: product.price }]);
        setProductSearch('');
    };
    
    const handleQuantityChange = (productId: string, quantity: number) => {
        const product = products?.find(p => p.id === productId);
        if(!product) return;
        if(quantity > product.stock) {
            alert(`Only ${product.stock} units of ${product.name} available.`);
            setItems(prev => prev.map(item => item.productId === productId ? { ...item, quantity: product.stock } : item));
            return;
        }
        setItems(prev => prev.map(item => item.productId === productId ? { ...item, quantity: Math.max(0, quantity) } : item));
    };

    const handlePriceChange = (productId: string, price: number) => {
        setItems(prev => prev.map(item => item.productId === productId ? { ...item, price: Math.max(0, price) } : item));
    };

    const handleRemoveItem = (productId: string) => setItems(prev => prev.filter(item => item.productId !== productId));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const customer = customers?.find(c => c.id === selectedCustomerId);
        if (!customer || items.length === 0) {
            alert("Please select a customer and add at least one item.");
            return;
        }
        try {
            await agroDataService.createInvoice({ customerId: customer.id, customerName: customer.name, items, discount, taxPercent, paymentMethod, status, date: new Date().toISOString() });
            onClose();
        } catch (error) {
            alert(error instanceof Error ? error.message : "An unknown error occurred.");
        }
    };

    const handleSuggestPrice = async (productId: string) => {
        const product = products?.find(p => p.id === productId);
        if (!product) return;
  
        setSuggestionLoadingProductId(productId);
        try {
          const result = await suggestProductPrice(product, allInvoices);
          setSuggestionData({ product, suggestion: result });
        } catch (e) {
          const message = e instanceof Error ? e.message : "Failed to get price suggestion.";
          alert(message);
        } finally {
          setSuggestionLoadingProductId(null);
        }
      };

    const handleApplySuggestion = () => {
        if (!suggestionData) return;
        handlePriceChange(suggestionData.product.id, suggestionData.suggestion.suggestedPrice);
        setSuggestionData(null);
    };
    
    const filteredProducts = useMemo(() => {
      if(!productSearch || !products) return [];
      return products.filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()) && !items.some(i => i.productId === p.id));
    }, [productSearch, products, items]);

    if (!products || !customers) return <div className="flex justify-center"><Spinner /></div>;

    return (
        <>
        <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto p-1">
             <div>
                <label className="block text-sm font-medium">Customer</label>
                <select value={selectedCustomerId} onChange={e => setSelectedCustomerId(e.target.value)} required className={formInputClasses}>
                    <option value="" disabled>Select a customer</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
            </div>
            <div className="relative">
                <label className="block text-sm font-medium">Add Product</label>
                <input type="text" value={productSearch} onChange={e => setProductSearch(e.target.value)} placeholder="Search products..." className={formInputClasses} />
                {filteredProducts.length > 0 && (
                    <ul className="absolute z-10 w-full bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded-md mt-1 max-h-40 overflow-y-auto shadow-lg">
                        {filteredProducts.map(p => <li key={p.id} onClick={() => handleAddItem(p)} className="p-2 hover:bg-primary-light cursor-pointer">{p.name} <span className="text-xs text-gray-500 dark:text-gray-300">(Stock: {p.stock})</span></li>)}
                    </ul>
                )}
            </div>
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Total</th><th></th></tr></thead><tbody>{items.map(item => (<tr key={item.productId}><td>{item.productName}</td><td><input type="number" value={item.quantity} onChange={e => handleQuantityChange(item.productId, Number(e.target.value))} className={`w-16 ${tableInputClasses}`} min="1"/></td>
            <td className="flex items-center"><span className="mr-1">₹</span><input type="number" value={item.price} onChange={e => handlePriceChange(item.productId, Number(e.target.value))} className={`w-20 ${tableInputClasses}`} min="0"/><button type="button" onClick={() => handleSuggestPrice(item.productId)} disabled={!!suggestionLoadingProductId} className="ml-2 p-1 text-yellow-500 hover:text-yellow-400 disabled:text-gray-400" title="Get AI Price Suggestion">{suggestionLoadingProductId === item.productId ? (<div className="w-4 h-4"><Spinner /></div>) : (<svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>)}</button></td>
            <td>₹{(item.price * item.quantity).toFixed(2)}</td><td><button type="button" onClick={() => handleRemoveItem(item.productId)} className="text-red-500 hover:text-red-600 font-bold text-lg">&times;</button></td></tr>))}</tbody></table></div>
            <div className="grid grid-cols-2 gap-4 pt-4 border-t dark:border-gray-600">
                <div className="space-y-2">
                    <div><label>Discount (₹)</label><input type="number" value={discount} onChange={e => setDiscount(Number(e.target.value))} className={formInputClasses}/></div>
                    <div><label>Tax (%)</label><input type="number" value={taxPercent} onChange={e => setTaxPercent(Number(e.target.value))} className={formInputClasses}/></div>
                    <div><label>Payment Method</label><select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value as any)} className={formInputClasses}><option>Cash</option><option>Bank</option><option>UPI</option><option>Card</option></select></div>
                    <div><label>Status</label><select value={status} onChange={e => setStatus(e.target.value as any)} className={formInputClasses}><option>Paid</option><option>Due</option></select></div>
                </div>
                <div className="text-right space-y-1"><p>Subtotal: <span className="font-semibold">₹{subtotal.toFixed(2)}</span></p><p>Discount: <span className="font-semibold text-red-500">- ₹{discount.toFixed(2)}</span></p><p>Tax ({taxPercent}%): <span className="font-semibold">₹{taxAmount.toFixed(2)}</span></p><hr className="my-1 dark:border-gray-600" /><p className="text-xl font-bold">Total: <span className="text-primary">₹{total.toFixed(2)}</span></p></div>
            </div>
            <div className="flex justify-end space-x-2 pt-4"><button type="button" onClick={onClose} className="bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed">Cancel</button><button type="submit" className="bg-primary hover:bg-primary-dark text-white font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed">Create Invoice</button></div>
        </form>
         <Modal isOpen={!!suggestionData} onClose={() => setSuggestionData(null)} title={`Price Suggestion for ${suggestionData?.product.name}`}>
            {suggestionData && (
                <div className="p-2 space-y-4">
                    <div className="text-center">
                        <p className="text-lg text-gray-500 dark:text-gray-400">Suggested Price</p>
                        <p className="text-4xl font-bold text-primary">₹{suggestionData.suggestion.suggestedPrice.toFixed(2)}</p>
                    </div>
                    <div>
                        <p className="font-semibold text-gray-700 dark:text-gray-300">AI Reasoning:</p>
                        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 p-3 rounded-md">{suggestionData.suggestion.reasoning}</p>
                    </div>
                        <div className="flex justify-end space-x-2 pt-4">
                        <button type="button" onClick={() => setSuggestionData(null)} className="bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed">Cancel</button>
                        <button type="button" onClick={handleApplySuggestion} className="bg-primary hover:bg-primary-dark text-white font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed">Apply Price</button>
                    </div>
                </div>
            )}
        </Modal>
        </>
    );
};

// --- ReturnExchangeForm Component ---
const ReturnExchangeForm: React.FC<{ invoice: Invoice; onClose: () => void }> = ({ invoice, onClose }) => {
    const products = useLiveQuery(() => db.products.toArray());
    const [returnedQuantities, setReturnedQuantities] = useState<{ [productId: string]: number }>({});
    const [exchangeItems, setExchangeItems] = useState<InvoiceItem[]>([]);
    const [notes, setNotes] = useState('');
    const [productSearch, setProductSearch] = useState('');

    const handleReturnQtyChange = (item: InvoiceItem, qty: number) => {
        const newQty = Math.max(0, Math.min(item.quantity, qty));
        setReturnedQuantities(prev => ({ ...prev, [item.productId]: newQty }));
    };
    
    const handleAddExchangeItem = (product: Product) => {
        if (exchangeItems.find(item => item.productId === product.id)) return;
        if(product.stock <= 0) { alert(`Product ${product.name} is out of stock.`); return; }
        setExchangeItems(prev => [...prev, { productId: product.id, productName: product.name, quantity: 1, price: product.price }]);
        setProductSearch('');
    };

    const handleExchangeQtyChange = (productId: string, quantity: number) => {
        const product = products?.find(p => p.id === productId);
        if(!product) return;
        if(quantity > product.stock) {
            alert(`Only ${product.stock} units of ${product.name} available.`);
            setExchangeItems(prev => prev.map(item => item.productId === productId ? { ...item, quantity: product.stock } : item));
            return;
        }
        setExchangeItems(prev => prev.map(item => item.productId === productId ? { ...item, quantity: Math.max(0, quantity) } : item));
    };

    const handleRemoveExchangeItem = (productId: string) => setExchangeItems(prev => prev.filter(item => item.productId !== productId));

    const returnValue = useMemo(() => invoice.items.reduce((acc, item) => acc + (item.price * (returnedQuantities[item.productId] || 0)), 0), [invoice.items, returnedQuantities]);
    const exchangeValue = useMemo(() => exchangeItems.reduce((acc, item) => acc + item.price * item.quantity, 0), [exchangeItems]);
    const netTotal = exchangeValue - returnValue;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const returnedItems = Object.entries(returnedQuantities)
            .filter(([, qty]) => qty > 0)
            .map(([productId, quantity]) => {
                const item = invoice.items.find(i => i.productId === productId)!;
                return { productId, quantity, name: item.productName, price: item.price };
            });

        if (returnedItems.length === 0 && exchangeItems.length === 0) {
            alert("Please specify items to return or exchange.");
            return;
        }

        try {
            await agroDataService.processReturnExchange({ originalInvoice: invoice, returnedItems, exchangeItems, notes });
            onClose();
        } catch (error) {
            alert(error instanceof Error ? error.message : "An unknown error occurred.");
        }
    };

    const filteredProducts = useMemo(() => {
        if (!productSearch || !products) return [];
        return products.filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()) && !exchangeItems.some(i => i.productId === p.id));
    }, [productSearch, products, exchangeItems]);

    return (
        <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto p-1">
            <div>
                <h4 className="font-semibold">Items to Return</h4>
                <div className="overflow-x-auto mt-2"><table className="w-full text-sm"><thead><tr><th>Product</th><th>Purchased Qty</th><th>Return Qty</th></tr></thead><tbody>
                    {invoice.items.map(item => (
                        <tr key={item.productId}>
                            <td>{item.productName}</td>
                            <td>{item.quantity}</td>
                            <td><input type="number" value={returnedQuantities[item.productId] || 0} onChange={e => handleReturnQtyChange(item, parseInt(e.target.value))} className={`w-20 ${tableInputClasses}`} min="0" max={item.quantity} /></td>
                        </tr>
                    ))}
                </tbody></table></div>
            </div>
             <div className="relative">
                <h4 className="font-semibold">Items to Exchange For</h4>
                <input type="text" value={productSearch} onChange={e => setProductSearch(e.target.value)} placeholder="Search products to add..." className={formInputClasses} />
                {filteredProducts.length > 0 && (
                    <ul className="absolute z-10 w-full bg-white dark:bg-gray-600 border dark:border-gray-500 rounded-md mt-1 max-h-40 overflow-y-auto shadow-lg">
                        {filteredProducts.map(p => <li key={p.id} onClick={() => handleAddExchangeItem(p)} className="p-2 hover:bg-primary-light cursor-pointer">{p.name} <span className="text-xs text-gray-500 dark:text-gray-300">(Stock: {p.stock})</span></li>)}
                    </ul>
                )}
                 {exchangeItems.length > 0 && <div className="overflow-x-auto mt-2"><table className="w-full text-sm"><thead><tr><th>Product</th><th>Qty</th><th>Price</th><th></th></tr></thead><tbody>{exchangeItems.map(item => (<tr key={item.productId}><td>{item.productName}</td><td><input type="number" value={item.quantity} onChange={e => handleExchangeQtyChange(item.productId, Number(e.target.value))} className={`w-16 ${tableInputClasses}`} min="1"/></td><td>₹{item.price.toFixed(2)}</td><td><button type="button" onClick={() => handleRemoveExchangeItem(item.productId)} className="text-red-500 font-bold text-lg">&times;</button></td></tr>))}</tbody></table></div>}
            </div>
            <div>
                <label className="block text-sm font-medium">Notes / Reason for Return</label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className={formInputClasses}></textarea>
            </div>
            <div className="pt-4 border-t dark:border-gray-600 text-right space-y-1">
                <p>Total Return Value: <span className="font-semibold text-red-500">- ₹{returnValue.toFixed(2)}</span></p>
                <p>Total Exchange Value: <span className="font-semibold text-green-500">+ ₹{exchangeValue.toFixed(2)}</span></p>
                <hr className="my-1 dark:border-gray-600" />
                <p className="text-xl font-bold">
                    Net Amount: <span className={netTotal >= 0 ? 'text-primary' : 'text-red-500'}>
                        {netTotal >= 0 ? `To Collect: ₹${netTotal.toFixed(2)}` : `To Refund: ₹${-netTotal.toFixed(2)}`}
                    </span>
                </p>
            </div>
            <div className="flex justify-end space-x-2 pt-4"><button type="button" onClick={onClose} className="bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed">Cancel</button><button type="submit" className="bg-primary hover:bg-primary-dark text-white font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed">Process Return/Exchange</button></div>
        </form>
    );
};

const BillingCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode }> = ({ title, value, icon }) => (
  <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-md flex items-center justify-between">
    <div>
      <p className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase">{title}</p>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
    </div>
    <div className="text-primary-dark">{icon}</div>
  </div>
);

// --- Billing Component (Main) ---
export const Billing: React.FC = () => {
    const invoices = useLiveQuery(() => db.invoices.orderBy('date').reverse().toArray());
    const [isInvoiceFormOpen, setIsInvoiceFormOpen] = useState(false);
    const [isCustomerManagerOpen, setIsCustomerManagerOpen] = useState(false);
    const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
    const [invoiceForReturn, setInvoiceForReturn] = useState<Invoice | null>(null);
    const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<'All' | 'Paid' | 'Due' | 'Returned'>('All');
    const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
    
    const [customizationSettings, setCustomizationSettings] = useState<InvoiceCustomizationSettings>({
        logo: '',
        companyName: 'Gajanan Agro Agency',
        address: 'At Post, Taluka, District,\nMaharashtra, India',
        gstin: 'YOUR_GSTIN_HERE',
        footerNotes: 'Thank you for your business!',
    });

    useEffect(() => {
        const savedSettings = localStorage.getItem('invoiceCustomization');
        if (savedSettings) {
            setCustomizationSettings(JSON.parse(savedSettings));
        }
    }, []);
    
    const stats = useMemo(() => {
        if (!invoices) return { totalOutstanding: 0, revenueLast30Days: 0, newInvoicesThisMonth: 0 };
        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        let totalOutstanding = 0;
        let revenueLast30Days = 0;
        let newInvoicesThisMonth = 0;

        invoices.forEach(inv => {
            const invDate = new Date(inv.date);
            if (inv.status === 'Due') {
                totalOutstanding += inv.total;
            }
            if (inv.status === 'Paid' && invDate >= thirtyDaysAgo) {
                revenueLast30Days += inv.total;
            }
            if (invDate >= firstDayOfMonth) {
                newInvoicesThisMonth++;
            }
        });
        return { totalOutstanding, revenueLast30Days, newInvoicesThisMonth };
    }, [invoices]);


    const filteredInvoices = useMemo(() => {
        if (!invoices) return [];
        return invoices.filter(inv => {
            const statusMatch = statusFilter === 'All' || inv.status === statusFilter;
            const searchTermLower = searchTerm.toLowerCase();
            const searchMatch = searchTerm === '' ||
                inv.id.toLowerCase().includes(searchTermLower) ||
                inv.customerName.toLowerCase().includes(searchTermLower);
            return statusMatch && searchMatch;
        });
    }, [invoices, searchTerm, statusFilter]);

    const handleSettingsChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const newSettings = { ...customizationSettings, [name]: value };
        setCustomizationSettings(newSettings);
        localStorage.setItem('invoiceCustomization', JSON.stringify(newSettings));
    };

    const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const newSettings = { ...customizationSettings, logo: reader.result as string };
                setCustomizationSettings(newSettings);
                localStorage.setItem('invoiceCustomization', JSON.stringify(newSettings));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleRemoveLogo = () => {
        const newSettings = { ...customizationSettings, logo: '' };
        setCustomizationSettings(newSettings);
        localStorage.setItem('invoiceCustomization', JSON.stringify(newSettings));
    };

    const handlePrintInvoice = () => {
        window.print();
    };

     const handleDownloadPdf = async () => {
        if (!viewingInvoice) return;
        
        const invoiceElement = document.getElementById('invoice-content');
        if (!invoiceElement) {
            console.error('Invoice content element not found!');
            return;
        }

        setIsDownloadingPdf(true);

        try {
            const canvas = await window.html2canvas(invoiceElement, {
                scale: 2, // Improve resolution
                useCORS: true,
            });
            
            const imgData = canvas.toDataURL('image/png');
            
            // A4 size: 210mm x 297mm
            const pdf = new window.jspdf.jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });

            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            
            const canvasWidth = canvas.width;
            const canvasHeight = canvas.height;
            
            const ratio = canvasWidth / canvasHeight;
            
            let imgWidth = pdfWidth - 20; // with margin
            let imgHeight = imgWidth / ratio;
            
            if (imgHeight > pdfHeight - 20) {
                imgHeight = pdfHeight - 20;
                imgWidth = imgHeight * ratio;
            }
            
            const xOffset = (pdfWidth - imgWidth) / 2;
            const yOffset = 10;

            pdf.addImage(imgData, 'PNG', xOffset, yOffset, imgWidth, imgHeight);
            pdf.save(`Invoice-${viewingInvoice.id}.pdf`);
        } catch (error) {
            console.error('Error generating PDF:', error);
            alert('Failed to generate PDF. Please try again.');
        } finally {
            setIsDownloadingPdf(false);
        }
    };

    const handleOpenReturnModal = (invoice: Invoice) => {
        setInvoiceForReturn(invoice);
        setIsReturnModalOpen(true);
    };

    const handleCloseReturnModal = () => {
        setIsReturnModalOpen(false);
        setInvoiceForReturn(null);
    };

    const getStatusChip = (status: Invoice['status']) => {
        switch (status) {
            case 'Paid': return <span className="px-2 py-1 text-xs font-medium text-green-800 bg-green-100 rounded-full dark:bg-green-900 dark:text-green-300">Paid</span>;
            case 'Due': return <span className="px-2 py-1 text-xs font-medium text-yellow-800 bg-yellow-100 rounded-full dark:bg-yellow-900 dark:text-yellow-300">Due</span>;
            case 'Returned': return <span className="px-2 py-1 text-xs font-medium text-gray-800 bg-gray-200 rounded-full dark:bg-gray-600 dark:text-gray-300">Returned</span>;
        }
    };

    const FilterButton: React.FC<{ status: typeof statusFilter, label: string }> = ({ status, label }) => (
        <button
            onClick={() => setStatusFilter(status)}
            className={`px-3 py-1 text-sm rounded-md transition-colors duration-200 ${statusFilter === status ? 'bg-primary text-white' : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'}`}
        >{label}</button>
    );

    return (
        <div className="space-y-6">
            
            {/* Header and Stats */}
            <div className="flex justify-between items-center gap-2 flex-wrap">
                <h2 className="text-2xl font-semibold text-gray-800 dark:text-white">Billing Dashboard</h2>
                <div className="flex gap-2">
                    <button onClick={() => setIsCustomerManagerOpen(true)} className="bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed">Manage Customers</button>
                    <button onClick={() => setIsInvoiceFormOpen(true)} className="bg-primary hover:bg-primary-dark text-white font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed">Create New Invoice</button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <BillingCard title="Total Outstanding" value={`₹${stats.totalOutstanding.toLocaleString('en-IN')}`} icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} />
                <BillingCard title="Revenue (Last 30 Days)" value={`₹${stats.revenueLast30Days.toLocaleString('en-IN')}`} icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>} />
                <BillingCard title="New Invoices (This Month)" value={stats.newInvoicesThisMonth} icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>} />
            </div>

            {/* Invoice List */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
                 <div className="flex justify-between items-center mb-4 flex-wrap gap-4">
                    <div className="relative flex-grow max-w-sm">
                         <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                        </span>
                        <input type="text" placeholder="Search by ID or Customer..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={searchInputClasses} />
                    </div>
                    <div className="flex space-x-2">
                        <FilterButton status="All" label="All" />
                        <FilterButton status="Paid" label="Paid" />
                        <FilterButton status="Due" label="Due" />
                        <FilterButton status="Returned" label="Returned" />
                    </div>
                </div>
                <div className="overflow-x-auto">
                     <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                        <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                            <tr><th>Invoice #</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th>Action</th></tr>
                        </thead>
                        <tbody>
                            {!invoices && (<tr><td colSpan={6} className="text-center p-4"><Spinner /></td></tr>)}
                            {filteredInvoices.length === 0 && invoices && (
                                <tr><td colSpan={6} className="text-center p-8 text-gray-500 dark:text-gray-400">No invoices match your criteria.</td></tr>
                            )}
                            {filteredInvoices?.map(inv => (
                                <tr key={inv.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                                    <td className="px-6 py-4 font-medium">{inv.id}</td><td>{inv.customerName}</td><td>{new Date(inv.date).toLocaleDateString()}</td><td>₹{inv.total.toLocaleString('en-IN')}</td>
                                    <td>{getStatusChip(inv.status)}</td>
                                    <td className="px-6 py-4 flex items-center space-x-2 whitespace-nowrap">
                                        <button 
                                            onClick={() => setViewingInvoice(inv)} 
                                            className="flex items-center justify-center px-3 py-1.5 text-xs font-semibold text-primary-dark dark:text-primary-light bg-primary/10 hover:bg-primary/20 dark:bg-primary/20 dark:hover:bg-primary/30 rounded-md transition-all duration-200 transform hover:scale-105"
                                            aria-label={`View invoice ${inv.id}`}
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                            </svg>
                                            View
                                        </button>
                                        {inv.status === 'Paid' && (
                                            <button 
                                                onClick={() => handleOpenReturnModal(inv)} 
                                                className="flex items-center justify-center px-3 py-1.5 text-xs font-semibold text-yellow-700 dark:text-yellow-300 bg-yellow-500/10 hover:bg-yellow-500/20 dark:bg-yellow-500/20 dark:hover:bg-yellow-500/30 rounded-md transition-all duration-200 transform hover:scale-105"
                                                aria-label={`Return or exchange items from invoice ${inv.id}`}
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                                                </svg>
                                                Return/Ex.
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <Modal isOpen={isInvoiceFormOpen} onClose={() => setIsInvoiceFormOpen(false)} title="Create New Invoice"><InvoiceForm onClose={() => setIsInvoiceFormOpen(false)} /></Modal>
            <Modal isOpen={isCustomerManagerOpen} onClose={() => setIsCustomerManagerOpen(false)} title="Customer Management"><CustomerManager onClose={() => setIsCustomerManagerOpen(false)} /></Modal>
            {invoiceForReturn && <Modal isOpen={isReturnModalOpen} onClose={handleCloseReturnModal} title={`Return/Exchange for Invoice ${invoiceForReturn.id}`}><ReturnExchangeForm invoice={invoiceForReturn} onClose={handleCloseReturnModal} /></Modal>}
            {viewingInvoice && (
                <Modal isOpen={!!viewingInvoice} onClose={() => setViewingInvoice(null)} title={`Invoice Details: ${viewingInvoice.id}`} size="5xl">
                    <div className="flex flex-col h-full">
                         <div className="flex-grow grid grid-cols-1 md:grid-cols-3 gap-6 overflow-hidden">
                            {/* Customization Form */}
                            <div className="md:col-span-1 space-y-4 overflow-y-auto pr-4 border-r dark:border-gray-700">
                                <h4 className="text-lg font-semibold">Customize Invoice</h4>
                                <div>
                                    <label className="block text-sm font-medium">Company Logo</label>
                                    <input type="file" accept="image/*" onChange={handleLogoChange} className="mt-1 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-light file:text-primary-dark hover:file:bg-green-200 w-full"/>
                                    {customizationSettings.logo && (
                                        <button onClick={handleRemoveLogo} className="mt-2 text-xs text-red-500 hover:underline transition-colors duration-200">Remove Logo</button>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium">Company Name</label>
                                    <input type="text" name="companyName" value={customizationSettings.companyName} onChange={handleSettingsChange} className={formInputClasses}/>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium">Address</label>
                                    <textarea name="address" value={customizationSettings.address} onChange={handleSettingsChange} rows={3} className={formInputClasses}></textarea>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium">GSTIN</label>
                                    <input type="text" name="gstin" value={customizationSettings.gstin} onChange={handleSettingsChange} className={formInputClasses}/>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium">Footer Notes</label>
                                    <textarea name="footerNotes" value={customizationSettings.footerNotes} onChange={handleSettingsChange} rows={2} className={formInputClasses}></textarea>
                                </div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 pt-2">Your customizations are saved automatically for future invoices.</p>
                            </div>

                            {/* Invoice Preview */}
                            <div className="md:col-span-2 overflow-y-auto">
                                <PrintableInvoice invoice={viewingInvoice} customization={customizationSettings} />
                            </div>
                        </div>
                         <div className="flex-shrink-0 flex justify-end items-center space-x-3 pt-4 mt-4 border-t dark:border-gray-600">
                            <button 
                                onClick={handleDownloadPdf} 
                                disabled={isDownloadingPdf}
                                className="flex items-center justify-center space-x-2 bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isDownloadingPdf ? (
                                    <Spinner />
                                ) : (
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                    </svg>
                                )}
                                <span>{isDownloadingPdf ? 'Downloading...' : 'Download PDF'}</span>
                            </button>
                            <button onClick={handlePrintInvoice} className="flex items-center justify-center space-x-2 bg-primary hover:bg-primary-dark text-white font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed">
                                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                                </svg>
                                <span>Print Invoice</span>
                            </button>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
};