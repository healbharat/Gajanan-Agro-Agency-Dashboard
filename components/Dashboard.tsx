import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { Product } from '../types';
import { getStockRecommendation } from '../services/geminiService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Spinner } from './Spinner';
import { Modal } from './Modal';


const DashboardCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode }> = ({ title, value, icon }) => (
  <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md flex items-center justify-between transition-transform transform hover:scale-105">
    <div>
      <p className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase">{title}</p>
      <p className="text-3xl font-bold text-gray-900 dark:text-white">{value}</p>
    </div>
    <div className="bg-primary-light text-primary-dark p-3 rounded-full">
      {icon}
    </div>
  </div>
);

const LowStockAlert: React.FC<{ products: Product[] | undefined }> = ({ products }) => {
  if (!products) return null;
  
  const lowStockItems = products.filter(p => p.stock <= p.lowStockThreshold);

  if (lowStockItems.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
        <h3 className="text-xl font-semibold mb-4">Low Stock Alerts</h3>
        <p className="text-gray-600 dark:text-gray-300">All products are well-stocked. Great job!</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
      <h3 className="text-xl font-semibold mb-4 text-red-500">Low Stock Alerts</h3>
      <ul className="space-y-2">
        {lowStockItems.map(item => (
          <li key={item.id} className="flex justify-between items-center text-sm">
            <span className="font-medium text-gray-700 dark:text-gray-200">{item.name}</span>
            <span className="text-red-600 dark:text-red-400 font-bold">{item.stock} units left</span>
          </li>
        ))}
      </ul>
    </div>
  );
};


export const Dashboard: React.FC = () => {
  const products = useLiveQuery(() => db.products.toArray());
  const invoices = useLiveQuery(() => db.invoices.toArray());
  
  const [loadingRecommendation, setLoadingRecommendation] = useState(false);
  const [recommendation, setRecommendation] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const totalRevenue = useMemo(() => 
    (invoices || []).reduce((acc, inv) => acc + inv.total, 0), 
    [invoices]
  );
  
  const totalSales = invoices?.length || 0;
  
  const distinctProducts = products?.length || 0;

  const salesData = useMemo(() => {
    if (!invoices) return [];
    const data: { [key: string]: number } = {};
    const sortedInvoices = [...invoices].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    sortedInvoices.forEach(inv => {
      const month = new Date(inv.date).toLocaleString('default', { month: 'short' });
      data[month] = (data[month] || 0) + inv.total;
    });
    return Object.keys(data).map(month => ({ name: month, Revenue: data[month] }));
  }, [invoices]);

  const handleGetRecommendation = async () => {
    setLoadingRecommendation(true);
    setRecommendation('');
    setIsModalOpen(true);
    try {
        const result = await getStockRecommendation(products);
        setRecommendation(result);
    } catch (error) {
        setRecommendation(error instanceof Error ? error.message : "An unknown error occurred.");
    } finally {
        setLoadingRecommendation(false);
    }
  };
  
  if (!products || !invoices) {
    return (
        <div className="flex justify-center items-center h-full">
            <Spinner />
        </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <DashboardCard title="Total Revenue" value={`₹${totalRevenue.toLocaleString('en-IN')}`} icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v.01" /></svg>} />
        <DashboardCard title="Total Sales" value={totalSales} icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>} />
        <DashboardCard title="Product Varieties" value={distinctProducts} icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
          <h3 className="text-xl font-semibold mb-4">Monthly Revenue</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={salesData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,128,128,0.2)" />
              <XAxis dataKey="name" tick={{ fill: '#9ca3af' }} />
              <YAxis tick={{ fill: '#9ca3af' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(31, 41, 55, 0.8)',
                  borderColor: '#4b5563',
                  borderRadius: '0.5rem',
                }}
                cursor={{fill: 'rgba(75, 85, 99, 0.2)'}}
              />
              <Legend />
              <Bar dataKey="Revenue" fill="#f97316" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="space-y-6">
          <LowStockAlert products={products} />
           <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
              <h3 className="text-xl font-semibold mb-4">Smart Stock Helper</h3>
              <p className="text-gray-600 dark:text-gray-300 mb-4 text-sm">Let AI analyze your low-stock items and suggest what to reorder.</p>
              <button
                onClick={handleGetRecommendation}
                disabled={loadingRecommendation}
                className="w-full flex items-center justify-center bg-primary hover:bg-primary-dark text-white font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loadingRecommendation ? <Spinner/> : "Get Recommendation"}
              </button>
            </div>
        </div>
      </div>
       <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="AI Stock Recommendation">
            {loadingRecommendation ? (
                <div className="flex justify-center items-center h-48">
                    <Spinner />
                </div>
            ) : (
                <div className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap p-4">{recommendation}</div>
            )}
        </Modal>
    </div>
  );
};