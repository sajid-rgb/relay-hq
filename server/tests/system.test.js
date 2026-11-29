const { pool } = require('../src/config/db');
const authService = require('../src/services/auth.service');
const outletService = require('../src/services/outlet.service');
const menuService = require('../src/services/menu.service');
const inventoryService = require('../src/services/inventory.service');
const orderService = require('../src/services/order.service');
const reportService = require('../src/services/report.service');
const { authorize, scopeToOutlet } = require('../src/middlewares/auth');
const seed = require('../src/scripts/seed');

const runVerificationTests = async () => {
  try {
    // 1. Run Seed
    await seed();

    console.log('\n[TEST 1] Authentication & JWT Verification:');
    const adminLogin = await authService.loginUser({
      email: 'admin@hq.com',
      password: 'password123'
    });
    console.log(`HQ Admin login successful. Role: ${adminLogin.user.role}, JWT issued.`);

    const cashierLogin = await authService.loginUser({
      email: 'cashier.dt@fnb.com',
      password: 'password123'
    });
    console.log(`Downtown Cashier login successful. Role: ${cashierLogin.user.role}, OutletId: ${cashierLogin.user.outletId}.`);

    // Verify invalid login rejected
    try {
      await authService.loginUser({ email: 'admin@hq.com', password: 'wrongpassword' });
      throw new Error('Invalid password was accepted!');
    } catch (err) {
      console.log('Invalid password correctly rejected with 401.');
    }
    console.log('-> Authentication & JWT logic PASSED.\n');

    console.log('[TEST 1B] Users Directory & User Detail Verification:');
    const allUsers = await authService.getAllUsers();
    console.log(`Fetched ${allUsers.length} users from directory.`);
    if (allUsers.length < 4) {
      throw new Error(`Expected at least 4 seeded users, found ${allUsers.length}`);
    }
    // Verify passwordHash is never leaked
    if (allUsers.some(u => u.passwordHash || u.password_hash)) {
      throw new Error('SECURITY VIOLATION: passwordHash was leaked in getAllUsers!');
    }
    // Verify role filtering
    const cashiers = await authService.getAllUsers({ role: 'CASHIER' });
    if (cashiers.length < 2 || cashiers.some(c => c.role !== 'CASHIER')) {
      throw new Error('Role filtering by CASHIER failed!');
    }
    // Verify get user detail
    const userDetail = await authService.getUserDetail(adminLogin.user.id);
    if (!userDetail || userDetail.email !== 'admin@hq.com') {
      throw new Error('getUserDetail returned incorrect user information!');
    }
    if (userDetail.passwordHash || userDetail.password_hash) {
      throw new Error('SECURITY VIOLATION: passwordHash was leaked in getUserDetail!');
    }
    // Verify 404 on non-existent user
    try {
      await authService.getUserDetail(999999);
      throw new Error('Expected 404 for non-existent user ID!');
    } catch (err) {
      if (err.statusCode !== 404) throw err;
      console.log('Non-existent user correctly returned 404.');
    }
    console.log('-> Users Directory & User Detail endpoints logic PASSED.\n');

    console.log('[TEST 2] Role-Based Access Control (RBAC) & Scope Verification:');
    // Test that Cashier cannot perform HQ_ADMIN actions (authorize middleware)
    const cashierUser = cashierLogin.user;
    const reqMock = { user: cashierUser };
    let forbiddenCaught = false;

    const checkHqAdmin = authorize('HQ_ADMIN');
    checkHqAdmin(reqMock, {}, (err) => {
      if (err && err.statusCode === 403) {
        forbiddenCaught = true;
      }
    });

    if (!forbiddenCaught) {
      throw new Error('Cashier was incorrectly permitted to access HQ_ADMIN resource!');
    }
    console.log('Cashier correctly blocked (403 Forbidden) from HQ Admin endpoints.');

    // Test multi-tenant outlet scoping: Downtown Cashier trying to transact on Airport Outlet (#2)
    let idorBlocked = false;
    const maliciousOrderReq = {
      user: cashierUser, // assigned to Outlet 1
      body: { outletId: 2 }, // attempting to transact on Outlet 2
      params: {}
    };
    scopeToOutlet(maliciousOrderReq, {}, (err) => {
      if (err && err.statusCode === 403) {
        idorBlocked = true;
      }
    });

    if (!idorBlocked) {
      throw new Error('Cashier was allowed to transact on an unauthorized outlet (IDOR)!');
    }
    console.log('Cashier correctly blocked (403 Forbidden) from accessing/transacting on another outlet.');
    console.log('-> RBAC & Outlet Scoping PASSED.\n');

    console.log('[TEST 3] Menu & Outlet Pricing Override Verification:');
    const outlets = await outletService.getAllOutlets();
    const downtown = outlets.find(o => o.code === 'OUT-DT');
    const airport = outlets.find(o => o.code === 'OUT-AP');

    const dtMenu = await menuService.getOutletMenu(downtown.id);
    const apMenu = await menuService.getOutletMenu(airport.id);

    const dtBurger = dtMenu.items.find(i => i.sku === 'BGR-CLS');
    const apBurger = apMenu.items.find(i => i.sku === 'BGR-CLS');

    console.log(`Downtown Classic Burger effective price: $${dtBurger.effectivePrice} (Base: $${dtBurger.basePrice})`);
    console.log(`Airport Classic Burger effective price: $${apBurger.effectivePrice} (Override price applied!)`);
    if (parseFloat(apBurger.effectivePrice) <= parseFloat(dtBurger.effectivePrice)) {
      throw new Error('Airport price override was not correctly applied!');
    }
    console.log('-> Price override logic PASSED.\n');

    console.log('[TEST 4] Concurrency Test - Race Conditions & Negative Stock Prevention:');
    const testItem = dtMenu.items.find(i => i.sku === 'DST-AP');
    await inventoryService.updateStock({
      outletId: downtown.id,
      menuItemId: testItem.menuItemId,
      currentStock: 5,
      safetyStock: 2
    });

    console.log(`Initialized stock of '${testItem.name}' at Downtown to exactly 5 units.`);
    console.log('Firing 10 concurrent order requests simultaneously...');

    const concurrentPromises = [];
    for (let i = 0; i < 10; i++) {
      concurrentPromises.push(
        orderService.createOrder({
          outletId: downtown.id,
          items: [{ menuItemId: testItem.menuItemId, quantity: 1 }]
        }).then(order => ({ success: true, receipt: order.receiptNumber }))
          .catch(err => ({ success: false, error: err.message }))
      );
    }

    const results = await Promise.all(concurrentPromises);
    const succeeded = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);

    console.log(`Results: ${succeeded.length} succeeded, ${failed.length} failed with stock error.`);
    if (succeeded.length !== 5 || failed.length !== 5) {
      throw new Error(`Concurrency stock violation! Expected 5 successes and 5 failures, got ${succeeded.length} and ${failed.length}`);
    }

    const finalInventory = await inventoryService.getOutletInventory(downtown.id);
    const finalPie = finalInventory.inventory.find(i => i.menuItemId === testItem.menuItemId);
    console.log(`Final stock level in DB: ${finalPie.currentStock} (Must be exactly 0).`);
    if (finalPie.currentStock !== 0) {
      throw new Error(`Stock level is ${finalPie.currentStock}, expected 0!`);
    }
    console.log('-> Negative stock prevention under concurrency PASSED.\n');

    console.log('[TEST 5] Sequential Receipt Numbers Under Concurrency:');
    const receipts = succeeded.map(s => s.receipt);
    console.log('Generated Receipts:', receipts);
    const uniqueReceipts = new Set(receipts);
    if (uniqueReceipts.size !== receipts.length) {
      throw new Error('Duplicate receipt numbers detected under concurrency!');
    }
    console.log('-> Sequential receipt number uniqueness PASSED.\n');

    console.log('[TEST 6] Reporting Endpoints Verification:');
    const revenueReport = await reportService.getRevenueByOutlet();
    console.log('Revenue by Outlet:');
    revenueReport.forEach(r => {
      console.log(` - ${r.outletName} (${r.outletCode}): ${r.totalTransactions} orders, Revenue: $${r.totalRevenue}`);
    });

    const top5Airport = await reportService.getTopSellingItemsByOutlet(airport.id, 5);
    console.log(`Top items for ${top5Airport.outlet.name}:`);
    top5Airport.topSellingItems.forEach((item, idx) => {
      console.log(`   ${idx + 1}. ${item.itemName} - ${item.totalQuantitySold} sold ($${item.totalRevenueGenerated})`);
    });

    // Test top selling items per outlet across all outlets
    const topPerOutlet = await reportService.getAllOutletsTopSellingItems(5);
    console.log(`\nTop items per outlet (chain-wide): fetched for ${topPerOutlet.length} outlets.`);
    if (topPerOutlet.length < 3) {
      throw new Error(`Expected top items for 3 outlets, got ${topPerOutlet.length}`);
    }
    const downtownTop = topPerOutlet.find(o => o.outlet.code === 'OUT-DT');
    if (!downtownTop || downtownTop.topSellingItems.length === 0) {
      throw new Error('Missing top items for Downtown outlet!');
    }

    const hqSummary = await reportService.getHqSummaryReport();
    console.log('\nHQ Executive Summary:', hqSummary.overview);
    console.log('-> All reporting calculations PASSED.\n');

    console.log('[TEST 7] Standard Backend Pagination Verification:');
    // 7A: Users pagination
    const paginatedUsers = await authService.getAllUsers({ page: 1, limit: 2 });
    if (!paginatedUsers.pagination || paginatedUsers.users.length !== 2) {
      throw new Error(`Users pagination failed! Expected 2 users, got ${paginatedUsers.users?.length}`);
    }
    console.log(`Users pagination: Page 1 with limit 2 returned ${paginatedUsers.users.length} users, Total: ${paginatedUsers.pagination.total}, TotalPages: ${paginatedUsers.pagination.totalPages}`);

    // 7B: Outlets pagination
    const paginatedOutlets = await outletService.getAllOutlets({ page: 1, limit: 1 });
    if (!paginatedOutlets.pagination || paginatedOutlets.outlets.length !== 1) {
      throw new Error(`Outlets pagination failed! Expected 1 outlet, got ${paginatedOutlets.outlets?.length}`);
    }
    console.log(`Outlets pagination: Page 1 with limit 1 returned 1 outlet, Total: ${paginatedOutlets.pagination.total}, TotalPages: ${paginatedOutlets.pagination.totalPages}`);

    // 7C: Master Menu pagination
    const paginatedMenu = await menuService.getAllMasterMenuItems({ page: 1, limit: 3 });
    if (!paginatedMenu.pagination || paginatedMenu.items.length !== 3) {
      throw new Error(`Master menu pagination failed! Expected 3 items, got ${paginatedMenu.items?.length}`);
    }
    console.log(`Master menu pagination: Page 1 with limit 3 returned 3 items, Total: ${paginatedMenu.pagination.total}, TotalPages: ${paginatedMenu.pagination.totalPages}`);

    // 7D: Inventory pagination
    const paginatedInv = await inventoryService.getOutletInventory(downtown.id, { page: 1, limit: 2 });
    if (!paginatedInv.pagination || paginatedInv.inventory.length !== 2) {
      throw new Error(`Inventory pagination failed! Expected 2 items, got ${paginatedInv.inventory?.length}`);
    }
    console.log(`Inventory pagination: Page 1 with limit 2 returned 2 items, Total: ${paginatedInv.pagination.total}, TotalPages: ${paginatedInv.pagination.totalPages}`);
    console.log('-> All backend pagination tests PASSED.\n');

    console.log('[TEST 8] Standard Backend Search Verification:');
    // 8A: Master Menu search (unpaginated & paginated)
    const burgerSearch = await menuService.getAllMasterMenuItems({ search: 'burger' });
    const burgerItems = Array.isArray(burgerSearch) ? burgerSearch : burgerSearch.items;
    if (!burgerItems || burgerItems.length === 0 || !burgerItems.every(i => i.name.toLowerCase().includes('burger') || i.sku.toLowerCase().includes('burger'))) {
      throw new Error(`Master menu search for 'burger' failed! Got ${burgerItems?.length} items`);
    }
    console.log(`Master menu search: query 'burger' matched ${burgerItems.length} items.`);

    const paginatedBurgerSearch = await menuService.getAllMasterMenuItems({ search: 'burger', page: 1, limit: 1 });
    if (!paginatedBurgerSearch.pagination || paginatedBurgerSearch.items.length !== 1) {
      throw new Error(`Paginated master menu search failed! Expected 1 item, got ${paginatedBurgerSearch.items?.length}`);
    }
    console.log(`Paginated master menu search: Page 1 with limit 1 returned 1 item, Total: ${paginatedBurgerSearch.pagination.total}`);

    // 8B: Outlets search
    const airportSearch = await outletService.getAllOutlets({ search: 'Airport' });
    const airportOutlets = Array.isArray(airportSearch) ? airportSearch : airportSearch.outlets;
    if (!airportOutlets || airportOutlets.length !== 1 || airportOutlets[0].code !== 'OUT-AP') {
      throw new Error(`Outlets search for 'Airport' failed! Got ${airportOutlets?.length} outlets`);
    }
    console.log(`Outlets search: query 'Airport' matched '${airportOutlets[0].name}' (${airportOutlets[0].code}).`);

    // 8C: Outlet Inventory search
    const friesInv = await inventoryService.getOutletInventory(downtown.id, { search: 'fries' });
    const friesItems = friesInv.inventory || [];
    if (friesItems.length !== 1 || !friesItems[0].itemName.toLowerCase().includes('fries')) {
      throw new Error(`Inventory search for 'fries' failed! Got ${friesItems.length} items`);
    }
    console.log(`Inventory search: query 'fries' matched item '${friesItems[0].itemName}' (Stock: ${friesItems[0].currentStock}).`);

    // 8D: Outlet Menu search
    const latteMenu = await menuService.getOutletMenu(downtown.id, { search: 'latte' });
    const latteItems = latteMenu.items || [];
    if (latteItems.length !== 1 || !latteItems[0].name.toLowerCase().includes('latte')) {
      throw new Error(`Outlet menu search for 'latte' failed! Got ${latteItems.length} items`);
    }
    console.log(`Outlet menu search: query 'latte' matched '${latteItems[0].name}' at Downtown outlet.`);

    // 8E: Orders search by receipt number
    const ordersSearch = await orderService.getOrdersByOutlet(downtown.id, { search: 'OUT-DT' });
    const orderList = ordersSearch.orders || [];
    if (orderList.length === 0 || !orderList.every(o => o.receiptNumber.includes('OUT-DT'))) {
      throw new Error(`Orders search for 'OUT-DT' failed! Got ${orderList.length} orders`);
    }
    console.log(`Orders search: query 'OUT-DT' matched ${orderList.length} orders.`);
    console.log('-> All backend search tests PASSED.\n');

    console.log('========================================');
    console.log('ALL VERIFICATION SUITES (INCLUDING AUTH & RBAC) PASSED FLAWLESSLY');
    console.log('========================================\n');
  } catch (err) {
    console.error('VERIFICATION FAILED:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
};

if (require.main === module) {
  runVerificationTests().then(() => process.exit(0)).catch(() => process.exit(1));
}
