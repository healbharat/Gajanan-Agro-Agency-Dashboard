import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { Inventory } from './components/Inventory';
import { Billing } from './components/Billing';
import { AgriAdvisor } from './components/AgriAdvisor';
import { Security } from './components/Security';
import { Login } from './components/Login';
import { Page, User } from './types';
import { agroDataService, initDB } from './hooks/useAgroData';

const App: React.FC = () => {
  const [activePage, setActivePage] = useState<Page>('dashboard');
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    // Initialize and seed the database if it's the first run
    initDB();
  }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    agroDataService.setCurrentUser(user);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    agroDataService.setCurrentUser(null);
    setActivePage('dashboard');
  };

  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  const renderContent = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard />;
      case 'inventory':
        return <Inventory />;
      case 'billing':
        return <Billing />;
      case 'advisor':
        return <AgriAdvisor user={currentUser} />;
      case 'security':
        return <Security />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200">
      <Sidebar activePage={activePage} setActivePage={setActivePage} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header shopName="Gajanan Agro Agency" user={currentUser} onLogout={handleLogout} />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-4 sm:p-6 lg:p-8">
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

export default App;