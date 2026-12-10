import { APP_NAME } from './brand';
import type { DB, Order, Settings } from './types';
import { defaultStatuses } from './status';
import { addDays, today, toISO } from './format';

export const defaultSettings = (): Settings => ({
  businessName: APP_NAME,
  ownerName: 'Mama',
  phone: '+256 700 000 000',
  address: 'Kampala, Uganda',
  categories: ['Birthday Cakes', 'Wedding Cakes', 'Anniversary Cakes', 'Cupcakes', 'Baby Shower', 'Other'],
  units: ['kg', 'g', 'litre', 'ml', 'pcs', 'tray', 'tin', 'packet', 'bottle', 'box'],
  orderStatuses: defaultStatuses(),
  expenseCategories: ['Ingredients', 'Baking supplies', 'Packaging', 'Gas & Fuel', 'Electricity', 'Transport', 'Labour', 'Rent', 'Equipment', 'Other'],
  labourRatePerHour: 5000,
  overheadPerCake: 8000,
  defaultMarkup: 60,
  notify: { enabled: false, delivery: true, balance: true, lowStock: true, baking: true, supplier: true, birthday: true },
});

export const emptyDB = (): DB => ({
  version: 1,
  settings: defaultSettings(),
  orders: [], customers: [], inventory: [], recipes: [], expenses: [], suppliers: [],
  equipment: [], todos: [], gallery: [], documents: [], trash: [], activity: [], ticks: [], priceList: [],
});

