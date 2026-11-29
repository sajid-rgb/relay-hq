const orderService = require('../services/order.service');

const createOrder = async (req, res, next) => {
  try {
    const order = await orderService.createOrder(req.body);
    res.status(201).json({
      success: true,
      message: 'Sale transaction completed successfully',
      data: order
    });
  } catch (error) {
    next(error);
  }
};

const getOrderById = async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(parseInt(req.params.id, 10));
    res.status(200).json({
      success: true,
      data: order
    });
  } catch (error) {
    next(error);
  }
};

const getOrdersByOutlet = async (req, res, next) => {
  try {
    const { outletId } = req.params;
    const { page, limit, startDate, endDate, search, status } = req.query;

    const result = await orderService.getOrdersByOutlet(parseInt(outletId, 10), {
      page,
      limit,
      startDate,
      endDate,
      search,
      status
    });

    res.status(200).json({
      success: true,
      pagination: result.pagination,
      data: result.orders
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getOrderById,
  getOrdersByOutlet
};
