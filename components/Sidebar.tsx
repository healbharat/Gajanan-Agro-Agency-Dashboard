import React from 'react';
import { Page } from '../types';
import { ICONS } from '../constants';

interface SidebarProps {
  activePage: Page;
  setActivePage: (page: Page) => void;
}

const NavItem: React.FC<{
  page: Page;
  label: string;
  icon: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
}> = ({ page, label, icon, isActive, onClick }) => {
  return (
    <li className="mb-2">
      <a
        href="#"
        onClick={(e) => {
            e.preventDefault();
            onClick();
        }}
        className={`flex items-center p-3 rounded-lg transition-colors duration-200 ${
          isActive
            ? 'bg-primary text-white shadow-lg'
            : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
        }`}
      >
        {icon}
        <span className="ml-4 font-medium">{label}</span>
      </a>
    </li>
  );
};

export const Sidebar: React.FC<SidebarProps> = ({ activePage, setActivePage }) => {
  return (
    <aside className="w-64 flex-shrink-0 bg-white dark:bg-gray-800 shadow-md hidden md:block">
      <div className="flex items-center justify-center h-20 border-b dark:border-gray-700">
        <div className="flex items-center space-x-2">
            {ICONS.logo}
            <span className="text-xl font-bold text-gray-800 dark:text-white">Gajanan</span>
        </div>
      </div>
      <nav className="p-4">
        <ul>
          <NavItem 
            page="dashboard" 
            label="Dashboard" 
            icon={ICONS.dashboard} 
            isActive={activePage === 'dashboard'} 
            onClick={() => setActivePage('dashboard')} 
          />
          <NavItem 
            page="inventory" 
            label="Inventory" 
            icon={ICONS.inventory} 
            isActive={activePage === 'inventory'} 
            onClick={() => setActivePage('inventory')} 
          />
          <NavItem 
            page="billing" 
            label="Billing" 
            icon={ICONS.billing} 
            isActive={activePage === 'billing'} 
            onClick={() => setActivePage('billing')} 
          />
          <NavItem 
            page="advisor" 
            label="Agri-Advisor" 
            icon={ICONS.advisor} 
            isActive={activePage === 'advisor'} 
            onClick={() => setActivePage('advisor')} 
          />
          <NavItem 
            page="security" 
            label="Security & Data" 
            icon={ICONS.security} 
            isActive={activePage === 'security'} 
            onClick={() => setActivePage('security')} 
          />
        </ul>
      </nav>
    </aside>
  );
};