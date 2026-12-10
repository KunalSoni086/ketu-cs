const mongoose = require('mongoose');

const pendingPaymentSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, index: true },
    designation: { type: String, required: true, trim: true, maxlength: 80 },
    personName: { type: String, required: true, trim: true, maxlength: 100 },
    contactNo: { type: String, trim: true, maxlength: 20, default: '' },
    status: { type: String, enum: ['pending', 'paid'], default: 'pending', index: true },
    paymentNotes: { type: String, trim: true, maxlength: 500, default: '' },
    totalAmount: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

pendingPaymentSchema.index({ date: -1, createdAt: -1 });

module.exports = mongoose.model('PendingPayment', pendingPaymentSchema);
