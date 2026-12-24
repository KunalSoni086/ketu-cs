const mongoose = require('mongoose');

const PAYMENT_TYPES = ['Staff Advance', 'Staff Salary', 'Owner Withdrawal', 'Petty Cash', 'Other Payment'];
const PAYMENT_MODES = ['Cash', 'UPI'];

const payoutSchema = new mongoose.Schema(
  {
    paymentDate: { type: Date, required: true, index: true },
    paymentType: { type: String, required: true, enum: PAYMENT_TYPES, index: true },
    receiverDesignation: { type: String, trim: true, maxlength: 80, default: '' },
    receiverName: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 0.01 },
    paymentMode: { type: String, required: true, enum: PAYMENT_MODES },
    purpose: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

payoutSchema.index({ paymentDate: -1, createdAt: -1 });

module.exports = mongoose.model('Payout', payoutSchema);
module.exports.PAYMENT_TYPES = PAYMENT_TYPES;
module.exports.PAYMENT_MODES = PAYMENT_MODES;
