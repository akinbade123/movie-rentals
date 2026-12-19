require("dotenv").config();

const config = require("config");

// Refuse to start without a strong JWT secret.
if (
  !config.has("jwtPrivateKey") ||
  String(config.get("jwtPrivateKey")).length < 32
) {
  console.error(
    "FATAL: JWT_PRIVATE_KEY is missing or shorter than 32 characters.",
  );
  process.exit(1);
}

if (!config.has("db.url")) {
  console.error("FATAL: DB_URL is not defined.");
  process.exit(1);
}

const ConnectDB = require("./config/db");
const app = require("./app");

const PORT = process.env.PORT || 4000;

ConnectDB().then(() => {
  console.log(`Application Name: ${config.get("name")}`);
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
