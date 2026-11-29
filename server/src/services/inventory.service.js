const inventoryRepository = require('../repositories/inventory.repository');
const outletRepository = require('../repositories/outlet.repository');
const menuRepository = require('../repositories/menu.repository');
const { AppError } = require('../middlewares/errorHandler');

const updateStock = async ({ outletId, menuItemId, currentStock, safetyStock }) => {
  const outlet = await outletRepository.getOutletById(outletId);
  if (!outlet) {
    throw new AppError(`Outlet with id '${outletId}' not found`, 404);
  }

  const menuItem = await menuRepository.getMasterMenuItemById(menuItemId);
  if (!menuItem) {
    throw new AppError(`Menu item with id '${menuItemId}' not found`, 404);
  }

  return await inventoryRepository.upsertStock({
    outletId,
    menuItemId,
    currentStock,
    safetyStock
  });
};

const getOutletInventory = async (outletId, filters = {}) => {
  const outlet = await outletRepository.getOutletById(outletId);
  if (!outlet) {
    throw new AppError(`Outlet with id '${outletId}' not found`, 404);
  }

  const result = await inventoryRepository.getOutletInventory(outletId, filters);

  if (result && result.pagination) {
    return {
      outlet: {
        id: outlet.id,
        code: outlet.code,
        name: outlet.name
      },
      totalTrackedItems: result.pagination.total,
      pagination: result.pagination,
      inventory: result.inventory
    };
  }

  const inventory = Array.isArray(result) ? result : (result.inventory || []);
  return {
    outlet: {
      id: outlet.id,
      code: outlet.code,
      name: outlet.name
    },
    totalTrackedItems: inventory.length,
    pagination: {
      total: inventory.length,
      page: 1,
      limit: inventory.length,
      totalPages: 1
    },
    inventory
  };
};

module.exports = {
  updateStock,
  getOutletInventory
};
