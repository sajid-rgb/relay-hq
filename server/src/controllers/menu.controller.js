const menuService = require('../services/menu.service');

const createMasterMenuItem = async (req, res, next) => {
  try {
    const item = await menuService.createMasterMenuItem(req.body);
    res.status(201).json({
      success: true,
      message: 'Master menu item created successfully',
      data: item
    });
  } catch (error) {
    next(error);
  }
};


const getAllMasterMenuItems = async (req, res, next) => {
  try {
    const result = await menuService.getAllMasterMenuItems(req.query);

    if (result && result.pagination) {
      return res.status(200).json({
        success: true,
        count: result.items.length,
        pagination: result.pagination,
        data: result.items
      });
    }

    const items = Array.isArray(result) ? result : (result.items || []);
    res.status(200).json({
      success: true,
      count: items.length,
      pagination: {
        total: items.length,
        page: 1,
        limit: items.length,
        totalPages: 1
      },
      data: items
    });
  } catch (error) {
    next(error);
  }
};


const getMasterMenuItemById = async (req, res, next) => {
  try {
    const item = await menuService.getMasterMenuItemById(req.params.id);
    res.status(200).json({
      success: true,
      data: item
    });
  } catch (error) {
    next(error);
  }
};

const assignMenuItemToOutlet = async (req, res, next) => {
  try {
    const { outletId } = req.params;
    const { menuItemId, overridePrice, isAvailable } = req.body;

    const assignment = await menuService.assignMenuItemToOutlet({
      outletId: parseInt(outletId, 10),
      menuItemId,
      overridePrice,
      isAvailable
    });

    res.status(200).json({
      success: true,
      message: 'Menu item assigned to outlet successfully',
      data: assignment
    });
  } catch (error) {
    next(error);
  }
};

const removeMenuItemFromOutlet = async (req, res, next) => {
  try {
    const { outletId, menuItemId } = req.params;
    await menuService.removeMenuItemFromOutlet(parseInt(outletId, 10), parseInt(menuItemId, 10));

    res.status(200).json({
      success: true,
      message: 'Menu item unassigned from outlet successfully'
    });
  } catch (error) {
    next(error);
  }
};

const getOutletMenu = async (req, res, next) => {
  try {
    const { outletId } = req.params;
    const menu = await menuService.getOutletMenu(parseInt(outletId, 10), req.query);

    res.status(200).json({
      success: true,
      data: menu
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createMasterMenuItem,
  getAllMasterMenuItems,
  getMasterMenuItemById,
  assignMenuItemToOutlet,
  removeMenuItemFromOutlet,
  getOutletMenu
};
