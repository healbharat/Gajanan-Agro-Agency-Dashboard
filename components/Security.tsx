import React, { useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { agroDataService } from '../hooks/useAgroData';
import { Spinner } from './Spinner';

export const Security: React.FC = () => {
    const auditLogs = useLiveQuery(() => db.auditLogs.orderBy('timestamp').reverse().toArray());
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleExport = () => {
        agroDataService.exportData();
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = async (e) => {
                const text = e.target?.result;
                if (typeof text === 'string') {
                    if (window.confirm("Are you sure you want to import this file? This will overwrite all current data.")) {
                        await agroDataService.importData(text);
                        alert("Data imported successfully!");
                    }
                }
            };
            reader.readAsText(file);
            // Reset file input
            event.target.value = '';
        }
    };

    return (
        <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
                <h2 className="text-2xl font-semibold mb-4">Data Management</h2>
                <p className="text-gray-600 dark:text-gray-300 mb-6">Export all your application data as a JSON file for backup, or import a previously saved backup to restore your data.</p>
                <div className="flex space-x-4">
                    <button onClick={handleExport} className="bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed">
                        Export Data to JSON
                    </button>
                    <button onClick={handleImportClick} className="bg-primary hover:bg-primary-dark text-white font-bold text-sm py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed">
                        Import Data from JSON
                    </button>
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                        accept="application/json"
                    />
                </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
                <h2 className="text-2xl font-semibold mb-4">Audit Trail</h2>
                <p className="text-gray-600 dark:text-gray-300 mb-6">A log of all significant actions performed within the application.</p>
                <div className="overflow-x-auto max-h-[60vh]">
                    <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                        <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400 sticky top-0">
                            <tr>
                                <th scope="col" className="px-6 py-3">Timestamp</th>
                                <th scope="col" className="px-6 py-3">User</th>
                                <th scope="col" className="px-6 py-3">Action</th>
                                <th scope="col" className="px-6 py-3">Details</th>
                            </tr>
                        </thead>
                        <tbody>
                            {!auditLogs && (<tr><td colSpan={4} className="text-center p-4"><Spinner /></td></tr>)}
                            {auditLogs?.map(log => (
                                <tr key={log.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                                    <td className="px-6 py-4 whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td>
                                    <td className="px-6 py-4">{log.user}</td>
                                    <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">{log.action}</td>
                                    <td className="px-6 py-4">{log.details}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};