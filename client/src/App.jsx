import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import MenuBilling from './pages/MenuBilling.jsx';
import BillingHistory from './pages/BillingHistory.jsx';
import Inventory from './pages/Inventory.jsx';
import InventoryDashboard from './pages/InventoryDashboard.jsx';
import Pending from './pages/Pending.jsx'
import Expenses from './pages/Expenses.jsx';
import PackageCustomers from './pages/PackageCustomers.jsx';

import Payouts from './pages/Payouts.jsx';

import Reports from './pages/Reports.jsx';


export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/billing" element={<MenuBilling />} />
          <Route path="/history" element={<BillingHistory />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/inventory/dashboard" element={<InventoryDashboard />} />

          <Route path="/pending" element={<Pending />} />

          <Route path="/expenses" element={<Expenses />} />
          <Route path="/packages" element={<PackageCustomers />} />

          <Route path="/payouts" element={<Payouts />} />

          <Route path="/reports" element={<Reports />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/billing" replace />} />
    </Routes>
  );
}
