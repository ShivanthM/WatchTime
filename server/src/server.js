const { createApp } = require("./app");
const { connectToDatabase } = require("./config/database");
const { getConfig } = require("./config/env");

async function startServer() {
  const { port, mongoUri } = getConfig();
  await connectToDatabase(mongoUri);

  const app = createApp();
  return app.listen(port, () => {
    console.log(`WatchTime API listening on port ${port}`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Failed to start WatchTime API:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { startServer };
