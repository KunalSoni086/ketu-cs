const mongoose = require('mongoose');

// One document = one purchase entry (what was bought, how much, for how much, where and when).
const inventorySchema = new mongoose.Schema(
  {
    itemName: { type: String, required: true, trim: true, maxlength: 100 },
    quantity: { type: Number, required: true, min: 0.001 },
    purchasePrice: { type: Number, required: true, min: 0 }, // price per unit
    totalCost: { type: Number, required: true, min: 0 }, // quantity x purchasePrice, calculated by the server
    purchaseDate: { type: Date, required: true, index: true },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    purchaseLocation: { type: String, trim: true, maxlength: 100, default: '' },
  },
  { timestamps: true }
);

inventorySchema.index({ purchaseDate: -1, createdAt: -1 });

module.exports = mongoose.model('InventoryItem', inventorySchema);
