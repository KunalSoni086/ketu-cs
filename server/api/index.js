const app = require("../app");
const connectDB = require("../config/db");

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

    return app(req, res);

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

};