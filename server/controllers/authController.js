const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

const { canAccessPayouts } = require('../utils/payoutAccess');

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// const cookieOptions = () => ({
//   httpOnly: true,
//   secure: process.env.NODE_ENV === 'production',
//   sameSite: 'lax',
//   path: '/',
// });


const cookieOptions = () => ({
  httpOnly: true,
  secure: true,
  sameSite: 'none',
  path: '/',
});
// const publicUser = (a) => ({ id: a._id, name: a.name, email: a.email, role: a.role });
const publicUser = (a) => ({
  id: a._id,
  name: a.name,
  email: a.email,
  role: a.role,
  canViewPayouts: canAccessPayouts(a),
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    throw httpError(400, 'Email and password are required');
  }

  const admin = await Admin.findOne({ email: email.toLowerCase().trim() }).select('+password');
  const ok = admin && (await admin.comparePassword(password));
  if (!ok) throw httpError(401, 'Invalid email or password');

  const token = jwt.sign({ id: admin._id, role: admin.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, { ...cookieOptions(), maxAge: WEEK_MS });
  res.json({ user: publicUser(admin) });
});

const logout = asyncHandler(async (req, res) => {
  res.clearCookie('token', cookieOptions());
  res.json({ message: 'Logged out' });
});

const me = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.admin) });
});

module.exports = { login, logout, me };
