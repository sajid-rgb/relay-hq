const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/user.repository');
const outletRepository = require('../repositories/outlet.repository');
const { AppError } = require('../middlewares/errorHandler');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkey_fnb_enterprise_2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';

const generateToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

const registerUser = async ({ name, email, password, role, outletId = null }) => {
  const existing = await userRepository.getUserByEmail(email);
  if (existing) {
    throw new AppError(`User with email '${email}' already exists`, 409);
  }

  if (['OUTLET_MANAGER', 'CASHIER'].includes(role)) {
    if (!outletId) {
      throw new AppError(`Role '${role}' must be assigned to a specific outletId`, 400);
    }
    const outlet = await outletRepository.getOutletById(outletId);
    if (!outlet) {
      throw new AppError(`Outlet with id '${outletId}' not found`, 404);
    }
  }

  if (role === 'HQ_ADMIN') {
    outletId = null;
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  const newUser = await userRepository.createUser({
    name,
    email,
    passwordHash,
    role,
    outletId
  });

  const token = generateToken({
    id: newUser.id,
    email: newUser.email,
    role: newUser.role,
    outletId: newUser.outletId
  });

  return {
    user: newUser,
    token
  };
};

const loginUser = async ({ email, password }) => {
  const user = await userRepository.getUserByEmail(email);
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = generateToken({
    id: user.id,
    email: user.email,
    role: user.role,
    outletId: user.outletId
  });

  const { passwordHash, ...userProfile } = user;
  return {
    user: userProfile,
    token
  };
};

const getCurrentUser = async (userId) => {
  const user = await userRepository.getUserById(userId);
  if (!user) {
    throw new AppError('User not found', 404);
  }
  return user;
};

const getAllUsers = async (filters = {}) => {
  return await userRepository.getAllUsers(filters);
};

const getUserDetail = async (userId) => {
  const user = await userRepository.getUserById(parseInt(userId, 10));
  if (!user) {
    throw new AppError(`User with id '${userId}' not found`, 404);
  }
  return user;
};

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
  getAllUsers,
  getUserDetail
};