/** Realistic SAMPLE data (clearly labelled, removable in Settings). Dates are relative to today. */
export function seedDB(): DB {
  const t = today();
  const d = (n: number) => addDays(t, n);
  const S = { sample: true as const };
  const db = emptyDB();
  db.settings.ownerName = 'Mama';

  db.suppliers = [
    { id: 'sup-1', name: 'Owino Market Dry Goods (SAMPLE)', phone: '+256 772 100200', supplies: 'Flour, sugar, baking powder, cocoa', prices: 'Flour UGX 3,400/kg · Sugar UGX 4,800/kg', owing: 0, ...S },
    { id: 'sup-2', name: 'Mukwano Dairy Depot (SAMPLE)', phone: '+256 701 300400', supplies: 'Blue Band, milk, cream', prices: 'Blue Band 500g UGX 7,500', owing: 85000, payDue: d(3), ...S },
    { id: 'sup-3', name: 'Nakasero Egg Farm (SAMPLE)', phone: '+256 782 500600', supplies: 'Eggs (trays of 30)', prices: 'Tray UGX 12,500', owing: 0, ...S },
    { id: 'sup-4', name: 'Kikuubo Packaging Hub (SAMPLE)', phone: '+256 752 700800', supplies: 'Cake boxes, boards, candles, piping bags', prices: 'Cake box 10" UGX 2,500', owing: 0, ...S },
  ];

  db.inventory = [
    { id: 'inv-flour', name: 'Wheat flour', category: 'Ingredient', quantity: 18, unit: 'kg', unitCost: 3400, minThreshold: 6, supplierId: 'sup-1', ...S },
    { id: 'inv-sugar', name: 'Sugar', category: 'Ingredient', quantity: 9, unit: 'kg', unitCost: 4800, minThreshold: 5, supplierId: 'sup-1', ...S },
    { id: 'inv-bb', name: 'Blue Band margarine', category: 'Ingredient', quantity: 2.5, unit: 'kg', unitCost: 15000, minThreshold: 3, supplierId: 'sup-2', ...S },
    { id: 'inv-eggs', name: 'Eggs', category: 'Ingredient', quantity: 40, unit: 'pcs', unitCost: 420, minThreshold: 30, supplierId: 'sup-3', ...S },
    { id: 'inv-cocoa', name: 'Cocoa powder', category: 'Ingredient', quantity: 1.2, unit: 'kg', unitCost: 28000, minThreshold: 1, supplierId: 'sup-1', ...S },
    { id: 'inv-van', name: 'Vanilla essence', category: 'Ingredient', quantity: 0.4, unit: 'litre', unitCost: 32000, minThreshold: 0.5, supplierId: 'sup-1', ...S },
    { id: 'inv-milk', name: 'Fresh milk', category: 'Ingredient', quantity: 6, unit: 'litre', unitCost: 2200, minThreshold: 3, supplierId: 'sup-2', ...S },
    { id: 'inv-icing', name: 'Icing sugar', category: 'Ingredient', quantity: 5, unit: 'kg', unitCost: 6500, minThreshold: 2, supplierId: 'sup-1', ...S },
    { id: 'inv-bp', name: 'Baking powder', category: 'Ingredient', quantity: 0.8, unit: 'kg', unitCost: 14000, minThreshold: 0.3, supplierId: 'sup-1', ...S },
    { id: 'inv-box', name: 'Cake boxes 10"', category: 'Packaging', quantity: 14, unit: 'pcs', unitCost: 2500, minThreshold: 8, supplierId: 'sup-4', ...S },
    { id: 'inv-board', name: 'Cake boards', category: 'Baking supply', quantity: 20, unit: 'pcs', unitCost: 1500, minThreshold: 6, supplierId: 'sup-4', ...S },
    { id: 'inv-candle', name: 'Candles (pack)', category: 'Baking supply', quantity: 10, unit: 'packet', unitCost: 2000, minThreshold: 4, supplierId: 'sup-4', ...S },
  ];

  db.recipes = [
    { id: 'rec-bday', name: 'Birthday cake (2 kg)', category: 'Birthday Cakes', laborMinutes: 150, sellingPrice: 120000, markupPercent: 70,
      lines: [{ itemId: 'inv-flour', qty: 1 }, { itemId: 'inv-sugar', qty: 0.8 }, { itemId: 'inv-bb', qty: 0.7 }, { itemId: 'inv-eggs', qty: 10 }, { itemId: 'inv-icing', qty: 0.8 }, { itemId: 'inv-van', qty: 0.02 }, { itemId: 'inv-box', qty: 1 }, { itemId: 'inv-board', qty: 1 }], ...S },
    { id: 'rec-choc', name: 'Chocolate fudge cake (2 kg)', category: 'Birthday Cakes', laborMinutes: 160, sellingPrice: 140000,
      lines: [{ itemId: 'inv-flour', qty: 1 }, { itemId: 'inv-sugar', qty: 0.9 }, { itemId: 'inv-bb', qty: 0.8 }, { itemId: 'inv-eggs', qty: 10 }, { itemId: 'inv-cocoa', qty: 0.25 }, { itemId: 'inv-icing', qty: 0.6 }, { itemId: 'inv-box', qty: 1 }, { itemId: 'inv-board', qty: 1 }], ...S },
    { id: 'rec-wed', name: 'Wedding cake (3 tier)', category: 'Wedding Cakes', laborMinutes: 480, sellingPrice: 650000, overheadUGX: 30000,
      lines: [{ itemId: 'inv-flour', qty: 5 }, { itemId: 'inv-sugar', qty: 3 }, { itemId: 'inv-bb', qty: 2.5 }, { itemId: 'inv-eggs', qty: 40 }, { itemId: 'inv-icing', qty: 3 }, { itemId: 'inv-van', qty: 0.05 }, { itemId: 'inv-box', qty: 3 }, { itemId: 'inv-board', qty: 3 }], ...S },
    { id: 'rec-cup', name: 'Cupcakes (box of 12)', category: 'Cupcakes', laborMinutes: 60, sellingPrice: 36000,
      lines: [{ itemId: 'inv-flour', qty: 0.4 }, { itemId: 'inv-sugar', qty: 0.3 }, { itemId: 'inv-bb', qty: 0.3 }, { itemId: 'inv-eggs', qty: 4 }, { itemId: 'inv-milk', qty: 0.2 }, { itemId: 'inv-icing', qty: 0.3 }], ...S },
    { id: 'rec-anni', name: 'Anniversary sponge (1 kg)', category: 'Anniversary Cakes', laborMinutes: 100, sellingPrice: 80000,
      lines: [{ itemId: 'inv-flour', qty: 0.6 }, { itemId: 'inv-sugar', qty: 0.5 }, { itemId: 'inv-bb', qty: 0.4 }, { itemId: 'inv-eggs', qty: 6 }, { itemId: 'inv-box', qty: 1 }], ...S },
  ];

  db.customers = [
    { id: 'cus-1', name: 'Sarah Namubiru', phone: '+256 772 123456', address: 'Ntinda, Kampala', notes: 'Likes extra chocolate. Pays her deposit on time.', ...S },
    { id: 'cus-2', name: 'Ronald Kigozi', phone: '+256 701 987654', address: 'Muyenga, Kampala', notes: 'Weddings and office parties.', ...S },
    { id: 'cus-3', name: 'Grace Nakato', phone: '+256 782 555444', address: 'Bukoto, Kampala', notes: 'Loves red velvet cupcakes.', birthday: `1990-${d(5).slice(5)}`, favouriteFlavors: 'Red velvet, vanilla', ...S },
    { id: 'cus-4', name: 'Dr. Mukasa', phone: '+256 752 333222', address: 'Kololo, Kampala', notes: 'Prefers less sugar.', ...S },
    { id: 'cus-5', name: 'Aisha Nabirye', phone: '+256 775 808090', address: 'Najjera, Kampala', notes: 'Orders for her kids\' birthdays.', ...S },
  ];

  const o = (id: string, c: string, product: string, rec: string, cat: string, size: string, flavor: string, qty: number, custom: string,
    od: number, dd: number, time: string, total: number, pays: [number, number][], status: Order['status'], extra: Partial<Order> = {}): Order => {
    const cust = db.customers.find((x) => x.id === c)!;
    return {
      id, customerId: c, customerName: cust.name, phone: cust.phone, productName: product, recipeId: rec, category: cat, size, flavor, quantity: qty,
      customization: custom, orderDate: d(od), deliveryDate: d(dd), deliveryTime: time, fulfilment: 'Delivery', address: cust.address, totalPrice: total,
      payments: pays.map(([amount, dayOff], i) => ({ id: `${id}-p${i}`, date: d(dayOff), amount, note: i === 0 ? 'Deposit' : 'Payment' })),
      status, createdAt: new Date().toISOString(), ...S, ...extra,
    };
  };
  db.orders = [
    o('ORD-1001', 'cus-1', 'Birthday cake (2 kg)', 'rec-bday', 'Birthday Cakes', '2 kg, 2 layers', 'Vanilla', 1, 'Write "Happy 10th Brenda" in soft pink icing', -3, 1, '14:00', 120000, [[60000, -3]], 'confirmed'),
    o('ORD-1002', 'cus-2', 'Wedding cake (3 tier)', 'rec-wed', 'Wedding Cakes', '3 tier', 'Vanilla & fruit', 1, 'White fondant with sugar flowers', -10, 4, '10:00', 650000, [[300000, -10]], 'confirmed'),
    o('ORD-1003', 'cus-3', 'Cupcakes (box of 12)', 'rec-cup', 'Cupcakes', 'Box of 12', 'Red velvet', 2, 'Pink buttercream swirls', -2, 0, '11:00', 72000, [[72000, -2]], 'ready', { fulfilment: 'Collection' }),
    o('ORD-1004', 'cus-4', 'Anniversary sponge (1 kg)', 'rec-anni', 'Anniversary Cakes', '1 kg', 'Lemon', 1, 'Happy 25th Anniversary', -2, 2, '16:00', 80000, [[30000, -2]], 'pending'),
    o('ORD-1005', 'cus-5', 'Chocolate fudge cake (2 kg)', 'rec-choc', 'Birthday Cakes', '2 kg', 'Chocolate', 1, 'Spiderman theme', -9, -2, '15:00', 140000, [[70000, -9]], 'delivered'),
    o('ORD-1006', 'cus-1', 'Cupcakes (box of 12)', 'rec-cup', 'Cupcakes', 'Box of 12', 'Vanilla', 1, '', -20, -17, '12:00', 36000, [[36000, -20]], 'delivered'),
    o('ORD-1007', 'cus-3', 'Birthday cake (2 kg)', 'rec-bday', 'Birthday Cakes', '2 kg', 'Strawberry', 1, 'Happy Birthday Mum', -35, -33, '13:00', 120000, [[120000, -35]], 'delivered'),
  ];
  // Delivered sample orders already used their stock.
  db.orders.forEach((x) => { if (x.status === 'delivered' || x.status === 'preparing') x.stockDeducted = true; });

  db.priceList = [
    { id: 'prc-1', product: 'Birthday cake (2 kg)', size: '', flavor: '', price: 120000, ...S },
    { id: 'prc-2', product: 'Birthday cake (2 kg)', size: '', flavor: 'Chocolate', price: 130000, ...S },
    { id: 'prc-3', product: 'Cupcakes (box of 12)', size: '', flavor: '', price: 36000, ...S },
    { id: 'prc-4', product: 'Wedding cake (3 tier)', size: '3 tier', flavor: '', price: 650000, ...S },
  ];

  db.expenses = [
    { id: 'exp-1', date: d(-1), category: 'Ingredients', description: 'Flour and sugar (Owino)', amount: 98000, supplierId: 'sup-1', ...S },
    { id: 'exp-2', date: d(-4), category: 'Gas & Fuel', description: 'Gas refill', amount: 110000, ...S },
    { id: 'exp-3', date: d(-6), category: 'Transport', description: 'Boda boda deliveries', amount: 25000, ...S },
    { id: 'exp-4', date: d(-8), category: 'Packaging', description: 'Cake boxes', amount: 50000, supplierId: 'sup-4', ...S },
    { id: 'exp-5', date: d(-12), category: 'Electricity', description: 'Yaka token', amount: 50000, ...S },
    { id: 'exp-6', date: toISO(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 12)), category: 'Ingredients', description: 'Eggs, Blue Band, cocoa', amount: 140000, ...S },
  ];
  db.equipment = [
    { id: 'eq-1', name: 'Gas oven (big)', status: 'Working', boughtOn: d(-400), cost: 1800000, notes: 'Service door seal soon', ...S },
    { id: 'eq-2', name: 'Stand mixer', status: 'Needs repair', notes: 'Makes a grinding noise on high speed', ...S },
    { id: 'eq-3', name: 'Cake tins (set)', status: 'Working', ...S },
  ];
  db.todos = [
    { id: 'td-1', text: 'Buy gold edible glitter for the wedding cake', done: false, due: d(2), ...S },
    { id: 'td-2', text: 'Call Mukwano Dairy about payment', done: false, due: d(3), ...S },
  ];
  db.activity = [{ id: 'act-0', at: new Date().toISOString(), text: 'Sample data loaded - you can clear it in Settings' }];
  return db;
}
