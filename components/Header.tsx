import React, { useState } from 'react';
import { User } from '../types';

interface HeaderProps {
  shopName: string;
  user: User;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ shopName, user, onLogout }) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const getInitials = (name: string) => name.charAt(0).toUpperCase();

  return (
    <header className="flex items-center justify-between h-20 px-6 bg-white dark:bg-gray-800 border-b dark:border-gray-700 shadow-sm">
      <h1 className="text-2xl font-semibold text-gray-800 dark:text-white">{shopName}</h1>
      <div className="flex items-center">
        <div className="relative">
          <button onClick={() => setNotificationOpen(!notificationOpen)} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </button>
           {notificationOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-700 rounded-md shadow-lg py-2 z-50">
                <div className="px-4 py-2 text-sm font-semibold text-gray-800 dark:text-gray-200">Notifications</div>
                <div className="border-t border-gray-200 dark:border-gray-600 my-1"></div>
                <div className="px-4 py-3 text-center text-sm text-gray-500 dark:text-gray-400">
                    No new notifications.
                </div>
            </div>
          )}
        </div>
        <div className="ml-4 relative">
            <button onClick={() => setDropdownOpen(!dropdownOpen)} className="w-10 h-10 bg-primary text-white flex items-center justify-center rounded-full font-bold text-lg">
                {getInitials(user.username)}
            </button>
            {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-700 rounded-md shadow-lg py-1 z-50">
                    <div className="px-4 py-2 text-sm text-gray-700 dark:text-gray-200">
                        Signed in as <br/>
                        <strong className="font-medium">{user.username}</strong>
                    </div>
                    <div className="border-t border-gray-200 dark:border-gray-600"></div>
                    <a href="#" onClick={(e) => { e.preventDefault(); onLogout(); }} className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600">
                        Logout
                    </a>
                </div>
            )}
        </div>
      </div>
    </header>
  );
};