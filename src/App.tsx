/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Cake,
  ShoppingBag,
  Package,
  DollarSign,
  Calendar as CalendarIcon,
  Users,
  Truck,
  BarChart2,
  Settings,
  Sparkles,
  Plus,
  Search,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Share2,
  Phone,
  RefreshCw,
  Download,
  Trash2,
  Check,
  Edit,
  X,
  MessageSquare,
  TrendingUp,
  Layers,
  Clock,
  ChevronRight,
  ShieldCheck,
  HelpCircle,
  Moon,
  Sun
} from 'lucide-react';

// Types
type OrderStatus = 'Pending' | 'Confirmed' | 'In preparation' | 'Ready' | 'Delivered' | 'Cancelled';

interface Order {
  id: string;
  customerName: string;
  phone: string;
  productName: string;
  size: string;
  flavor: string;
  quantity: number;
  customization: string;
  orderDate: string;
  deliveryDate: string;
  totalPrice: number;
  depositPaid: number;
  status: OrderStatus;
}

interface InventoryItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  unitCost: number;
  minThreshold: number;
  supplier: string;
}

interface Expense {
  id: string;
  date: string;
  category: string;
  description: string;
  amount: number;
  supplier?: string;
}

interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  notes: string;
}

interface Supplier {
  id: string;
  name: string;
  phone: string;
  supplies: string;
}

interface Recipe {
  id: string;
  name: string;
  category: string;
  ingredients: { itemId: string; name: string; qty: number; unit: string }[];
  laborMinutes: number;
  overheadUGX: number;
  sellingPrice: number;
}

