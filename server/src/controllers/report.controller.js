const reportService = require('../services/report.service');

const getRevenueByOutlet = async (req, res, next) => {
  try {
    const revenues = await reportService.getRevenueByOutlet(req.query);
    res.status(200).json({
      success: true,
      data: revenues
    });
  } catch (error) {
    next(error);
  }
};

const getTopSellingItemsByOutlet = async (req, res, next) => {
  try {
    const { outletId } = req.params;
    const limit = parseInt(req.query.limit, 10) || 5;
    const report = await reportService.getTopSellingItemsByOutlet(parseInt(outletId, 10), limit, req.query);

    res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    next(error);
  }
};

const getTopSellingItems = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 5;
    const { outletId, startDate, endDate } = req.query;

    const targetOutletId = req.user.role === 'HQ_ADMIN'
      ? (outletId ? parseInt(outletId, 10) : null)
      : req.user.outletId;

    if (targetOutletId) {
      const report = await reportService.getTopSellingItemsByOutlet(targetOutletId, limit, { startDate, endDate });
      return res.status(200).json({
        success: true,
        data: report
      });
    }

    const report = await reportService.getAllOutletsTopSellingItems(limit, { startDate, endDate });
    res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    next(error);
  }
};

const getHqSummaryReport = async (req, res, next) => {
  try {
    const summary = await reportService.getHqSummaryReport(req.query);
    res.status(200).json({
      success: true,
      data: summary
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRevenueByOutlet,
  getTopSellingItemsByOutlet,
  getTopSellingItems,
  getHqSummaryReport
};
