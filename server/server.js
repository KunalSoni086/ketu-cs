// Local development entry point. On Vercel the app is served by /api/index.js instead.
require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');
const seedMenu = require('./scripts/seedMenu');

const PORT = process.env.PORT || 5000;

connectDB()
  .then(seedMenu)
  .then(() => app.listen(PORT, () => console.log(`KETU CAFE API running on port ${PORT}`)))
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
