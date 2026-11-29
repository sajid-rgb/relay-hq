const outletRepository = require('../repositories/outlet.repository');
const { AppError } = require('../middlewares/errorHandler');

const createOutlet = async (data) => {
  const existing = await outletRepository.getOutletByCode(data.code);
  if (existing) {
    throw new AppError(`Outlet code '${data.code}' is already registered`, 409);
  }
  return await outletRepository.createOutlet(data);
};

const getOutletById = async (id) => {
  const outlet = await outletRepository.getOutletById(id);
  if (!outlet) {
    throw new AppError(`Outlet with id '${id}' not found`, 404);
  }
  return outlet;
};

const getAllOutlets = async (options = {}) => {
  return await outletRepository.getAllOutlets(options);
};

const updateOutlet = async (id, updateData) => {
  await getOutletById(id);
  return await outletRepository.updateOutlet(id, updateData);
};

module.exports = {
  createOutlet,
  getOutletById,
  getAllOutlets,
  updateOutlet
};
