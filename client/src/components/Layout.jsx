import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Header from './Header.jsx';

const titles = {
  '/dashboard': 'Dashboard',
  '/billing': 'Menu / Billing',
  '/history': 'Billing History',
  '/inventory': 'Inventory',
  '/inventory/dashboard': 'Inventory Dashboard',
  '/pending': 'Pending Payments',
  '/expenses': 'Daily Expenses',
  '/packages': 'Package Customers',
  '/payouts': 'Payouts',
  '/reports': 'Reports',
};

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="min-h-screen">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-64">
        <Header title={titles[pathname] || 'KETU CAFE'} onMenu={() => setOpen(true)} />
        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
