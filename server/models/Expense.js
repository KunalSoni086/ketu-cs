const mongoose = require('mongoose');

const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Cheque', 'Other'];

const whoSchema = new mongoose.Schema(
  {
    id: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    name: { type: String, trim: true },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    amount: { type: Number, required: true, min: 0.01 },
    paymentMethod: { type: String, required: true, enum: PAYMENT_METHODS },
    expenseDate: { type: Date, required: true, index: true },
    vendor: { type: String, trim: true, maxlength: 120, default: '' },
    paidBy: { type: String, required: true, trim: true, maxlength: 100 },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },

    // Bill / receipt file. `data` is never loaded unless asked for with select('+receipt.data').
    receipt: {
      data: { type: Buffer, select: false },
      contentType: String,
      fileName: String,
      size: Number,
    },

    // Logged-in admin who added / last updated the expense (name is stored as a snapshot).
    createdBy: whoSchema,
    updatedBy: whoSchema,
  },
  { timestamps: true }
);

expenseSchema.index({ expenseDate: -1, createdAt: -1 });

module.exports = mongoose.model('Expense', expenseSchema);
module.exports.PAYMENT_METHODS = PAYMENT_METHODS;
