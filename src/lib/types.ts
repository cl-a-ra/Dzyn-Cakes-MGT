/** stable status key (see lib/status.ts); display names live in Settings.orderStatuses */
export type OrderStatus = string;

export interface StatusDef {
  key: string;
  name: string;
  /** hidden from pickers (orders keep showing it) */
  hidden?: boolean;
  /** one of the six built-in statuses that carry special behaviour; cannot be deleted */
  builtin?: boolean;
}

/** Loose multi-user / multi-branch fields: modelled in the data, no UI yet. */
export interface Owned {
  userId?: string;
  branchId?: string;
  /** true on seeded demo records so they can be cleared in Settings */
  sample?: boolean;
}

export interface Payment {
  id: string;
  date: string;
  amount: number;
  note?: string;
}

export interface Order extends Owned {
  id: string;
  customerId?: string;
  customerName: string;
  phone: string;
  productName: string;
  category: string;
  recipeId?: string;
  size: string;
  flavor: string;
  quantity: number;
  customization: string;
  orderDate: string;
  deliveryDate: string;
  deliveryTime?: string;
  fulfilment: 'Delivery' | 'Collection';
  address?: string;
  totalPrice: number;
  payments: Payment[];
  status: OrderStatus;
  /** guard so stock is only ever deducted once per order */
  stockDeducted?: boolean;
  deductedAt?: string;
  /** what was actually taken from stock, so cancelling returns exactly that */
  deductedItems?: { itemId: string; qty: number }[];
  createdAt: string;
}

export interface PriceItem extends Owned {
  id: string;
  product: string;
  /** empty = any size */
  size: string;
  /** empty = any flavour */
  flavor: string;
  /** UGX for one cake / box */
  price: number;
}

export interface Customer extends Owned {
  id: string;
  name: string;
  phone: string;
  address: string;
  notes: string;
  /** YYYY-MM-DD (the year is ignored for reminders) */
  birthday?: string;
  /** free text, e.g. "Red velvet, lemon" */
  favouriteFlavors?: string;
}

export interface InventoryItem extends Owned {
  id: string;
  name: string;
  category: 'Ingredient' | 'Baking supply' | 'Packaging';
  quantity: number;
  unit: string;
  unitCost: number;
  minThreshold: number;
  supplierId?: string;
}

export interface RecipeLine {
  itemId: string;
  qty: number;
}

export interface Recipe extends Owned {
  id: string;
  name: string;
  category: string;
  lines: RecipeLine[];
  laborMinutes: number;
  /** overhead per cake in UGX; undefined = use Settings default */
  overheadUGX?: number;
  markupPercent?: number;
  sellingPrice: number;
  notes?: string;
}

export interface Expense extends Owned {
  id: string;
  date: string;
  category: string;
  description: string;
  amount: number;
  supplierId?: string;
  /** optional: this purchase also restocked an inventory item */
  itemId?: string;
  itemQty?: number;
}

export interface Supplier extends Owned {
  id: string;
  name: string;
  phone: string;
  supplies: string;
  prices: string;
  owing: number;
  payDue?: string;
}

export interface Equipment extends Owned {
  id: string;
  name: string;
  status: 'Working' | 'Needs repair' | 'Replace soon';
  boughtOn?: string;
  cost?: number;
  notes?: string;
}

export interface Todo extends Owned {
  id: string;
  text: string;
  done: boolean;
  due?: string;
}

export interface GalleryItem extends Owned {
  id: string;
  caption: string;
  tags: string[];
  date: string;
}

export interface DocItem extends Owned {
  id: string;
  title: string;
  kind: 'Invoice' | 'Receipt' | 'Other';
  mime: string;
  date: string;
  size: number;
}

export type TrashKind = 'order' | 'customer' | 'inventory' | 'recipe' | 'expense' | 'supplier' | 'equipment' | 'gallery' | 'document';
export interface TrashItem {
  id: string;
  kind: TrashKind;
  label: string;
  deletedAt: string;
  data: unknown;
}

export interface Activity {
  id: string;
  at: string;
  text: string;
}

export interface Settings {
  businessName: string;
  ownerName: string;
  phone: string;
  address: string;
  categories: string[];
  units: string[];
  expenseCategories: string[];
  orderStatuses: StatusDef[];
  /** simple mode: only Today, Orders and Finances are shown */
  simpleMode?: boolean;
  labourRatePerHour: number;
  overheadPerCake: number;
  defaultMarkup: number;
  notify: { enabled: boolean; delivery: boolean; balance: boolean; lowStock: boolean; baking: boolean; supplier: boolean; birthday: boolean };
  pinHash?: string;
  pinSalt?: string;
}

export interface DB {
  version: number;
  settings: Settings;
  orders: Order[];
  customers: Customer[];
  inventory: InventoryItem[];
  recipes: Recipe[];
  expenses: Expense[];
  suppliers: Supplier[];
  equipment: Equipment[];
  todos: Todo[];
  gallery: GalleryItem[];
  documents: DocItem[];
  trash: TrashItem[];
  activity: Activity[];
  /** ticked items on the Today checklist, as "taskId:date" */
  ticks: string[];
  priceList: PriceItem[];
}
