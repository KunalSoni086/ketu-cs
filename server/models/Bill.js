// const mongoose = require('mongoose');

// // name and price are snapshots, so old bills never change when the menu is edited.
// const billItemSchema = new mongoose.Schema(
//   {
//     itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
//     name: { type: String, required: true },
//     price: { type: Number, required: true, min: 0 },
//     quantity: { type: Number, required: true, min: 1 },
//     total: { type: Number, required: true, min: 0 },
//   },
//   { _id: false }
// );

// const billSchema = new mongoose.Schema(
//   {
//     billNumber: { type: String, required: true, unique: true },
//     items: { type: [billItemSchema], validate: (v) => v.length > 0 },
//     subtotal: { type: Number, required: true, min: 0 },
//     grandTotal: { type: Number, required: true, min: 0 },
//     // Client-generated key that makes a retried/double-clicked submission return the same bill.
//     requestId: { type: String, unique: true, sparse: true },
//   },
//   { timestamps: { createdAt: true, updatedAt: false } }
// );

// billSchema.index({ createdAt: -1 });

// module.exports = mongoose.model('Bill', billSchema);




































const mongoose = require('mongoose');

// name and price are snapshots, so old bills never change when the menu is edited.
const billItemSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      required: true,
    },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    total: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const billSchema = new mongoose.Schema(
  {
    billNumber: { type: String, required: true, unique: true },

    items: {
      type: [billItemSchema],
      validate: (v) => v.length > 0,
    },

    subtotal: { type: Number, required: true, min: 0 },

    grandTotal: { type: Number, required: true, min: 0 },

    // NEW: Payment method
    paymentMethod: {
      type: String,
      enum: ['cash', 'upi', 'split'],
      default: 'cash',
    },

    // NEW: Cash payment amount
    cashAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // NEW: UPI payment amount
    upiAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Client-generated key for duplicate request protection
    requestId: {
      type: String,
      unique: true,
      sparse: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

billSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Bill', billSchema);
