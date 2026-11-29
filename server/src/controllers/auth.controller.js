const authService = require('../services/auth.service');

const register = async (req, res, next) => {
  try {
    const result = await authService.registerUser(req.body);
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const result = await authService.loginUser(req.body);
    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await authService.getCurrentUser(req.user.id);
    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const filters = req.query;
    const result = await authService.getAllUsers(filters);

    if (result && result.pagination) {
      return res.status(200).json({
        success: true,
        count: result.users.length,
        pagination: result.pagination,
        data: result.users
      });
    }

    const users = Array.isArray(result) ? result : (result.users || []);
    res.status(200).json({
      success: true,
      count: users.length,
      pagination: {
        total: users.length,
        page: 1,
        limit: users.length,
        totalPages: 1
      },
      data: users
    });
  } catch (error) {
    next(error);
  }
};

const getUserDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await authService.getUserDetail(id);
    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  getAllUsers,
  getUserDetail
};
