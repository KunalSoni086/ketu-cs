// const mongoose = require('mongoose');

// let pending = null;

// // Reuses one connection per process. On Vercel a warm function instance keeps it between requests.
// module.exports = function connectDB() {
//   if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose);
//   if (!pending) {
//     const uri = process.env.MONGO_URI;
//     if (!uri) return Promise.reject(new Error('MONGO_URI is not defined in environment variables'));
//     mongoose.set('strictQuery', true);
//     pending = mongoose
//       .connect(uri, { serverSelectionTimeoutMS: 8000, maxPoolSize: 5 })
//       .then((conn) => {
//         console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
//         return conn;
//       })
//       .catch((err) => {
//         pending = null;
//         throw err;
//       });
//   }
//   return pending;
// };







const mongoose = require("mongoose");

let isConnected = false;

const connectDB = async () => {
  if (isConnected) {
    return;
  }

  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);

    isConnected = true;

    console.log(
      "MongoDB Connected:",
      conn.connection.host
    );

  } catch (error) {

    console.error(
      "MongoDB Connection Error:",
      error.message
    );

    throw error;
  }
};

module.exports = connectDB;