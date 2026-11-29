const { query } = require('../config/db');
const migrate = require('./migrate');
const authService = require('../services/auth.service');
const outletService = require('../services/outlet.service');
const menuService = require('../services/menu.service');
const inventoryService = require('../services/inventory.service');
const orderService = require('../services/order.service');

const seed = async () => {
  console.log('--- Starting F&B Multi-Outlet Database Seeding ---');

  // Ensure tables exist
  await migrate();

  // Clear existing F&B data cleanly
  console.log('Clearing existing data...');
  await query(`
    TRUNCATE TABLE users, order_items, orders, receipt_counters, inventory, outlet_menu_items, master_menu_items, outlets
    RESTART IDENTITY CASCADE;
  `);

  // 1. Create Outlets
  console.log('Creating Outlets...');
  const o1 = await outletService.createOutlet({
    code: 'OUT-DT',
    name: 'Downtown Flagship Outlet',
    address: '100 Main Street, Financial District'
  });

  const o2 = await outletService.createOutlet({
    code: 'OUT-AP',
    name: 'Airport Terminal 3 Outlet',
    address: 'Departure Hall Level 2, International Airport'
  });

  const o3 = await outletService.createOutlet({
    code: 'OUT-WM',
    name: 'Westfield Mall Kiosk',
    address: 'Unit #01-45, Westfield Shopping Center'
  });

  console.log(`Created 3 Outlets: ${o1.name}, ${o2.name}, ${o3.name}`);

  // 2. Create Users for RBAC (HQ Admin, Outlet Managers, Cashiers)
  console.log('Creating Users with Hashed Passwords...');
  const adminUser = await authService.registerUser({
    name: 'Central HQ Administrator',
    email: 'admin@hq.com',
    password: 'password123',
    role: 'HQ_ADMIN',
    outletId: null
  });

  const dtManager = await authService.registerUser({
    name: 'Downtown Store Manager',
    email: 'manager.dt@fnb.com',
    password: 'password123',
    role: 'OUTLET_MANAGER',
    outletId: o1.id
  });

  const dtCashier = await authService.registerUser({
    name: 'Downtown Cashier 1',
    email: 'cashier.dt@fnb.com',
    password: 'password123',
    role: 'CASHIER',
    outletId: o1.id
  });

  const apCashier = await authService.registerUser({
    name: 'Airport Cashier 1',
    email: 'cashier.ap@fnb.com',
    password: 'password123',
    role: 'CASHIER',
    outletId: o2.id
  });

  console.log('Created Users:');
  console.log(` - HQ Admin: admin@hq.com (password123)`);
  console.log(` - Downtown Manager: manager.dt@fnb.com (password123)`);
  console.log(` - Downtown Cashier: cashier.dt@fnb.com (password123)`);
  console.log(` - Airport Cashier: cashier.ap@fnb.com (password123)`);

  // 3. Create Master Menu Items (HQ Catalog)
  console.log('Creating Master Menu Items...');
  const menuData = [
    { sku: 'BGR-CLS', name: 'Classic Beef Burger', category: 'Food', basePrice: 8.50, description: 'Single patty with fresh lettuce and sauce' },
    { sku: 'BGR-DBL', name: 'Double Cheese Burger', category: 'Food', basePrice: 12.00, description: 'Double beef patty with melted cheddar' },
    { sku: 'BGR-CHK', name: 'Crispy Chicken Burger', category: 'Food', basePrice: 9.50, description: 'Fried crispy chicken thigh with spicy mayo' },
    { sku: 'SD-FF', name: 'French Fries', category: 'Sides', basePrice: 3.50, description: 'Golden crispy salted fries' },
    { sku: 'SD-OR', name: 'Onion Rings', category: 'Sides', basePrice: 4.50, description: 'Battered crispy onion rings' },
    { sku: 'DRK-AME', name: 'Iced Americano', category: 'Beverage', basePrice: 4.00, description: 'Freshly brewed espresso over ice' },
    { sku: 'DRK-LAT', name: 'Vanilla Latte', category: 'Beverage', basePrice: 5.50, description: 'Espresso with steamed milk and vanilla' },
    { sku: 'DRK-MKS', name: 'Chocolate Milkshake', category: 'Beverage', basePrice: 6.00, description: 'Rich chocolate milkshake with whipped cream' },
    { sku: 'DST-AP', name: 'Warm Apple Pie', category: 'Dessert', basePrice: 4.50, description: 'Flaky pastry filled with cinnamon apples' }
  ];

  const createdMenuItems = [];
  for (const m of menuData) {
    const item = await menuService.createMasterMenuItem(m);
    createdMenuItems.push(item);
  }
  console.log(`Created ${createdMenuItems.length} Master Menu Items.`);

  // 4. Assign Menu Items to Outlets (with Price Overrides)
  console.log('Assigning Menu Items to Outlets with Price Overrides...');

  // Downtown: All items at standard base price
  for (const item of createdMenuItems) {
    await menuService.assignMenuItemToOutlet({
      outletId: o1.id,
      menuItemId: item.id,
      overridePrice: null
    });
  }

  // Airport: High premium pricing (airport override)
  for (const item of createdMenuItems) {
    const airportPrice = parseFloat((parseFloat(item.basePrice) * 1.25).toFixed(2));
    await menuService.assignMenuItemToOutlet({
      outletId: o2.id,
      menuItemId: item.id,
      overridePrice: airportPrice
    });
  }

  // West Mall: Fast food only
  const mallItems = createdMenuItems.filter(i => ['Food', 'Sides'].includes(i.category) || i.sku === 'DRK-MKS');
  for (const item of mallItems) {
    await menuService.assignMenuItemToOutlet({
      outletId: o3.id,
      menuItemId: item.id,
      overridePrice: null
    });
  }
  console.log('Outlet menu assignments completed.');

  // 5. Initialize Outlet Stock
  console.log('Initializing Outlet Inventory...');
  for (const item of createdMenuItems) {
    await inventoryService.updateStock({
      outletId: o1.id,
      menuItemId: item.id,
      currentStock: 60,
      safetyStock: 10
    });

    const airportStock = item.sku === 'DST-AP' ? 4 : 45;
    await inventoryService.updateStock({
      outletId: o2.id,
      menuItemId: item.id,
      currentStock: airportStock,
      safetyStock: 5
    });
  }

  for (const item of mallItems) {
    await inventoryService.updateStock({
      outletId: o3.id,
      menuItemId: item.id,
      currentStock: 35,
      safetyStock: 8
    });
  }
  console.log('Inventory stock levels initialized.');

  // 6. Seed Initial Sales Transactions to Generate Reports
  console.log('Simulating initial sales transactions...');

  // Sale at Downtown
  await orderService.createOrder({
    outletId: o1.id,
    items: [
      { menuItemId: createdMenuItems[0].id, quantity: 2 },
      { menuItemId: createdMenuItems[3].id, quantity: 2 },
      { menuItemId: createdMenuItems[5].id, quantity: 2 }
    ],
    taxRate: 0.05
  });

  await orderService.createOrder({
    outletId: o1.id,
    items: [
      { menuItemId: createdMenuItems[1].id, quantity: 3 },
      { menuItemId: createdMenuItems[7].id, quantity: 3 }
    ],
    taxRate: 0.05
  });

  // Sales at Airport
  await orderService.createOrder({
    outletId: o2.id,
    items: [
      { menuItemId: createdMenuItems[1].id, quantity: 4 },
      { menuItemId: createdMenuItems[6].id, quantity: 4 }
    ],
    taxRate: 0.08
  });

  await orderService.createOrder({
    outletId: o2.id,
    items: [
      { menuItemId: createdMenuItems[0].id, quantity: 1 },
      { menuItemId: createdMenuItems[3].id, quantity: 1 }
    ],
    taxRate: 0.08
  });

  // Sale at Mall
  await orderService.createOrder({
    outletId: o3.id,
    items: [
      { menuItemId: createdMenuItems[2].id, quantity: 5 },
      { menuItemId: createdMenuItems[3].id, quantity: 5 }
    ],
    taxRate: 0.05
  });

  console.log('Initial orders created successfully with sequential receipt numbers.');
  console.log('--- SEEDING COMPLETED SUCCESSFULLY ---');
};

if (require.main === module) {
  seed().then(() => process.exit(0)).catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = seed;
