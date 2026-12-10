/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useState } from 'react';
import { StoreProvider, useStore } from './lib/store/store';
import { UIProvider, useUI, SIMPLE_PAGES } from './lib/ui';
import { Shell } from './components/Shell';
import { LockScreen } from './components/LockScreen';
import Today from './pages/Today';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import Inventory from './pages/Inventory';
import Finances from './pages/Finances';
import Planner from './pages/Planner';
import Customers from './pages/Customers';
import Suppliers from './pages/Suppliers';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

function Page() {
  const ui = useUI();
  const { db } = useStore();
  const page = db.settings.simpleMode && ui.page !== 'settings' && !SIMPLE_PAGES.includes(ui.page) ? 'today' : ui.page;
  switch (page) {
    case 'orders': return <Orders />;
    case 'inventory': return <Inventory />;
    case 'finances': return <Finances />;
    case 'planner': return <Planner />;
    case 'customers': return <Customers />;
    case 'suppliers': return <Suppliers />;
    case 'reports': return <Reports />;
    case 'settings': return <Settings />;
    case 'dashboard': return <Dashboard />;
    default: return <Today />;
  }
}

function Gate() {
  const { ready, db } = useStore();
  const [unlocked, setUnlocked] = useState(false);
  if (!ready) return <div className="min-h-dvh flex items-center justify-center text-xl font-bold text-muted" role="status">Opening your bakery… 🎂</div>;
  if (db.settings.pinHash && !unlocked) return <LockScreen onUnlock={() => setUnlocked(true)} />;
  return <Shell><Page /></Shell>;
}

export default function App() {
  return (
    <StoreProvider>
      <UIProvider>
        <Gate />
      </UIProvider>
    </StoreProvider>
  );
}
