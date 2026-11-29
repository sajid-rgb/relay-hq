const reportRepository = require('../repositories/report.repository');
const outletRepository = require('../repositories/outlet.repository');
const { AppError } = require('../middlewares/errorHandler');

const getRevenueByOutlet = async (filters) => {
  return await reportRepository.getRevenueByOutlet(filters);
};

const getTopSellingItemsByOutlet = async (outletId, limit = 5, filters = {}) => {
  const outlet = await outletRepository.getOutletById(outletId);
  if (!outlet) {
    throw new AppError(`Outlet with id '${outletId}' not found`, 404);
  }

  const items = await reportRepository.getTopSellingItemsByOutlet(outletId, limit, filters);
  return {
    outlet: {
      id: outlet.id,
      code: outlet.code,
      name: outlet.name
    },
    topSellingItems: items
  };
};

const getAllOutletsTopSellingItems = async (limit = 5, filters = {}) => {
  const [outlets, rankedRows] = await Promise.all([
    outletRepository.getAllOutlets(),
    reportRepository.getAllOutletsTopSellingItems(limit, filters)
  ]);

  const itemsByOutlet = {};
  for (const row of rankedRows) {
    if (!itemsByOutlet[row.outletId]) {
      itemsByOutlet[row.outletId] = [];
    }
    const { outletId, outletCode, outletName, rank, ...item } = row;
    itemsByOutlet[row.outletId].push({
      rank: parseInt(rank, 10),
      ...item
    });
  }

  return outlets.map((outlet) => ({
    outlet: {
      id: outlet.id,
      code: outlet.code,
      name: outlet.name,
      isActive: outlet.isActive
    },
    topSellingItems: itemsByOutlet[outlet.id] || []
  }));
};

const getHqSummaryReport = async (filters) => {
  const summary = await reportRepository.getHqSummaryReport(filters);
  const outletRevenues = await reportRepository.getRevenueByOutlet(filters);

  return {
    overview: summary,
    outletBreakdown: outletRevenues
  };
};

module.exports = {
  getRevenueByOutlet,
  getTopSellingItemsByOutlet,
  getAllOutletsTopSellingItems,
  getHqSummaryReport
};