interface AIInsight {
  title: string;
  description: string;
  type: 'success' | 'warning' | 'info';
}

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  
  // Accessibility & Theme States
  const [fontScale, setFontScale] = useState<'normal' | 'large' | 'xlarge'>('large');
  const [darkMode, setDarkMode] = useState<boolean>(false);

  // Initial Seed Data (Ugandan Context - UGX)
  const [orders, setOrders] = useState<Order[]>([
    {
      id: 'ORD-101',
      customerName: 'Sarah Namubiru',
      phone: '+256 772 123456',
      productName: 'Royal Birthday Cake',
      size: '10 inch (3 Tier)',
      flavor: 'Rich Chocolate Fudge',
      quantity: 1,
      customization: 'Happy 10th Birthday Brenda in soft rose and gold icing',
      orderDate: '2026-12-08',
      deliveryDate: '2026-12-11',
      totalPrice: 180000,
      depositPaid: 100000,
      status: 'Confirmed'
    },
    {
      id: 'ORD-102',
      customerName: 'Ronald Kigozi',
      phone: '+256 701 987654',
      productName: 'Entebbe Wedding Cake',
      size: '12 inch (4 Tier)',
      flavor: 'Vanilla & Fruit Cake',
      quantity: 1,
      customization: 'White fondant with edible sugar flowers',
      orderDate: '2026-12-05',
      deliveryDate: '2026-12-12',
      totalPrice: 950000,
      depositPaid: 500000,
      status: 'In preparation'
    },
    {
      id: 'ORD-103',
      customerName: 'Grace Nakato',
      phone: '+256 782 555444',
      productName: 'Cupcakes Box',
      size: 'Box of 12',
      flavor: 'Red Velvet & Vanilla',
      quantity: 2,
      customization: 'With rose buttercream swirls',
      orderDate: '2026-12-09',
      deliveryDate: '2026-12-10',
      totalPrice: 70000,
      depositPaid: 70000,
      status: 'Ready'
    },
    {
      id: 'ORD-104',
      customerName: 'Dr. Mukasa',
      phone: '+256 752 333222',
      productName: 'Anniversary Sponge Cake',
      size: '8 inch',
      flavor: 'Lemon Zest',
      quantity: 1,
      customization: 'Happy 25th Anniversary',
      orderDate: '2026-12-09',
      deliveryDate: '2026-12-13',
      totalPrice: 120000,
      depositPaid: 40000,
      status: 'Pending'
    }
  ]);

  const [inventory, setInventory] = useState<InventoryItem[]>([
    { id: 'INV-1', name: 'Azania Wheat Flour', category: 'Dry Goods', quantity: 18, unit: '25kg bag', unitCost: 75000, minThreshold: 5, supplier: 'Kikuubo Millers Ltd' },
    { id: 'INV-2', name: 'Kakira White Sugar', category: 'Dry Goods', quantity: 12, unit: '10kg bag', unitCost: 45000, minThreshold: 4, supplier: 'Kakira Sugar Works' },
    { id: 'INV-3', name: 'Premium Cooking Fat / Butter', category: 'Dairy & Fats', quantity: 3, unit: '5kg bucket', unitCost: 55000, minThreshold: 5, supplier: 'Mukwano Industries' },
    { id: 'INV-4', name: 'Cocoa Powder', category: 'Flavorings', quantity: 2, unit: '1kg tin', unitCost: 28000, minThreshold: 3, supplier: 'City Supermarket' },
    { id: 'INV-5', name: 'Vanilla Essence (Super Strength)', category: 'Flavorings', quantity: 1, unit: '1L bottle', unitCost: 32000, minThreshold: 2, supplier: 'Kikuubo Wholesalers' },
    { id: 'INV-6', name: 'Fresh Farm Eggs', category: 'Fresh Produce', quantity: 8, unit: 'Tray (30 pcs)', unitCost: 14000, minThreshold: 10, supplier: 'Poultry Farm' },
    { id: 'INV-7', name: 'Cake Boxes (10 inch)', category: 'Packaging', quantity: 25, unit: 'Pieces', unitCost: 2500, minThreshold: 15, supplier: 'Kampala Packaging Hub' }
  ]);

  const [expenses, setExpenses] = useState<Expense[]>(
    [
      { id: 'EXP-1', date: '2026-12-01', category: 'Utilities', description: 'Electricity Token', amount: 50000 },
      { id: 'EXP-2', date: '2026-12-03', category: 'Ingredients', description: 'Flour & Sugar stock refill', amount: 195000, supplier: 'Kikuubo Millers Ltd' },
      { id: 'EXP-3', date: '2026-12-06', category: 'Transport', description: 'Delivery fuel & dispatch', amount: 35000 },
      { id: 'EXP-4', date: '2026-12-08', category: 'Gas & Fuel', description: 'Gas refill for kitchen oven', amount: 110000 }
    ]
  );

  const [customers, setCustomers] = useState<Customer[]>([
    { id: 'CUST-1', name: 'Sarah Namubiru', phone: '+256 772 123456', address: 'Ntinda, Kampala', notes: 'Prefers extra chocolate frosting, always pays deposit promptly.' },
    { id: 'CUST-2', name: 'Ronald Kigozi', phone: '+256 701 987654', address: 'Muyenga, Kampala', notes: 'Corporate client for birthdays and weddings.' },
    { id: 'CUST-3', name: 'Grace Nakato', phone: '+256 782 555444', address: 'Bukoto, Kampala', notes: 'Loves red velvet cupcakes.' },
    { id: 'CUST-4', name: 'Dr. Mukasa', phone: '+256 752 333222', address: 'Kololo, Kampala', notes: 'Prefers lower sugar options.' }
  ]);

  const [suppliers, setSuppliers] = useState<Supplier[]>([
    { id: 'SUP-1', name: 'Kikuubo Millers Ltd', phone: '+256 414 234567', supplies: 'Flour, Sugar, Baking Powder' },
    { id: 'SUP-2', name: 'Mukwano Industries', phone: '+256 414 567890', supplies: 'Cooking Fat, Oils' },
    { id: 'SUP-3', name: 'Poultry Farm', phone: '+256 772 999888', supplies: 'Fresh Eggs (Trays)' },
    { id: 'SUP-4', name: 'Kampala Packaging Hub', phone: '+256 702 111222', supplies: 'Cake boxes, ribbons, candles' }
  ]);

  const [recipes, setRecipes] = useState<Recipe[]>([
    {
      id: 'REC-1',
      name: 'Royal Birthday Cake',
      category: 'Birthday Cakes',
      ingredients: [
        { itemId: 'INV-1', name: 'Azania Wheat Flour', qty: 1.5, unit: 'kg' },
        { itemId: 'INV-2', name: 'Kakira White Sugar', qty: 1.0, unit: 'kg' },
        { itemId: 'INV-3', name: 'Butter', qty: 0.8, unit: 'kg' },
        { itemId: 'INV-6', name: 'Fresh Farm Eggs', qty: 10, unit: 'pcs' }
      ],
      laborMinutes: 120,
      overheadUGX: 15000,
      sellingPrice: 180000
    },
    {
      id: 'REC-2',
      name: 'Cupcakes (Box of 12)',
      category: 'Cupcakes',
      ingredients: [
        { itemId: 'INV-1', name: 'Azania Wheat Flour', qty: 0.5, unit: 'kg' },
        { itemId: 'INV-2', name: 'Kakira White Sugar', qty: 0.4, unit: 'kg' },
        { itemId: 'INV-6', name: 'Fresh Farm Eggs', qty: 4, unit: 'pcs' }
      ],
      laborMinutes: 45,
      overheadUGX: 5000,
      sellingPrice: 35000
    }
  ]);

  // AI & WhatsApp State
  const [aiInsights, setAiInsights] = useState<AIInsight[]>([
    { title: 'Birthday Cakes Trending', description: 'Birthday cakes are your top-ordered product category this month at Dzyn Cakes.', type: 'success' },
    { title: 'Low Stock Alert', description: 'Vanilla Essence is running low (1 bottle remaining). Restock soon from Kikuubo Wholesalers.', type: 'warning' },
    { title: 'Unpaid Balances', description: 'You have 2 orders with outstanding balances totaling UGX 110,000.', type: 'info' }
  ]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [whatsappText, setWhatsappText] = useState('');
  const [isParsingWhatsapp, setIsParsingWhatsapp] = useState(false);

  // Modals state
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);
  const [showNewExpenseModal, setShowNewExpenseModal] = useState(false);
  const [showNewInventoryModal, setShowNewInventoryModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState<Order | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  // New Order Form state
  const [newOrder, setNewOrder] = useState<Partial<Order>>({
    customerName: '',
    phone: '',
    productName: '',
    size: '10 inch',
    flavor: 'Vanilla Sponge',
    quantity: 1,
    customization: '',
    orderDate: new Date().toISOString().split('T')[0],
    deliveryDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    totalPrice: 150000,
    depositPaid: 50000,
    status: 'Pending'
  });

  // New Expense Form state
  const [newExpense, setNewExpense] = useState<Partial<Expense>>({
    date: new Date().toISOString().split('T')[0],
    category: 'Ingredients',
    description: '',
    amount: 0,
    supplier: ''
  });

  // Format currency in UGX
  const formatUGX = (amount: number) => {
    return new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX', maximumFractionDigits: 0 }).format(amount).replace('UGX', 'USh');
  };

  // Calculations
  const totalRevenue = orders.reduce((sum, o) => sum + (o.status !== 'Cancelled' ? o.totalPrice : 0), 0);
  const totalDeposits = orders.reduce((sum, o) => sum + (o.status !== 'Cancelled' ? o.depositPaid : 0), 0);
  const totalOutstanding = orders.reduce((sum, o) => sum + (o.status !== 'Cancelled' ? (o.totalPrice - o.depositPaid) : 0), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const estimatedProfit = totalRevenue - totalExpenses;
  const lowStockItems = inventory.filter(i => i.quantity <= i.minThreshold);

  // Handlers
  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const created: Order = {
      id: `ORD-${Date.now().toString().slice(-4)}`,
      customerName: newOrder.customerName || 'Walk-in Customer',
      phone: newOrder.phone || '+256 700 000000',
      productName: newOrder.productName || 'Custom Cake',
      size: newOrder.size || '10 inch',
      flavor: newOrder.flavor || 'Vanilla',
      quantity: newOrder.quantity || 1,
      customization: newOrder.customization || 'Standard decoration',
      orderDate: newOrder.orderDate || new Date().toISOString().split('T')[0],
      deliveryDate: newOrder.deliveryDate || new Date().toISOString().split('T')[0],
      totalPrice: Number(newOrder.totalPrice) || 100000,
      depositPaid: Number(newOrder.depositPaid) || 0,
      status: (newOrder.status as OrderStatus) || 'Pending'
    };

    setOrders([created, ...orders]);
    setShowNewOrderModal(false);
    setNewOrder({
      customerName: '',
      phone: '',
      productName: '',
      size: '10 inch',
      flavor: 'Vanilla Sponge',
      quantity: 1,
      customization: '',
      orderDate: new Date().toISOString().split('T')[0],
      deliveryDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
      totalPrice: 150000,
      depositPaid: 50000,
      status: 'Pending'
    });
  };

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const created: Expense = {
      id: `EXP-${Date.now().toString().slice(-4)}`,
      date: newExpense.date || new Date().toISOString().split('T')[0],
      category: newExpense.category || 'Ingredients',
      description: newExpense.description || 'Bakery supplies',
      amount: Number(newExpense.amount) || 0,
      supplier: newExpense.supplier || ''
    };
    setExpenses([created, ...expenses]);
    setShowNewExpenseModal(false);
    setNewExpense({
      date: new Date().toISOString().split('T')[0],
      category: 'Ingredients',
      description: '',
      amount: 0,
      supplier: ''
    });
  };

  const updateOrderStatus = (id: string, newStatus: OrderStatus) => {
    setOrders(orders.map(o => o.id === id ? { ...o, status: newStatus } : o));
  };

  const parseWhatsAppOrder = async () => {
    if (!whatsappText.trim()) return;
    setIsParsingWhatsapp(true);
    try {
      const res = await fetch('/api/ai/parse-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: whatsappText })
      });
      const data = await res.json();
      if (data && data.customerName) {
        setNewOrder({
          customerName: data.customerName || 'WhatsApp Client',
          phone: data.phone || '+256 700 000000',
          productName: data.productName || 'Custom WhatsApp Cake',
          size: data.size || '10 inch',
          flavor: data.flavor || 'Vanilla',
          quantity: data.quantity || 1,
          customization: data.customization || whatsappText,
          orderDate: new Date().toISOString().split('T')[0],
          deliveryDate: data.deliveryDate || new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
          totalPrice: data.totalPrice || 150000,
          depositPaid: data.depositPaid || 50000,
          status: 'Confirmed'
        });
        setShowNewOrderModal(true);
        setWhatsappText('');
      } else {
        alert('Could not auto-detect order details clearly. Please fill in manually.');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to parse WhatsApp order using AI.');
    } finally {
      setIsParsingWhatsapp(false);
    }
  };

  const fetchAiInsights = async () => {
    setIsAiLoading(true);
    try {
      const res = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orders, inventory, finances: expenses, recipes })
      });
      const data = await res.json();
      if (data && data.insights) {
        setAiInsights(data.insights);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Font scale CSS class mapping
  const fontClass = fontScale === 'normal' ? 'text-base' : fontScale === 'large' ? 'text-lg' : 'text-xl';
  const buttonClass = fontScale === 'normal' ? 'px-4 py-2 text-base' : fontScale === 'large' ? 'px-5 py-3 text-lg font-semibold' : 'px-6 py-4 text-xl font-bold';

  return (
    <div className={`min-h-screen font-sans flex flex-col transition-colors duration-200 ${
      darkMode ? 'bg-slate-950 text-slate-100' : 'bg-rose-50/50 text-gray-800'
    } ${fontClass}`}>
      {/* Top Banner / Header for Dzyn Cakes */}
      <header className={`border-b px-6 py-4 sticky top-0 z-30 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors duration-200 ${
        darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-rose-100 text-gray-900'
      }`}>
        <div className="flex items-center gap-3">
          <div className="bg-rose-500 text-white p-3 rounded-2xl shadow-sm flex items-center justify-center">
            <Cake className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
              Dzyn Cakes <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${darkMode ? 'bg-rose-950 text-rose-300' : 'bg-rose-100 text-rose-800'}`}>Kampala, UG</span>
            </h1>
            <p className={`text-sm font-medium ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Bakery Manager & Production Suite</p>
          </div>
        </div>

        {/* Controls: Dark Mode & Font Size */}
        <div className="flex items-center gap-3">
          {/* Dark Mode Toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`p-2.5 rounded-xl border transition-all flex items-center gap-1.5 text-xs font-bold ${
              darkMode 
                ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700' 
                : 'bg-rose-50 border-rose-100 text-rose-800 hover:bg-rose-100'
            }`}
            title="Toggle Dark Mode"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span className="hidden sm:inline">{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          {/* Accessibility Font Size Control */}
          <div className={`flex items-center gap-1.5 p-1.5 rounded-xl border ${darkMode ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-rose-50 border-rose-100 text-rose-900'}`}>
            <span className="text-xs font-bold px-2">Font:</span>
            {(['normal', 'large', 'xlarge'] as const).map((scale) => (
              <button
                key={scale}
                onClick={() => setFontScale(scale)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  fontScale === scale
                    ? 'bg-rose-600 text-white shadow-xs'
                    : darkMode ? 'text-slate-300 hover:bg-slate-700' : 'text-rose-800 hover:bg-rose-100'
                }`}
              >
                {scale === 'normal' ? 'A' : scale === 'large' ? 'A+' : 'A++'}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Navigation Tabs */}
      <nav className={`border-b px-4 py-2 overflow-x-auto shadow-xs flex items-center gap-1 transition-colors duration-200 ${
        darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
      }`}>
        {[
          { id: 'dashboard', label: 'Dashboard', icon: BarChart2 },
          { id: 'orders', label: 'Orders & WhatsApp', icon: ShoppingBag },
          { id: 'inventory', label: 'Inventory & Stock', icon: Package },
          { id: 'finances', label: 'Finances & Invoices', icon: DollarSign },
          { id: 'production', label: 'Production Planner', icon: CalendarIcon },
          { id: 'customers', label: 'Customers', icon: Users },
          { id: 'suppliers', label: 'Suppliers', icon: Truck },
          { id: 'reports', label: 'Reports & Costing', icon: TrendingUp },
          { id: 'settings', label: 'Settings', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 rounded-xl transition-all whitespace-nowrap font-medium ${
                isActive
                  ? 'bg-rose-600 text-white shadow-sm font-bold'
                  : darkMode 
                  ? 'text-slate-300 hover:bg-slate-800 hover:text-rose-400' 
                  : 'text-gray-600 hover:bg-rose-50 hover:text-rose-800'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{tab.label}</span>
              {tab.id === 'orders' && orders.filter(o => o.status === 'Pending' || o.status === 'Confirmed').length > 0 && (
                <span className="bg-amber-400 text-gray-900 text-xs px-2 py-0.5 rounded-full font-bold ml-1">
                  {orders.filter(o => o.status === 'Pending' || o.status === 'Confirmed').length}
                </span>
              )}
              {tab.id === 'inventory' && lowStockItems.length > 0 && (
                <span className="bg-rose-500 text-white text-xs px-2 py-0.5 rounded-full font-bold ml-1">
                  {lowStockItems.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Content Body */}
      <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full">
        {/* ==================== DASHBOARD TAB ==================== */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Friendly Personalized Greeting */}
            <div className="bg-gradient-to-r from-rose-600 to-rose-500 text-white p-6 md:p-8 rounded-3xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h2 className="text-2xl md:text-4xl font-extrabold mb-2">Welcome back to Dzyn Cakes 🎂</h2>
                <p className="text-rose-100 font-medium">Your bakery operations are running smoothly today in Kampala.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => setShowNewOrderModal(true)}
                  className={`bg-white text-rose-700 font-bold rounded-2xl shadow-sm hover:bg-rose-50 transition-all flex items-center gap-2 ${buttonClass}`}
                >
                  <Plus className="w-5 h-5" /> Add New Order
                </button>
                <button
                  onClick={() => setActiveTab('orders')}
                  className={`bg-rose-700 text-white font-bold rounded-2xl shadow-sm hover:bg-rose-800 transition-all flex items-center gap-2 border border-rose-400/50 ${buttonClass}`}
                >
                  <MessageSquare className="w-5 h-5" /> WhatsApp Order
                </button>
              </div>
            </div>

            {/* Key Stats Cards in UGX */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={`p-6 rounded-3xl shadow-xs border flex flex-col justify-between transition-colors ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
              }`}>
                <div className="flex items-center justify-between text-rose-500 mb-2">
                  <span className={`font-bold uppercase text-xs tracking-wider ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Total Sales</span>
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div className={`text-3xl font-extrabold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{formatUGX(totalRevenue)}</div>
                <div className={`text-xs mt-2 flex items-center gap-1 font-medium ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>
                  <span className="text-rose-500 font-bold">{orders.length} total orders</span> recorded
                </div>
              </div>

              <div className={`p-6 rounded-3xl shadow-xs border flex flex-col justify-between transition-colors ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
              }`}>
                <div className="flex items-center justify-between text-amber-500 mb-2">
                  <span className={`font-bold uppercase text-xs tracking-wider ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Outstanding Balances</span>
                  <DollarSign className="w-5 h-5" />
                </div>
                <div className="text-3xl font-extrabold text-amber-500">{formatUGX(totalOutstanding)}</div>
                <div className={`text-xs mt-2 font-medium ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>
                  Deposits received: <span className={`font-bold ${darkMode ? 'text-slate-200' : 'text-gray-800'}`}>{formatUGX(totalDeposits)}</span>
                </div>
              </div>

              <div className={`p-6 rounded-3xl shadow-xs border flex flex-col justify-between transition-colors ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
              }`}>
                <div className="flex items-center justify-between text-emerald-500 mb-2">
                  <span className={`font-bold uppercase text-xs tracking-wider ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Estimated Profit</span>
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div className="text-3xl font-extrabold text-emerald-500">{formatUGX(estimatedProfit)}</div>
                <div className={`text-xs mt-2 font-medium ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>
                  Total expenses: <span className="font-bold text-rose-500">{formatUGX(totalExpenses)}</span>
                </div>
              </div>

              <div className={`p-6 rounded-3xl shadow-xs border flex flex-col justify-between transition-colors ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
              }`}>
                <div className="flex items-center justify-between text-rose-500 mb-2">
                  <span className={`font-bold uppercase text-xs tracking-wider ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Low Stock Items</span>
                  <Package className="w-5 h-5" />
                </div>
                <div className="text-3xl font-extrabold text-rose-500">{lowStockItems.length} Items</div>
                <div className={`text-xs mt-2 font-medium ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>
                  {lowStockItems.length > 0 ? lowStockItems.map(i => i.name).join(', ') : 'All stock levels good!'}
                </div>
              </div>
            </div>

            {/* AI Business Intelligence Section */}
            <div className={`p-6 md:p-8 rounded-3xl shadow-xs border transition-colors ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
            }`}>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl ${darkMode ? 'bg-slate-800 text-rose-400' : 'bg-rose-50 text-rose-700'}`}>
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Business Insights & Observations</h3>
                    <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Smart insights to help manage and grow Dzyn Cakes</p>
                  </div>
                </div>
                <button
                  onClick={fetchAiInsights}
                  disabled={isAiLoading}
                  className={`px-4 py-2 rounded-xl font-bold transition flex items-center gap-2 text-sm border ${
                    darkMode 
                      ? 'bg-slate-800 border-slate-700 text-rose-300 hover:bg-slate-700' 
                      : 'bg-rose-50 border-rose-100 text-rose-800 hover:bg-rose-100'
                  }`}
                >
                  <RefreshCw className={`w-4 h-4 ${isAiLoading ? 'animate-spin' : ''}`} />
                  {isAiLoading ? 'Analyzing...' : 'Refresh Insights'}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {aiInsights.map((ins, idx) => (
                  <div
                    key={idx}
                    className={`p-5 rounded-2xl border ${
                      ins.type === 'success'
                        ? darkMode ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300' : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                        : ins.type === 'warning'
                        ? darkMode ? 'bg-amber-950/40 border-amber-800/60 text-amber-300' : 'bg-amber-50/70 border-amber-200 text-amber-900'
                        : darkMode ? 'bg-blue-950/40 border-blue-800/60 text-blue-300' : 'bg-blue-50/70 border-blue-200 text-blue-900'
                    }`}
                  >
                    <div className="font-bold mb-1 flex items-center gap-2">
                      {ins.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                      {ins.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-500" />}
                      {ins.type === 'info' && <ShieldCheck className="w-5 h-5 text-blue-500" />}
                      {ins.title}
                    </div>
                    <p className="text-sm font-medium opacity-90 leading-relaxed">{ins.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Today's Priority Orders & Low Stock */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className={`p-6 rounded-3xl shadow-xs border transition-colors ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
              }`}>
                <h3 className={`text-xl font-bold mb-4 flex items-center justify-between ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  <span>Upcoming Orders</span>
                  <span className={`text-xs px-3 py-1 rounded-full font-semibold border ${
                    darkMode ? 'bg-slate-800 border-slate-700 text-rose-300' : 'bg-rose-50 border-rose-100 text-rose-800'
                  }`}>{orders.length} Orders</span>
                </h3>
                <div className="space-y-3">
                  {orders.slice(0, 4).map(order => (
                    <div key={order.id} className={`p-4 rounded-2xl border flex items-center justify-between gap-4 transition-colors ${
                      darkMode ? 'bg-slate-800/50 border-slate-700/60' : 'bg-rose-50/40 border-rose-100/80'
                    }`}>
                      <div>
                        <div className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{order.customerName} - <span className="text-rose-500">{order.productName}</span></div>
                        <div className={`text-xs mt-0.5 ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Size: {order.size} | Delivery: {order.deliveryDate}</div>
                      </div>
                      <div className="text-right">
                        <div className={`font-extrabold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{formatUGX(order.totalPrice)}</div>
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          order.status === 'Ready' ? 'bg-emerald-100 text-emerald-800' :
                          order.status === 'Confirmed' ? 'bg-blue-100 text-blue-800' :
                          order.status === 'In preparation' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {order.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`p-6 rounded-3xl shadow-xs border transition-colors ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
              }`}>
                <h3 className={`text-xl font-bold mb-4 flex items-center justify-between ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  <span>Inventory Alerts</span>
                  <span className={`text-xs px-3 py-1 rounded-full font-semibold border ${
                    darkMode ? 'bg-slate-800 border-slate-700 text-rose-300' : 'bg-rose-50 border-rose-100 text-rose-800'
                  }`}>{lowStockItems.length} Low</span>
                </h3>
                <div className="space-y-3">
                  {lowStockItems.length === 0 ? (
                    <div className={`p-6 text-center rounded-2xl ${darkMode ? 'bg-slate-800 text-slate-400' : 'bg-gray-50 text-gray-500'}`}>
                      All baking ingredients and supplies are fully stocked.
                    </div>
                  ) : (
                    lowStockItems.map(item => (
                      <div key={item.id} className={`p-4 rounded-2xl border flex items-center justify-between ${
                        darkMode ? 'bg-slate-800/50 border-slate-700/60' : 'bg-rose-50/40 border-rose-100'
                      }`}>
                        <div>
                          <div className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{item.name}</div>
                          <div className="text-xs text-rose-400 font-semibold mt-0.5">Current Qty: {item.quantity} {item.unit} (Min: {item.minThreshold})</div>
                        </div>
                        <div className="text-right">
                          <div className={`text-xs ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Supplier: {item.supplier}</div>
                          <button
                            onClick={() => alert(`Contact supplier ${item.supplier} to restock ${item.name}.`)}
                            className="mt-1 px-3 py-1 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 transition"
                          >
                            Restock
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== ORDERS & WHATSAPP TAB ==================== */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div className={`p-6 md:p-8 rounded-3xl shadow-xs border transition-colors ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
            }`}>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                <div>
                  <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Orders & WhatsApp Assistant</h2>
                  <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Paste WhatsApp order text below to auto-record orders, or add them manually.</p>
                </div>
                <button
                  onClick={() => setShowNewOrderModal(true)}
                  className="px-5 py-3 bg-rose-600 text-white font-bold rounded-2xl shadow-xs hover:bg-rose-700 transition flex items-center gap-2"
                >
                  <Plus className="w-5 h-5" /> Manual Order
                </button>
              </div>

              {/* WhatsApp Quick Box */}
              <div className={`p-5 rounded-2xl border mb-6 ${
                darkMode ? 'bg-emerald-950/30 border-emerald-800/50' : 'bg-gradient-to-br from-emerald-50/60 to-emerald-100/60 border-emerald-200'
              }`}>
                <div className="font-bold text-emerald-400 mb-2 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-emerald-400" /> WhatsApp Instant Order Parser (AI Powered)
                </div>
                <textarea
                  value={whatsappText}
                  onChange={(e) => setWhatsappText(e.target.value)}
                  placeholder="Paste WhatsApp order text here e.g. 'Hello, I need a 10 inch chocolate birthday cake for Sarah on Friday. My number is 0772123456, price is 150k, deposit 50k paid.'"
                  className={`w-full p-4 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 mb-3 shadow-xs ${
                    darkMode ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-white border-emerald-300 text-gray-800'
                  }`}
                  rows={3}
                />
                <button
                  onClick={parseWhatsAppOrder}
                  disabled={isParsingWhatsapp || !whatsappText.trim()}
                  className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition flex items-center gap-2 text-sm shadow-xs disabled:opacity-50"
                >
                  <Sparkles className={`w-4 h-4 ${isParsingWhatsapp ? 'animate-spin' : ''}`} />
                  {isParsingWhatsapp ? 'Extracting Order Details...' : 'Parse Order with AI'}
                </button>
              </div>

              {/* Search & Filter Bar */}
              <div className="flex flex-col md:flex-row gap-4 items-center justify-between mb-6">
                <div className="relative w-full md:w-96">
                  <Search className="absolute left-3.5 top-3.5 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search orders by customer name or product..."
                    className={`w-full pl-11 pr-4 py-3 rounded-2xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                      darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                    }`}
                  />
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
                  {['All', 'Pending', 'Confirmed', 'In preparation', 'Ready', 'Delivered'].map((status) => (
                    <button
                      key={status}
                      onClick={() => setStatusFilter(status)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                        statusFilter === status
                          ? 'bg-rose-600 text-white shadow-xs'
                          : darkMode 
                          ? 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700' 
                          : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-100'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {/* Orders Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className={`border-b-2 text-xs uppercase tracking-wider ${
                      darkMode ? 'border-slate-800 text-slate-400' : 'border-rose-100 text-gray-500'
                    }`}>
                      <th className="py-3 px-4">Customer & Phone</th>
                      <th className="py-3 px-4">Cake Details</th>
                      <th className="py-3 px-4">Delivery Date</th>
                      <th className="py-3 px-4">Total & Deposit</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y text-sm ${darkMode ? 'divide-slate-800' : 'divide-rose-50'}`}>
                    {orders
                      .filter(o => 
                        (statusFilter === 'All' || o.status === statusFilter) &&
                        (o.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         o.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         o.phone.includes(searchTerm))
                      )
                      .map(order => {
                        const balance = order.totalPrice - order.depositPaid;
                        return (
                          <tr key={order.id} className={`transition ${darkMode ? 'hover:bg-slate-800/50' : 'hover:bg-rose-50/40'}`}>
                            <td className="py-4 px-4">
                              <div className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{order.customerName}</div>
                              <div className={`text-xs flex items-center gap-1 mt-0.5 ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>
                                <Phone className="w-3.5 h-3.5 text-rose-500" /> {order.phone}
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <div className="font-bold text-rose-400">{order.productName}</div>
                              <div className={`text-xs ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>{order.size} | {order.flavor}</div>
                              {order.customization && (
                                <div className={`text-xs italic mt-0.5 p-1.5 rounded-lg border ${
                                  darkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-rose-50 border-rose-100 text-gray-600'
                                }`}>
                                  "{order.customization}"
                                </div>
                              )}
                            </td>
                            <td className={`py-4 px-4 font-medium ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>
                              {order.deliveryDate}
                            </td>
                            <td className="py-4 px-4">
                              <div className={`font-extrabold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{formatUGX(order.totalPrice)}</div>
                              <div className={`text-xs ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>
                                Deposit: {formatUGX(order.depositPaid)}
                              </div>
                              {balance > 0 ? (
                                <span className="inline-block mt-0.5 text-xs font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                                  Balance: {formatUGX(balance)}
                                </span>
                              ) : (
                                <span className="inline-block mt-0.5 text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                                  Fully Paid
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-4">
                              <select
                                value={order.status}
                                onChange={(e) => updateOrderStatus(order.id, e.target.value as OrderStatus)}
                                className={`text-xs font-bold px-3 py-1.5 rounded-xl border focus:outline-none ${
                                  order.status === 'Ready' ? 'bg-emerald-100 text-emerald-800 border-emerald-300' :
                                  order.status === 'Confirmed' ? 'bg-blue-100 text-blue-800 border-blue-300' :
                                  order.status === 'In preparation' ? 'bg-amber-100 text-amber-800 border-amber-300' :
                                  order.status === 'Delivered' ? 'bg-purple-100 text-purple-800 border-purple-300' :
                                  order.status === 'Cancelled' ? 'bg-rose-100 text-rose-800 border-rose-300' :
                                  'bg-gray-100 text-gray-800 border-gray-300'
                                }`}
                              >
                                <option value="Pending">Pending</option>
                                <option value="Confirmed">Confirmed</option>
                                <option value="In preparation">In preparation</option>
                                <option value="Ready">Ready</option>
                                <option value="Delivered">Delivered</option>
                                <option value="Cancelled">Cancelled</option>
                              </select>
                            </td>
                            <td className="py-4 px-4 text-right">
                              <button
                                onClick={() => setShowInvoiceModal(order)}
                                className={`px-3 py-1.5 rounded-xl font-bold transition text-xs inline-flex items-center gap-1 border shadow-xs ${
                                  darkMode 
                                    ? 'bg-slate-800 border-slate-700 text-rose-300 hover:bg-slate-700' 
                                    : 'bg-rose-50 border-rose-100 text-rose-800 hover:bg-rose-100'
                                }`}
                              >
                                <Printer className="w-3.5 h-3.5" /> Receipt
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== INVENTORY & STOCK TAB ==================== */}
        {activeTab === 'inventory' && (
          <div className="space-y-6">
            <div className={`p-6 md:p-8 rounded-3xl shadow-xs border transition-colors ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
            }`}>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                <div>
                  <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Inventory & Stock Management</h2>
                  <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Track ingredients, baking supplies, and packaging with automated stock warnings.</p>
                </div>
                <button
                  onClick={() => setShowNewInventoryModal(true)}
                  className="px-5 py-3 bg-rose-600 text-white font-bold rounded-2xl shadow-xs hover:bg-rose-700 transition flex items-center gap-2"
                >
                  <Plus className="w-5 h-5" /> Add New Item
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className={`border-b-2 text-xs uppercase tracking-wider ${
                      darkMode ? 'border-slate-800 text-slate-400' : 'border-rose-100 text-gray-500'
                    }`}>
                      <th className="py-3 px-4">Item Name</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Current Stock</th>
                      <th className="py-3 px-4">Unit Cost (UGX)</th>
                      <th className="py-3 px-4">Preferred Supplier</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y text-sm ${darkMode ? 'divide-slate-800' : 'divide-rose-50'}`}>
                    {inventory.map(item => {
                      const isLow = item.quantity <= item.minThreshold;
                      return (
                        <tr key={item.id} className={`transition ${darkMode ? 'hover:bg-slate-800/50' : 'hover:bg-rose-50/40'}`}>
                          <td className={`py-4 px-4 font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{item.name}</td>
                          <td className={`py-4 px-4 ${darkMode ? 'text-slate-400' : 'text-gray-600'}`}>{item.category}</td>
                          <td className="py-4 px-4 font-extrabold">
                            <span className={isLow ? 'text-rose-500 bg-rose-950/60 px-2.5 py-1 rounded-lg' : darkMode ? 'text-white' : 'text-gray-900'}>
                              {item.quantity} {item.unit}
                            </span>
                          </td>
                          <td className={`py-4 px-4 font-medium ${darkMode ? 'text-slate-300' : ''}`}>{formatUGX(item.unitCost)}</td>
                          <td className={`py-4 px-4 ${darkMode ? 'text-slate-400' : 'text-gray-600'}`}>{item.supplier}</td>
                          <td className="py-4 px-4 text-right">
                            {isLow ? (
                              <span className="inline-flex items-center gap-1 bg-rose-950/80 text-rose-300 px-3 py-1 rounded-full text-xs font-bold border border-rose-800">
                                <AlertTriangle className="w-3.5 h-3.5" /> Low Stock
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 bg-emerald-950/80 text-emerald-300 px-3 py-1 rounded-full text-xs font-bold border border-emerald-800">
                                <Check className="w-3.5 h-3.5" /> In Stock
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== FINANCES & INVOICES TAB ==================== */}
        {activeTab === 'finances' && (
          <div className="space-y-6">
            <div className={`p-6 md:p-8 rounded-3xl shadow-xs border transition-colors ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
            }`}>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                <div>
                  <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Financial Management & Expenses</h2>
                  <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Track revenue, deposits, business expenses, and net profit in UGX.</p>
                </div>
                <button
                  onClick={() => setShowNewExpenseModal(true)}
                  className="px-5 py-3 bg-rose-600 text-white font-bold rounded-2xl shadow-xs hover:bg-rose-700 transition flex items-center gap-2"
                >
                  <Plus className="w-5 h-5" /> Record Expense
                </button>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className={`p-6 rounded-2xl border ${darkMode ? 'bg-rose-950/30 border-rose-900/50' : 'bg-rose-50/70 border-rose-100'}`}>
                  <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Total Revenue</div>
                  <div className="text-3xl font-extrabold text-rose-500">{formatUGX(totalRevenue)}</div>
                  <div className={`text-xs mt-2 ${darkMode ? 'text-slate-400' : 'text-gray-600'}`}>Deposits received: {formatUGX(totalDeposits)}</div>
                </div>
                <div className={`p-6 rounded-2xl border ${darkMode ? 'bg-amber-950/30 border-amber-900/50' : 'bg-amber-50/70 border-amber-100'}`}>
                  <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Total Expenses</div>
                  <div className="text-3xl font-extrabold text-amber-500">{formatUGX(totalExpenses)}</div>
                  <div className={`text-xs mt-2 ${darkMode ? 'text-slate-400' : 'text-gray-600'}`}>Ingredients, utilities, gas, transport</div>
                </div>
                <div className={`p-6 rounded-2xl border ${darkMode ? 'bg-emerald-950/30 border-emerald-900/50' : 'bg-emerald-50/70 border-emerald-100'}`}>
                  <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Net Estimated Profit</div>
                  <div className="text-3xl font-extrabold text-emerald-500">{formatUGX(estimatedProfit)}</div>
                  <div className={`text-xs mt-2 ${darkMode ? 'text-slate-400' : 'text-gray-600'}`}>Revenue minus expenses</div>
                </div>
              </div>

              <h3 className={`text-lg font-bold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Recent Business Expenses</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className={`border-b-2 text-xs uppercase tracking-wider ${
                      darkMode ? 'border-slate-800 text-slate-400' : 'border-rose-100 text-gray-500'
                    }`}>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Description</th>
                      <th className="py-3 px-4">Supplier / Vendor</th>
                      <th className="py-3 px-4 text-right">Amount (UGX)</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y text-sm ${darkMode ? 'divide-slate-800' : 'divide-rose-50'}`}>
                    {expenses.map(exp => (
                      <tr key={exp.id} className={`transition ${darkMode ? 'hover:bg-slate-800/50' : 'hover:bg-rose-50/40'}`}>
                        <td className={`py-4 px-4 font-medium ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>{exp.date}</td>
                        <td className="py-4 px-4 font-bold text-rose-500">{exp.category}</td>
                        <td className={`py-4 px-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>{exp.description}</td>
                        <td className={`py-4 px-4 ${darkMode ? 'text-slate-400' : 'text-gray-600'}`}>{exp.supplier || 'N/A'}</td>
                        <td className="py-4 px-4 text-right font-extrabold text-rose-500">{formatUGX(exp.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== PRODUCTION PLANNER TAB ==================== */}
        {activeTab === 'production' && (
          <div className="space-y-6">
            <div className={`p-6 md:p-8 rounded-3xl shadow-xs border transition-colors ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
            }`}>
              <h2 className={`text-2xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Production Planner</h2>
              <p className={`text-sm mb-6 ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Schedule of baking batches, delivery dates, and daily kitchen tasks.</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className={`p-6 rounded-2xl border ${darkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-rose-50/50 border-rose-100'}`}>
                  <h3 className={`font-bold text-lg mb-4 flex items-center gap-2 ${darkMode ? 'text-rose-300' : 'text-rose-900'}`}>
                    <Clock className="w-5 h-5 text-rose-500" /> Upcoming Deliveries
                  </h3>
                  <div className="space-y-3">
                    {orders.filter(o => o.status !== 'Delivered' && o.status !== 'Cancelled').map(order => (
                      <div key={order.id} className={`p-4 rounded-xl shadow-xs border flex justify-between items-center ${
                        darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-100 text-gray-900'
                      }`}>
                        <div>
                          <div className="font-bold">{order.customerName}</div>
                          <div className="text-xs text-rose-400 font-medium">{order.productName} ({order.size})</div>
                          <div className={`text-xs ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Due: {order.deliveryDate}</div>
                        </div>
                        <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-bold">
                          {order.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={`p-6 rounded-2xl border ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'}`}>
                  <h3 className={`font-bold text-lg mb-4 flex items-center gap-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    <Layers className="w-5 h-5 text-rose-500" /> Daily Kitchen Checklist
                  </h3>
                  <div className="space-y-3">
                    {[
                      { task: 'Check oven temperature & gas cylinders', done: true },
                      { task: 'Prepare buttercream frosting batches', done: true },
                      { task: 'Bake sponge layers for orders', done: false },
                      { task: 'Inventory check for flour and sugar', done: false },
                      { task: 'Package and dispatch cupcakes', done: true }
                    ].map((t, i) => (
                      <label key={i} className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition ${
                        darkMode ? 'bg-slate-800/60 hover:bg-slate-800' : 'bg-rose-50/50 hover:bg-rose-100/50'
                      }`}>
                        <input type="checkbox" defaultChecked={t.done} className="w-5 h-5 accent-rose-600 rounded" />
                        <span className={`text-sm font-medium ${t.done ? 'line-through text-slate-500' : darkMode ? 'text-slate-200' : 'text-gray-800'}`}>
                          {t.task}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== CUSTOMERS TAB ==================== */}
        {activeTab === 'customers' && (
          <div className="space-y-6">
            <div className={`p-6 md:p-8 rounded-3xl shadow-xs border transition-colors ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
            }`}>
              <h2 className={`text-2xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Customer Directory</h2>
              <p className={`text-sm mb-6 ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Track customer phone numbers, delivery addresses, and order history.</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {customers.map(cust => {
                  const custOrders = orders.filter(o => o.customerName === cust.name);
                  return (
                    <div key={cust.id} className={`p-6 rounded-2xl border space-y-3 ${
                      darkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-rose-50/40 border-rose-100'
                    }`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className={`font-bold text-lg ${darkMode ? 'text-white' : 'text-gray-900'}`}>{cust.name}</h3>
                          <div className={`text-xs flex items-center gap-1 mt-0.5 ${darkMode ? 'text-slate-400' : 'text-gray-600'}`}>
                            <Phone className="w-3.5 h-3.5 text-rose-500" /> {cust.phone}
                          </div>
                        </div>
                        <span className="text-xs bg-rose-950 text-rose-300 border border-rose-800 px-2.5 py-1 rounded-full font-bold">
                          {custOrders.length} Orders
                        </span>
                      </div>
                      <div className={`text-xs ${darkMode ? 'text-slate-300' : 'text-gray-600'}`}>
                        <span className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-800'}`}>Address:</span> {cust.address}
                      </div>
                      <div className={`text-xs p-3 rounded-xl border ${
                        darkMode ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-rose-100 text-gray-700'
                      }`}>
                        <span className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-800'}`}>Notes:</span> {cust.notes}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==================== SUPPLIERS TAB ==================== */}
        {activeTab === 'suppliers' && (
          <div className="space-y-6">
            <div className={`p-6 md:p-8 rounded-3xl shadow-xs border transition-colors ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
            }`}>
              <h2 className={`text-2xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Suppliers Directory</h2>
              <p className={`text-sm mb-6 ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Contact details for flour mills, sugar works, poultry farms, and packaging suppliers.</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {suppliers.map(sup => (
                  <div key={sup.id} className={`p-6 rounded-2xl border space-y-2 ${
                    darkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-rose-50/40 border-rose-100'
                  }`}>
                    <div className="flex justify-between items-start">
                      <h3 className={`font-bold text-lg ${darkMode ? 'text-white' : 'text-gray-900'}`}>{sup.name}</h3>
                      <div className="text-xs font-bold text-rose-300 bg-rose-950 border border-rose-800 px-2.5 py-1 rounded-lg">
                        Verified
                      </div>
                    </div>
                    <div className={`text-sm flex items-center gap-1 ${darkMode ? 'text-slate-300' : 'text-gray-600'}`}>
                      <Phone className="w-4 h-4 text-rose-500" /> {sup.phone}
                    </div>
                    <div className={`text-sm font-medium ${darkMode ? 'text-slate-200' : 'text-gray-700'}`}>
                      <span className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Supplies:</span> {sup.supplies}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== REPORTS & COSTING TAB ==================== */}
        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div className={`p-6 md:p-8 rounded-3xl shadow-xs border transition-colors ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
            }`}>
              <h2 className={`text-2xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Product Costing & Reports</h2>
              <p className={`text-sm mb-6 ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Calculate cake production costs, ingredient usage, and suggested retail prices in UGX.</p>

              <div className="space-y-6">
                {recipes.map(recipe => {
                  const ingredientCost = recipe.ingredients.reduce((sum, ing) => {
                    const invItem = inventory.find(i => i.id === ing.itemId);
                    const costPerUnit = invItem ? invItem.unitCost : 10000;
                    return sum + (costPerUnit * ing.qty);
                  }, 0);
                  const laborCost = (recipe.laborMinutes / 60) * 5000; // 5k UGX per hour labor
                  const totalCost = ingredientCost + laborCost + recipe.overheadUGX;
                  const estimatedProfitMargin = recipe.sellingPrice - totalCost;

                  return (
                    <div key={recipe.id} className={`p-6 rounded-3xl border ${
                      darkMode ? 'bg-slate-800/40 border-slate-700' : 'bg-rose-50/40 border-rose-100'
                    }`}>
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                        <div>
                          <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{recipe.name}</h3>
                          <span className="text-xs bg-rose-950 text-rose-300 border border-rose-800 px-2.5 py-1 rounded-full font-bold">
                            {recipe.category}
                          </span>
                        </div>
                        <div className="text-right">
                          <div className={`text-xs ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Selling Price</div>
                          <div className="text-2xl font-extrabold text-rose-500">{formatUGX(recipe.sellingPrice)}</div>
                        </div>
                      </div>

                      <div className={`grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-2xl border mb-4 ${
                        darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-rose-100'
                      }`}>
                        <div>
                          <div className={`text-xs font-semibold ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Ingredient Cost</div>
                          <div className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{formatUGX(ingredientCost)}</div>
                        </div>
                        <div>
                          <div className={`text-xs font-semibold ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Labor ({recipe.laborMinutes} mins)</div>
                          <div className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{formatUGX(laborCost)}</div>
                        </div>
                        <div>
                          <div className={`text-xs font-semibold ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Overhead</div>
                          <div className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{formatUGX(recipe.overheadUGX)}</div>
                        </div>
                        <div>
                          <div className={`text-xs font-semibold ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Estimated Profit</div>
                          <div className="font-extrabold text-emerald-500">{formatUGX(estimatedProfitMargin)}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==================== SETTINGS TAB ==================== */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div className={`p-6 md:p-8 rounded-3xl shadow-xs border transition-colors space-y-6 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-rose-100'
            }`}>
              <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Settings & Backup</h2>
              <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Manage bakery preferences, currency, and export your business records securely.</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className={`p-6 rounded-2xl border space-y-3 ${darkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-rose-50/50 border-rose-100'}`}>
                  <h3 className={`font-bold text-lg ${darkMode ? 'text-white' : 'text-gray-900'}`}>Business Information</h3>
                  <div className="text-sm">
                    <span className="font-bold">Business Name:</span> Dzyn Cakes
                  </div>
                  <div className="text-sm">
                    <span className="font-bold">Location:</span> Kampala, Uganda
                  </div>
                  <div className="text-sm">
                    <span className="font-bold">Currency:</span> UGX (Ugandan Shillings)
                  </div>
                </div>

                <div className={`p-6 rounded-2xl border space-y-4 ${darkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-rose-50/50 border-rose-100'}`}>
                  <h3 className={`font-bold text-lg ${darkMode ? 'text-white' : 'text-gray-900'}`}>Export & Backup Records</h3>
                  <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-gray-600'}`}>Download all your orders, customers, and financial records as a backup file.</p>
                  <button
                    onClick={() => {
                      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ orders, inventory, expenses, customers, recipes }, null, 2));
                      const downloadAnchor = document.createElement('a');
                      downloadAnchor.setAttribute("href", dataStr);
                      downloadAnchor.setAttribute("download", `dzyn_cakes_backup_${new Date().toISOString().split('T')[0]}.json`);
                      document.body.appendChild(downloadAnchor);
                      downloadAnchor.click();
                      downloadAnchor.remove();
                    }}
                    className="px-4 py-2.5 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 transition flex items-center gap-2 text-sm shadow-xs"
                  >
                    <Download className="w-4 h-4" /> Export All Data (JSON)
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ==================== MODALS ==================== */}

      {/* New Order Modal */}
      {showNewOrderModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className={`rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl border max-h-[90vh] overflow-y-auto ${
            darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-rose-100 text-gray-900'
          }`}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold">Record New Order</h3>
              <button onClick={() => setShowNewOrderModal(false)} className="p-2 text-gray-400 hover:text-gray-200">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-4">
              <div>
                <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Customer Name</label>
                <input
                  type="text"
                  required
                  value={newOrder.customerName}
                  onChange={(e) => setNewOrder({ ...newOrder, customerName: e.target.value })}
                  placeholder="e.g. Sarah Namubiru"
                  className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                    darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Phone Number</label>
                <input
                  type="text"
                  required
                  value={newOrder.phone}
                  onChange={(e) => setNewOrder({ ...newOrder, phone: e.target.value })}
                  placeholder="e.g. +256 772 123456"
                  className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                    darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Product / Cake Name</label>
                  <input
                    type="text"
                    required
                    value={newOrder.productName}
                    onChange={(e) => setNewOrder({ ...newOrder, productName: e.target.value })}
                    placeholder="e.g. Birthday Cake"
                    className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                      darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                    }`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Size / Tier</label>
                  <input
                    type="text"
                    value={newOrder.size}
                    onChange={(e) => setNewOrder({ ...newOrder, size: e.target.value })}
                    placeholder="e.g. 10 inch"
                    className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                      darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Flavor</label>
                  <input
                    type="text"
                    value={newOrder.flavor}
                    onChange={(e) => setNewOrder({ ...newOrder, flavor: e.target.value })}
                    placeholder="e.g. Chocolate Fudge"
                    className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                      darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                    }`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={newOrder.quantity}
                    onChange={(e) => setNewOrder({ ...newOrder, quantity: Number(e.target.value) })}
                    className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                      darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Customization Instructions</label>
                <textarea
                  value={newOrder.customization}
                  onChange={(e) => setNewOrder({ ...newOrder, customization: e.target.value })}
                  placeholder="e.g. Happy Birthday inscription in rose and gold"
                  className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                    darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                  }`}
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Order Date</label>
                  <input
                    type="date"
                    value={newOrder.orderDate}
                    onChange={(e) => setNewOrder({ ...newOrder, orderDate: e.target.value })}
                    className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                      darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                    }`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Delivery Date</label>
                  <input
                    type="date"
                    value={newOrder.deliveryDate}
                    onChange={(e) => setNewOrder({ ...newOrder, deliveryDate: e.target.value })}
                    className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                      darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Total Price (UGX)</label>
                  <input
                    type="number"
                    value={newOrder.totalPrice}
                    onChange={(e) => setNewOrder({ ...newOrder, totalPrice: Number(e.target.value) })}
                    className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 font-bold ${
                      darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                    }`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Deposit Paid (UGX)</label>
                  <input
                    type="number"
                    value={newOrder.depositPaid}
                    onChange={(e) => setNewOrder({ ...newOrder, depositPaid: Number(e.target.value) })}
                    className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 font-bold ${
                      darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                    }`}
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowNewOrderModal(false)}
                  className={`px-5 py-2.5 rounded-xl font-bold transition text-sm ${
                    darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 transition text-sm shadow-xs"
                >
                  Save Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Expense Modal */}
      {showNewExpenseModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className={`rounded-3xl max-w-md w-full p-6 md:p-8 shadow-2xl border ${
            darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-rose-100 text-gray-900'
          }`}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold">Record Business Expense</h3>
              <button onClick={() => setShowNewExpenseModal(false)} className="p-2 text-gray-400 hover:text-gray-200">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleCreateExpense} className="space-y-4">
              <div>
                <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Date</label>
                <input
                  type="date"
                  value={newExpense.date}
                  onChange={(e) => setNewExpense({ ...newExpense, date: e.target.value })}
                  className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                    darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Category</label>
                <select
                  value={newExpense.category}
                  onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                  className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                    darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                  }`}
                >
                  <option value="Ingredients">Ingredients</option>
                  <option value="Utilities">Utilities (Electricity/Water)</option>
                  <option value="Gas & Fuel">Gas & Oven Fuel</option>
                  <option value="Transport">Transport & Delivery</option>
                  <option value="Packaging">Packaging Boxes</option>
                  <option value="Equipment">Equipment & Repairs</option>
                </select>
              </div>

              <div>
                <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Description</label>
                <input
                  type="text"
                  required
                  value={newExpense.description}
                  onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                  placeholder="e.g. Flour and sugar restock"
                  className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                    darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Supplier / Vendor</label>
                <input
                  type="text"
                  value={newExpense.supplier}
                  onChange={(e) => setNewExpense({ ...newExpense, supplier: e.target.value })}
                  placeholder="e.g. Kikuubo Millers"
                  className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                    darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-xs font-bold uppercase mb-1 ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>Amount (UGX)</label>
                <input
                  type="number"
                  required
                  value={newExpense.amount}
                  onChange={(e) => setNewExpense({ ...newExpense, amount: Number(e.target.value) })}
                  className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 font-bold ${
                    darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-rose-200 text-gray-800'
                  }`}
                />
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowNewExpenseModal(false)}
                  className={`px-5 py-2.5 rounded-xl font-bold transition text-sm ${
                    darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 transition text-sm shadow-xs"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invoice Receipt Modal */}
      {showInvoiceModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className={`rounded-3xl max-w-md w-full p-6 md:p-8 shadow-2xl border space-y-6 ${
            darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-rose-100 text-gray-900'
          }`}>
            <div className={`flex justify-between items-center border-b pb-4 ${darkMode ? 'border-slate-800' : 'border-gray-100'}`}>
              <div>
                <h3 className="text-xl font-bold text-rose-500">DZYN CAKES</h3>
                <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>Custom Cakes & Bakery • Kampala, UG</p>
              </div>
              <button onClick={() => setShowInvoiceModal(null)} className="p-2 text-gray-400 hover:text-gray-200">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className={darkMode ? 'text-slate-400' : 'text-gray-500'}>Order ID:</span>
                <span className="font-bold">{showInvoiceModal.id}</span>
              </div>
              <div className="flex justify-between">
                <span className={darkMode ? 'text-slate-400' : 'text-gray-500'}>Customer:</span>
                <span className="font-bold">{showInvoiceModal.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className={darkMode ? 'text-slate-400' : 'text-gray-500'}>Phone:</span>
                <span className="font-bold">{showInvoiceModal.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className={darkMode ? 'text-slate-400' : 'text-gray-500'}>Product:</span>
                <span className="font-bold text-rose-500">{showInvoiceModal.productName} ({showInvoiceModal.size})</span>
              </div>
              <div className="flex justify-between">
                <span className={darkMode ? 'text-slate-400' : 'text-gray-500'}>Flavor:</span>
                <span className="font-bold">{showInvoiceModal.flavor} (Qty: {showInvoiceModal.quantity})</span>
              </div>
              {showInvoiceModal.customization && (
                <div className={`p-3 rounded-xl text-xs border ${
                  darkMode ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-rose-50 border-rose-100 text-gray-700'
                }`}>
                  <span className="font-bold">Instructions:</span> {showInvoiceModal.customization}
                </div>
              )}
              <div className="flex justify-between">
                <span className={darkMode ? 'text-slate-400' : 'text-gray-500'}>Delivery Date:</span>
                <span className="font-bold">{showInvoiceModal.deliveryDate}</span>
              </div>
              <div className={`border-t pt-3 space-y-1.5 font-bold ${darkMode ? 'border-slate-800' : 'border-gray-100'}`}>
                <div className="flex justify-between text-base">
                  <span>Total Price:</span>
                  <span>{formatUGX(showInvoiceModal.totalPrice)}</span>
                </div>
                <div className="flex justify-between text-emerald-500">
                  <span>Deposit Paid:</span>
                  <span>{formatUGX(showInvoiceModal.depositPaid)}</span>
                </div>
                <div className="flex justify-between text-amber-500">
                  <span>Remaining Balance:</span>
                  <span>{formatUGX(showInvoiceModal.totalPrice - showInvoiceModal.depositPaid)}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => {
                  window.print();
                }}
                className="flex-1 py-3 bg-rose-600 text-white rounded-2xl font-bold hover:bg-rose-700 transition flex items-center justify-center gap-2 text-sm shadow-xs"
              >
                <Printer className="w-4 h-4" /> Print / Save Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
