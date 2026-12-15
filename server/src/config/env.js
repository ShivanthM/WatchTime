const dotenv = require("dotenv");

dotenv.config();

function getConfig() {
  const port = Number(process.env.PORT || 3000);
  const mongoUri = process.env.MONGODB_URI;

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  if (!mongoUri) {
    throw new Error("MONGODB_URI is required");
  }

  return { port, mongoUri };
}

module.exports = { getConfig };
