import * as authService from '../services/authService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { env } from '../config/env.js';

export async function login(req, res, next) {
  try {
    const result = await authService.loginAdmin(req.body);

    res.cookie('fixit_admin_token', result.token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.nodeEnv === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return sendSuccess(res, {
      message: 'Login successful',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

export async function logout(_req, res) {
  res.clearCookie('fixit_admin_token');
  return sendSuccess(res, { message: 'Logged out successfully' });
}

export async function getMe(req, res) {
  return sendSuccess(res, {
    data: {
      id: req.admin._id,
      name: req.admin.name,
      email: req.admin.email,
      role: req.admin.role,
      department: req.admin.department,
      lastLoginAt: req.admin.lastLoginAt,
    },
  });
}

export async function registerAdmin(req, res, next) {
  try {
    const admin = await authService.registerAdmin(req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Administrator account created',
      data: admin,
    });
  } catch (err) {
    return next(err);
  }
}
