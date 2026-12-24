const httpError = require('../utils/httpError');
const { canAccessPayouts } = require('../utils/payoutAccess');

// Use after `protect`. Blocks every other admin with 403, even if they call the API directly.
module.exports = function requirePayoutAccess(req, res, next) {
  if (!canAccessPayouts(req.admin)) return next(httpError(403, 'You do not have access to payouts'));
  return next();
};
