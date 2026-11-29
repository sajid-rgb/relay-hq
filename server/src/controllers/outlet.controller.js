const outletService = require('../services/outlet.service');

const createOutlet = async (req, res, next) => {
  try {
    const outlet = await outletService.createOutlet(req.body);
    res.status(201).json({
      success: true,
      message: 'Outlet registered successfully',
      data: outlet
    });
  } catch (error) {
    next(error);
  }
};

const getOutletById = async (req, res, next) => {
  try {
    const outlet = await outletService.getOutletById(req.params.id);
    res.status(200).json({
      success: true,
      data: outlet
    });
  } catch (error) {
    next(error);
  }
};

const getAllOutlets = async (req, res, next) => {
  try {
    const result = await outletService.getAllOutlets(req.query);

    if (result && result.pagination) {
      return res.status(200).json({
        success: true,
        count: result.outlets.length,
        pagination: result.pagination,
        data: result.outlets
      });
    }

    const outlets = Array.isArray(result) ? result : (result.outlets || []);
    res.status(200).json({
      success: true,
      count: outlets.length,
      pagination: {
        total: outlets.length,
        page: 1,
        limit: outlets.length,
        totalPages: 1
      },
      data: outlets
    });
  } catch (error) {
    next(error);
  }
};

const updateOutlet = async (req, res, next) => {
  try {
    const outlet = await outletService.updateOutlet(req.params.id, req.body);
    res.status(200).json({
      success: true,
      message: 'Outlet updated successfully',
      data: outlet
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOutlet,
  getOutletById,
  getAllOutlets,
  updateOutlet
};
