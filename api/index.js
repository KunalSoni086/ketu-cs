// // Vercel serverless entry: every /api/* request is rewritten here (see vercel.json).
// const app = require('../server/app');
// const connectDB = require('../server/config/db');
// const seedMenu = require('../server/scripts/seedMenu');

// let ready = null;

// function init() {
//   if (!ready) {
//     ready = connectDB()
//       .then(() => seedMenu()) // idempotent: only inserts missing menu items
//       .catch((err) => {
//         ready = null;
//         throw err;
//       });
//   }
//   return ready;
// }

// module.exports = async (req, res) => {
//   try {
//     await init();
//   } catch (err) {
//     console.error('Database connection failed:', err.message);
//     return res.status(500).json({ message: 'Database connection failed. Check MONGO_URI and Atlas network access.' });
//   }
//   return app(req, res);
// };







// Vercel serverless entry
const app = require('../server/app');
const connectDB = require('../server/config/db');

let ready = null;

function init() {

  if (!ready) {

    ready = connectDB()
      .catch((err) => {
        ready = null;
        throw err;
      });

  }

  return ready;
}


module.exports = async (req, res) => {

  try {

    await init();

  } catch (err) {

    console.error(
      "Database connection failed:",
      err.message
    );

    return res.status(500).json({
      message: "Database connection failed",
      error: err.message
    });

  }


  return app(req, res);
};