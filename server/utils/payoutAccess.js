// Payouts are visible to ONE admin account only: Ketu Admin (admin@ketucafe.com).
// To use a different account (for example on another database), set PAYOUTS_ADMIN_ID in the
// environment to that admin's _id. No code change is needed.
const DEFAULT_PAYOUTS_ADMIN_ID = '6b1305b4d05cb3213f19d789';

function canAccessPayouts(admin) {
  if (!admin) return false;
  const allowedId = (process.env.PAYOUTS_ADMIN_ID || DEFAULT_PAYOUTS_ADMIN_ID).trim();
  return String(admin._id || admin.id) === allowedId;
}

module.exports = { canAccessPayouts };
