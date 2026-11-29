const inventoryService = require('../services/inventory.service');

const updateStock = async (req, res, next) => {
  try {
    const { outletId } = req.params;
    const { menuItemId, currentStock, safetyStock } = req.body;

    const updated = await inventoryService.updateStock({
      outletId: parseInt(outletId, 10),
      menuItemId,
      currentStock,
      safetyStock
    });

    res.status(200).json({
      success: true,
      message: 'Inventory updated successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

const getOutletInventory = async (req, res, next) => {
  try {
    const { outletId } = req.params;
    const inventory = await inventoryService.getOutletInventory(parseInt(outletId, 10), req.query);

    res.status(200).json({
      success: true,
      data: inventory
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  updateStock,
  getOutletInventory
};
