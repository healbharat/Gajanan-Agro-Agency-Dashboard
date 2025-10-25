import React, { useState, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { agroDataService } from '../hooks/useAgroData';
import { Product } from '../types';
import { Modal } from './Modal';
import { Spinner } from './Spinner';

const ProductForm: React.FC<{ product?: Product | null; onSave: (product: Omit<Product, 'id'> | Product) => void; onCancel: () => void; }> = ({ product, onSave, onCancel }) => {
    const [formData, setFormData] = useState({
        name: product?.name || '',
        category: product?.category || 'Seeds',
        stock: product?.stock || 0,
        price: product?.price || 0,
        lowStockThreshold: product?.lowStockThreshold || 10,
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        const isNumeric = ['stock', 'price', 'lowStockThreshold'].includes(name);
        setFormData(prev => ({ ...prev, [name]: isNumeric ? (Number(value) >= 0 ? Number(value) : 0) : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (product) {
            onSave({ ...product, ...formData });
        } else {
            onSave(formData as Omit<Product, 'id'>);
        }
    };
    
    const inputStyles = "mt-1 block w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors duration-200";

    return (
        <form onSubmit={handleSubmit} className="space-y-5 p-2">
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Product Name</label>
                <input type="text" name="name" value={formData.name} onChange={handleChange} required className={inputStyles} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
                <select name="category" value={formData.category} onChange={handleChange} className={inputStyles}>
                    <option>Seeds</option>
                    <option>Fertilizers</option>
                    <option>Pesticides</option>
                    <option>Tools</option>
                </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Stock</label>
                    <input type="number" name="stock" value={formData.stock} onChange={handleChange} required className={inputStyles} />
                </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Price (₹)</label>
                    <input type="number" name="price" value={formData.price} onChange={handleChange} required className={inputStyles} />
                </div>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Low Stock Threshold</label>
                <input type="number" name="lowStockThreshold" value={formData.lowStockThreshold} onChange={handleChange} required className={inputStyles} />
            </div>
            <div className="flex justify-end space-x-3 pt-5">
                <button type="button" onClick={onCancel} className="flex items-center justify-center space-x-2 bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                    <span>Cancel</span>
                </button>
                <button type="submit" className="flex items-center justify-center space-x-2 bg-primary hover:bg-primary-dark text-white font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                    <span>Save Product</span>
                </button>
            </div>
        </form>
    );
};

const StockLevelBar: React.FC<{ stock: number; threshold: number }> = ({ stock, threshold }) => {
    const isLow = stock <= threshold;
    const isWarning = stock > threshold && stock <= threshold * 1.5;
    
    // Define a reasonable max for the progress bar visualization
    const barMax = Math.max(stock, threshold * 2);
    const percentage = Math.min((stock / barMax) * 100, 100);

    let barColor = 'bg-green-500';
    if (isLow) {
        barColor = 'bg-red-500';
    } else if (isWarning) {
        barColor = 'bg-yellow-500';
    }

    return (
        <div className="flex flex-col min-w-[120px]">
            <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
                <span>{stock} units</span>
                <span className={isLow ? 'text-red-500 font-bold' : ''}>Thresh: {threshold}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700 mt-1" title={`Stock: ${stock}, Threshold: ${threshold}`}>
                <div 
                    className={`h-2 rounded-full ${barColor}`} 
                    style={{ width: `${percentage}%` }}
                    role="progressbar"
                    aria-valuenow={stock}
                    aria-valuemin={0}
                    aria-valuemax={barMax}
                    aria-label={`Stock level: ${stock} units`}
                ></div>
            </div>
        </div>
    );
};


export const Inventory: React.FC = () => {
    const products = useLiveQuery(() => db.products.toArray());
    const [isProductModalOpen, setIsProductModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [importStatus, setImportStatus] = useState<{ success: number; errors: string[] } | null>(null);
    const [isImporting, setIsImporting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleAddNew = () => {
        setEditingProduct(null);
        setIsProductModalOpen(true);
    };

    const handleEdit = (product: Product) => {
        setEditingProduct(product);
        setIsProductModalOpen(true);
    };

    const handleSaveProduct = async (productData: Omit<Product, 'id'> | Product) => {
        if ('id' in productData) {
            await agroDataService.updateProduct(productData);
        } else {
            await agroDataService.addProduct(productData as Omit<Product, 'id'>);
        }
        setIsProductModalOpen(false);
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setIsImporting(true);
        setImportStatus(null);
        setIsImportModalOpen(true);

        const reader = new FileReader();
        reader.onload = async (e) => {
            const text = e.target?.result as string;
            const { validProducts, errors } = parseAndValidateCSV(text);

            if (validProducts.length > 0) {
                try {
                    await agroDataService.bulkAddProducts(validProducts);
                } catch (dbError) {
                    errors.push(`Database error: ${dbError instanceof Error ? dbError.message : String(dbError)}`);
                }
            }
            
            setImportStatus({ success: validProducts.length, errors });
            setIsImporting(false);
        };
        reader.onerror = () => {
            setImportStatus({ success: 0, errors: ["Failed to read the file."] });
            setIsImporting(false);
        };

        reader.readAsText(file);
        event.target.value = ''; // Reset file input
    };

    const parseAndValidateCSV = (text: string): { validProducts: Omit<Product, 'id'>[], errors: string[] } => {
        const errors: string[] = [];
        const validProducts: Omit<Product, 'id'>[] = [];
        const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
        
        if (lines.length < 2) {
            return { validProducts, errors: ["CSV file is empty or contains only a header."] };
        }
        
        const header = lines[0].split(',').map(h => h.trim());
        const expectedHeader = ['name', 'category', 'stock', 'price', 'lowStockThreshold'];

        if (header.length !== expectedHeader.length || !header.every((h, i) => h === expectedHeader[i])) {
            return { validProducts, errors: [`Invalid CSV header. Expected: "${expectedHeader.join(',')}"`] };
        }

        const categoryOptions: Product['category'][] = ['Seeds', 'Fertilizers', 'Pesticides', 'Tools'];
        const categoryOptionsLowerCase = categoryOptions.map(c => c.toLowerCase());

        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',');
            if (values.length !== expectedHeader.length) {
                errors.push(`Row ${i + 1}: Incorrect number of columns. Expected ${expectedHeader.length}, found ${values.length}.`);
                continue;
            }

            const [name, category, stockStr, priceStr, thresholdStr] = values.map(v => v.trim());
            
            let hasError = false;

            if (!name) {
                errors.push(`Row ${i + 1}: 'name' cannot be empty.`);
                hasError = true;
            }

            const categoryIndex = categoryOptionsLowerCase.indexOf(category.toLowerCase());
            if (categoryIndex === -1) {
                errors.push(`Row ${i + 1}: Invalid category '${category}'. Must be one of: ${categoryOptions.join(', ')}.`);
                hasError = true;
            }

            const stock = parseInt(stockStr, 10);
            if (isNaN(stock) || stock < 0) {
                errors.push(`Row ${i + 1}: Invalid stock '${stockStr}'. Must be a non-negative number.`);
                hasError = true;
            }

            const price = parseFloat(priceStr);
            if (isNaN(price) || price < 0) {
                errors.push(`Row ${i + 1}: Invalid price '${priceStr}'. Must be a non-negative number.`);
                hasError = true;
            }

            const lowStockThreshold = parseInt(thresholdStr, 10);
            if (isNaN(lowStockThreshold) || lowStockThreshold < 0) {
                errors.push(`Row ${i + 1}: Invalid lowStockThreshold '${thresholdStr}'. Must be a non-negative number.`);
                hasError = true;
            }

            if (!hasError) {
                validProducts.push({
                    name,
                    category: categoryOptions[categoryIndex],
                    stock,
                    price,
                    lowStockThreshold
                });
            }
        }
        return { validProducts, errors };
    };
    
    if (!products) {
        return (
            <div className="flex justify-center items-center h-full">
                <Spinner />
            </div>
        );
    }
    
    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
            <div className="flex justify-between items-center mb-6 flex-wrap gap-2">
                <h2 className="text-2xl font-semibold">Inventory Management</h2>
                <div className="flex space-x-2">
                    <button onClick={handleImportClick} className="bg-primary hover:bg-primary-dark text-white font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                         <span>Import from CSV</span>
                    </button>
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                        accept=".csv, text/csv"
                    />
                    <button onClick={handleAddNew} className="bg-primary hover:bg-primary-dark text-white font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed">
                        Add New Product
                    </button>
                </div>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                        <tr>
                            <th scope="col" className="px-6 py-3">Product Name</th>
                            <th scope="col" className="px-6 py-3">Category</th>
                            <th scope="col" className="px-6 py-3">Stock Level</th>
                            <th scope="col" className="px-6 py-3">Price</th>
                            <th scope="col" className="px-6 py-3">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {products.map(product => (
                            <tr key={product.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                                <td className="px-6 py-4 font-medium text-gray-900 dark:text-white whitespace-nowrap">{product.name}</td>
                                <td className="px-6 py-4">{product.category}</td>
                                <td className="px-6 py-4">
                                    <StockLevelBar stock={product.stock} threshold={product.lowStockThreshold} />
                                </td>
                                <td className="px-6 py-4">₹{product.price.toLocaleString('en-IN')}</td>
                                <td className="px-6 py-4 space-x-2 flex items-center">
                                    <button 
                                        onClick={() => handleEdit(product)} 
                                        className="flex items-center justify-center px-3 py-1.5 text-xs font-semibold text-primary-dark dark:text-primary-light bg-primary/10 hover:bg-primary/20 dark:bg-primary/20 dark:hover:bg-primary/30 rounded-md transition-all duration-200 transform hover:scale-105"
                                        aria-label={`Edit ${product.name}`}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L15.232 5.232z" />
                                        </svg>
                                        Edit
                                    </button>
                                    <button 
                                        onClick={() => agroDataService.deleteProduct(product.id)} 
                                        className="flex items-center justify-center px-3 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400 bg-red-500/10 hover:bg-red-500/20 dark:bg-red-500/20 dark:hover:bg-red-500/30 rounded-md transition-all duration-200 transform hover:scale-105"
                                        aria-label={`Delete ${product.name}`}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <Modal isOpen={isProductModalOpen} onClose={() => setIsProductModalOpen(false)} title={editingProduct ? 'Edit Product' : 'Add New Product'}>
                <ProductForm product={editingProduct} onSave={handleSaveProduct} onCancel={() => setIsProductModalOpen(false)} />
            </Modal>

            <Modal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} title="CSV Import Status">
                {isImporting ? (
                    <div className="flex flex-col items-center justify-center h-48">
                        <Spinner />
                        <p className="mt-4 text-gray-600 dark:text-gray-300">Importing products, please wait...</p>
                    </div>
                ) : importStatus && (
                    <div className="space-y-4">
                        <div>
                            <h4 className="font-semibold text-lg text-gray-800 dark:text-white">Import Complete</h4>
                            <p className="text-green-600 dark:text-green-400 mt-1">Successfully imported: {importStatus.success} products.</p>
                        </div>
                        {importStatus.errors.length > 0 && (
                            <div>
                                <p className="font-semibold text-red-600 dark:text-red-400">Failed to import: {importStatus.errors.length} rows.</p>
                                <ul className="mt-2 text-sm text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 p-3 rounded-md max-h-60 overflow-y-auto">
                                    {importStatus.errors.map((error, index) => (
                                        <li key={index} className="py-1 border-b border-gray-200 dark:border-gray-600 last:border-b-0">{error}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        <div className="flex justify-end pt-4">
                            <button onClick={() => setIsImportModalOpen(false)} className="bg-primary hover:bg-primary-dark text-white font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed">Close</button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};