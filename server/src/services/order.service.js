const { withTransaction } = require('../config/db');
const outletRepository = require('../repositories/outlet.repository');
const menuRepository = require('../repositories/menu.repository');
const inventoryRepository = require('../repositories/inventory.repository');
const orderRepository = require('../repositories/order.repository');
const { AppError } = require('../middlewares/errorHandler');

const createOrder = async ({ outletId, items, taxRate = 0.00 }) => {
  return await withTransaction(async (client) => {
    const outlet = await outletRepository.getOutletById(outletId, (sql, params) => client.query(sql, params));
    if (!outlet) {
      throw new AppError(`Outlet with id '${outletId}' not found`, 404);
    }
    if (!outlet.isActive) {
      throw new AppError(`Outlet '${outlet.name}' is currently inactive`, 400);
    }

    const sortedItems = [...items].sort((a, b) => a.menuItemId - b.menuItemId);

    let subtotal = 0;
    const processedLineItems = [];

    for (const item of sortedItems) {
      const { menuItemId, quantity } = item;
      const pricing = await menuRepository.getOutletMenuItemPricing(outletId, menuItemId, (sql, params) => client.query(sql, params));
      if (!pricing) {
        throw new AppError(`Menu item '${menuItemId}' is not assigned to outlet '${outlet.name}'`, 400);
      }
      if (!pricing.isAvailable || !pricing.isMasterActive) {
        throw new AppError(`Item '${pricing.name}' is currently unavailable for order`, 400);
      }
      const inventoryRow = await inventoryRepository.getInventoryForUpdate(outletId, menuItemId, client);
      if (!inventoryRow) {
        throw new AppError(`No inventory record found for item '${pricing.name}' at this outlet`, 400);
      }
      if (inventoryRow.currentStock < quantity) {
        throw new AppError(
          `Insufficient stock for '${pricing.name}'. Available: ${inventoryRow.currentStock}, Requested: ${quantity}`,
          400,
          {
            menuItemId,
            itemName: pricing.name,
            availableStock: inventoryRow.currentStock,
            requestedQuantity: quantity
          }
        );
      }

      const updatedInventory = await inventoryRepository.deductStock(outletId, menuItemId, quantity, client);
      if (!updatedInventory) {
        throw new AppError(`Concurrency conflict while deducting stock for '${pricing.name}'. Please retry.`, 409);
      }

      const unitPrice = parseFloat(pricing.effectivePrice);
      const lineSubtotal = parseFloat((unitPrice * quantity).toFixed(2));
      subtotal += lineSubtotal;

      processedLineItems.push({
        menuItemId,
        itemName: pricing.name,
        quantity,
        unitPrice,
        subtotal: lineSubtotal
      });
    }

    subtotal = parseFloat(subtotal.toFixed(2));
    const tax = parseFloat((subtotal * taxRate).toFixed(2));
    const totalAmount = parseFloat((subtotal + tax).toFixed(2));

    const receiptNumber = await orderRepository.getNextSequentialReceiptNumber(outletId, outlet.code, client);

    const orderHeader = await orderRepository.createOrder(
      {
        outletId,
        receiptNumber,
        subtotal,
        tax,
        totalAmount,
        status: 'COMPLETED'
      },
      client
    );

    const lineItems = await orderRepository.createOrderItems(orderHeader.id, processedLineItems, client);

    return {
      ...orderHeader,
      outletName: outlet.name,
      outletCode: outlet.code,
      items: lineItems
    };
  });
};

const getOrderById = async (id) => {
  const order = await orderRepository.getOrderById(id);
  if (!order) {
    throw new AppError(`Order with id '${id}' not found`, 404);
  }
  return order;
};

const getOrdersByOutlet = async (outletId, filters) => {
  const outlet = await outletRepository.getOutletById(outletId);
  if (!outlet) {
    throw new AppError(`Outlet with id '${outletId}' not found`, 404);
  }
  return await orderRepository.getOrdersByOutlet(outletId, filters);
};

module.exports = {
  createOrder,
  getOrderById,
  getOrdersByOutlet
};
