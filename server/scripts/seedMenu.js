require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const MenuItem = require('../models/MenuItem');

const MENU = {
  Breakfast: [
    ['Chicken Boiled', 89],
    ['Egg Boiled', 29],
    ['French Toast', 79],
    ['Egg Omelette', 59],
  ],

  'Rice Bowls': [
    ['Egg Rice Bowl', 89],
    ['Chicken Egg Rice Bowl', 129],
    ['Paneer Rice Bowl', 99],
    ['Mushroom Rice Bowl', 109],
  ],

  Scrambles: [
    ['Egg & Spinach Scramble', 169],
    ['Egg, Spinach & Mushroom Scramble', 179],
    ['Egg & Tomato Scramble', 129],
    ['Egg & Avocado Scramble', 169],
    ['Chicken & Egg Scramble', 169],
    ['Paneer & Spinach Scramble', 169],
    ['Mushroom & Spinach Scramble', 159],
  ],

  Wraps: [
    ['Egg Wrap', 119],
    ['Chicken Wrap', 129],
    ['Paneer Wrap', 129],
    ['Veggie Wrap', 89],
    ['Mushroom & Corn Wrap', 89],
  ],

  'Healthy Eating': [
    ['Fruit Salad', 89],
    ['Peanut & Sprouts Salad', 79],
    ['Exotic Veggie & Sprouts', 89],
  ],

  'Tea & Coffee': [
    ['Green Tea', 39],
    ['Lemon Tea', 29],
    ['Black Coffee - Instant', 19],
    ['Espresso', 59],
    ['Americano (Hot / Ice)', 99],
    ['Cappuccino', 99],
    ['Cafe Latte', 109],
  ],

  'Protein Shakes': [
    ['Banana Protein Shake', 69],
    ['Strawberry Protein Shake', 89],
    ['Peanut Protein Shake', 79],
    ['Oats Protein Shake', 89],
  ],

  Matcha: [
    ['Matcha Iced Latte', 99],
    ['Iced Matcha Protein', 139],
  ],
  Juice: [
    ['Red Bull', 125],
  ],
  Coins: [
    ['Hundred', 100],
    ['Fifty', 50],
    ['Ten', 10],
    ['Two', 2],
    ['One', 1],
  ],
};

const EXPECTED_COUNT = 42;

// Safe to run any number of times: items are matched by name and only inserted when missing.
// Existing documents (and any price edits made later) are never overwritten.
async function seedMenu() {
  const docs = [];
  Object.entries(MENU).forEach(([category, items]) => {
    items.forEach(([name, price], index) => {
      docs.push({ name, price, category, isAvailable: true, sortOrder: index });
    });
  });

  if (docs.length !== EXPECTED_COUNT) {
    throw new Error(`Seed data has ${docs.length} items, expected ${EXPECTED_COUNT}`);
  }

  const result = await MenuItem.bulkWrite(
    docs.map((doc) => ({
      updateOne: { filter: { name: doc.name }, update: { $setOnInsert: doc }, upsert: true },
    })),
    { ordered: true }
  );

  const total = await MenuItem.countDocuments();
  console.log(`Menu seed: ${result.upsertedCount} added, ${total} items in database.`);
  return { inserted: result.upsertedCount, total };
}

module.exports = seedMenu;

if (require.main === module) {
  connectDB()
    .then(seedMenu)
    .then(() => mongoose.disconnect())
    .catch(async (err) => {
      console.error('Menu seed failed:', err.message);
      await mongoose.disconnect();
      process.exit(1);
    });
}
