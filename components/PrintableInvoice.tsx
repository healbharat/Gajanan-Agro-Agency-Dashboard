import React from 'react';
import { Invoice, InvoiceCustomizationSettings } from '../types';

export const PrintableInvoice: React.FC<{ invoice: Invoice; customization: InvoiceCustomizationSettings }> = ({ invoice, customization }) => {
    
    const taxAmount = (invoice.subtotal - invoice.discount) * (invoice.taxPercent / 100);

    return (
        <div id="invoice-content" className="p-6 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-200">
            <style>{`
                @media print {
                    body * {
                        visibility: hidden;
                    }
                    #invoice-content, #invoice-content * {
                        visibility: visible;
                    }
                    #invoice-content {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100%;
                    }
                    .no-print {
                        display: none;
                    }
                    #invoice-header-title {
                        color: #f97316 !important; /* Use important to override Tailwind in print mode */
                         -webkit-print-color-adjust: exact;
                        color-adjust: exact;
                    }
                }
            `}</style>
            {/* Header */}
            <div className="flex justify-between items-start pb-4 border-b dark:border-gray-700">
                <div className="flex items-center space-x-4">
                    {customization.logo && <img src={customization.logo} alt="Company Logo" className="h-16 w-16 object-contain" />}
                    <div>
                        <h1 id="invoice-header-title" className="text-2xl font-bold text-primary">{customization.companyName}</h1>
                        <p className="whitespace-pre-line">{customization.address}</p>
                        {customization.gstin && <p><strong>GSTIN:</strong> {customization.gstin}</p>}
                    </div>
                </div>
                <div className="text-right">
                    <h2 className="text-xl font-semibold">INVOICE</h2>
                    <p><strong>Invoice #:</strong> {invoice.id}</p>
                    <p><strong>Date:</strong> {new Date(invoice.date).toLocaleDateString()}</p>
                </div>
            </div>

            {/* Customer Info */}
            <div className="py-4">
                <h3 className="font-semibold mb-1">Bill To:</h3>
                <p>{invoice.customerName}</p>
            </div>

            {/* Items Table */}
            <table className="w-full text-left">
                <thead className="border-b dark:border-gray-700">
                    <tr>
                        <th className="py-2">Item</th>
                        <th className="py-2 text-center">Quantity</th>
                        <th className="py-2 text-right">Rate</th>
                        <th className="py-2 text-right">Amount</th>
                    </tr>
                </thead>
                <tbody>
                    {invoice.items.map(item => (
                        <tr key={item.productId} className="border-b dark:border-gray-700">
                            <td className="py-2">{item.productName}</td>
                            <td className="py-2 text-center">{item.quantity}</td>
                            <td className="py-2 text-right">₹{item.price.toFixed(2)}</td>
                            <td className="py-2 text-right">₹{(item.price * item.quantity).toFixed(2)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Totals */}
            <div className="flex justify-end mt-4">
                <div className="w-full max-w-xs space-y-2">
                    <div className="flex justify-between"><span>Subtotal</span><span>₹{invoice.subtotal.toFixed(2)}</span></div>
                    <div className="flex justify-between"><span>Discount</span><span className="text-red-500">- ₹{invoice.discount.toFixed(2)}</span></div>
                        <div className="flex justify-between"><span>Tax ({invoice.taxPercent}%)</span><span>₹{taxAmount.toFixed(2)}</span></div>
                    <div className="flex justify-between font-bold text-lg border-t pt-2 dark:border-gray-700"><span>Grand Total</span><span>₹{invoice.total.toFixed(2)}</span></div>
                </div>
            </div>

                {/* Payment Status & Footer */}
            <div className="mt-6 pt-4 border-t dark:border-gray-700">
                <p><strong>Payment Method:</strong> {invoice.paymentMethod}</p>
                <p><strong>Status:</strong> <span className={invoice.status === 'Paid' ? 'text-green-500' : 'text-yellow-500'}>{invoice.status}</span></p>
                {customization.footerNotes && (
                    <div className="mt-4 text-xs text-gray-500 dark:text-gray-400">
                        <p className="font-semibold">Notes:</p>
                        <p className="whitespace-pre-line">{customization.footerNotes}</p>
                    </div>
                )}
            </div>
        </div>
    );
};