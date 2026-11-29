const menuRepository = require('../repositories/menu.repository');
const outletRepository = require('../repositories/outlet.repository');
const { AppError } = require('../middlewares/errorHandler');

const createMasterMenuItem = async (data) => {
  return await menuRepository.createMasterMenuItem(data);
};

const getMasterMenuItemById = async (id) => {
  const item = await menuRepository.getMasterMenuItemById(id);
  if (!item) {
    throw new AppError(`Master menu item with id '${id}' not found`, 404);
  }
  return item;
};

const getAllMasterMenuItems = async (filters) => {
  return await menuRepository.getAllMasterMenuItems(filters);
};

const assignMenuItemToOutlet = async ({ outletId, menuItemId, overridePrice, isAvailable }) => {
  const outlet = await outletRepository.getOutletById(outletId);
  if (!outlet) {
    throw new AppError(`Outlet with id '${outletId}' not found`, 404);
  }

  const masterItem = await menuRepository.getMasterMenuItemById(menuItemId);
  if (!masterItem) {
    throw new AppError(`Master menu item with id '${menuItemId}' not found`, 404);
  }

  return await menuRepository.assignMenuItemToOutlet({
    outletId,
    menuItemId,
    overridePrice,
    isAvailable
  });
};

const removeMenuItemFromOutlet = async (outletId, menuItemId) => {
  const removed = await menuRepository.removeMenuItemFromOutlet(outletId, menuItemId);
  if (!removed) {
    throw new AppError(`Item '${menuItemId}' is not assigned to outlet '${outletId}'`, 404);
  }
  return true;
};

const getOutletMenu = async (outletId, filters = {}) => {
  const outlet = await outletRepository.getOutletById(outletId);
  if (!outlet) {
    throw new AppError(`Outlet with id '${outletId}' not found`, 404);
  }

  const categories = await menuRepository.getOutletMenuCategories(outletId);
  const menuResult = await menuRepository.getOutletMenu(outletId, filters);

  if (menuResult && menuResult.pagination) {
    return {
      outlet: {
        id: outlet.id,
        code: outlet.code,
        name: outlet.name
      },
      categories: ['ALL', ...categories],
      menuItemCount: menuResult.pagination.total,
      items: menuResult.items,
      pagination: menuResult.pagination
    };
  }

  const items = Array.isArray(menuResult) ? menuResult : menuResult.items || [];
  return {
    outlet: {
      id: outlet.id,
      code: outlet.code,
      name: outlet.name
    },
    categories: ['ALL', ...categories],
    menuItemCount: items.length,
    items
  };
};

module.exports = {
  createMasterMenuItem,
  getMasterMenuItemById,
  getAllMasterMenuItems,
  assignMenuItemToOutlet,
  removeMenuItemFromOutlet,
  getOutletMenu
};
