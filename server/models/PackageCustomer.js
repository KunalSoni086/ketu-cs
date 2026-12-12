const mongoose = require('mongoose');

const whoSchema = new mongoose.Schema(
  {
    id: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    name: { type: String, trim: true },
  },
  { _id: false }
);

const packageCustomerSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true, trim: true, maxlength: 100 },
    packageTiming: { type: String, required: true, enum: ['Morning', 'Evening'] },
    packageItems: { type: String, required: true, trim: true, maxlength: 1000 },
    planType: { type: String, required: true, enum: ['Weekly', 'Monthly'] },

    // Pricing (discountAmount, finalPrice are calculated by the server)
    packagePrice: { type: Number, required: true, min: 0.01 },
    discountType: { type: String, required: true, enum: ['Fixed', 'Percentage'] },
    discountValue: { type: Number, required: true, min: 0 }, // what was typed: ₹ or %
    discountAmount: { type: Number, required: true, min: 0 }, // calculated discount in ₹
    finalPrice: { type: Number, required: true, min: 0 },

    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date, required: true, index: true },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },

    // Payment (pendingAmount and paymentStatus are calculated by the server)
    paymentMode: { type: String, required: true, enum: ['Cash', 'UPI'] },
    paidAmount: { type: Number, required: true, min: 0 },
    pendingAmount: { type: Number, required: true, min: 0 },
    paymentStatus: { type: String, required: true, enum: ['Paid', 'Partial', 'Pending'], index: true },

    // Logged-in admin who added / last updated the record (name stored as a snapshot)
    createdBy: whoSchema,
    updatedBy: whoSchema,
  },
  { timestamps: true }
);

packageCustomerSchema.index({ createdAt: -1 });

module.exports = mongoose.model('PackageCustomer', packageCustomerSchema);
