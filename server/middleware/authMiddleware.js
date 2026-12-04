const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

const protect = asyncHandler(async (req, res, next) => {
  const token = req.cookies && req.cookies.token;
  if (!token) throw httpError(401, 'Not authenticated. Please log in.');

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (e) {
    throw httpError(401, 'Session expired. Please log in again.');
  }

  const admin = await Admin.findById(decoded.id);
  if (!admin) throw httpError(401, 'Account no longer exists.');
  req.admin = admin;
  next();
});

module.exports = { protect };
