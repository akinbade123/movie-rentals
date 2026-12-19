// Builds the Express app. No database connection or listening happens here,
// so the app can be imported by tests. See index.js for startup.
const debug = require("debug")("app:startup");
const helmet = require("helmet");
const morgan = require("morgan");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const express = require("express");

const movies = require("./routes/movies");
const { clearAfterChanges } = require("./services/movieCache");
const home = require("./routes/home");
const users = require("./routes/users");
const genres = require("./routes/genres");
const subscriptions = require("./routes/Subscription");
const watchlists = require("./routes/watchlists");
const dashboard = require("./routes/dashboard");
const auth = require("./routes/auth");

const app = express();

app.set("view engine", "pug");
app.set("views", "./views");

// Only allow known browser origins (client + admin apps).
const allowedOrigins = (
  process.env.CORS_ORIGINS || "http://localhost:5173,http://localhost:5174"
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

// The client and admin apps run on other origins and load posters/trailers
// from /uploads, so allow cross-origin loading of this server's resources
// (helmet's default "same-origin" makes browsers block them).
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (no Origin header) and listed origins.
      callback(null, !origin || allowedOrigins.includes(origin));
    },
  }),
);

// Keep the raw body so the Paystack webhook signature can be verified.
app.use(
  express.json({
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  }),
);
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

if (app.get("env") === "development") {
  app.use(morgan("tiny"));
  debug("morgan enabled...");
}

// Brute-force protection for login and registration.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: "Too many attempts. Please try again in 15 minutes.",
});

app.get("/health", (req, res) => res.send({ status: "ok" }));
app.use("/", home);

app.use("/api/auth", authLimiter, auth);
app.post("/api/users", authLimiter);

// Movie lists include genre names, so both kinds of change refresh them.
app.use(["/api/movies", "/api/genres"], clearAfterChanges(movies.movieCache));

app.use("/api/movies", movies);
app.use("/api/users", users);
app.use("/api/genres", genres);
app.use("/api/subscriptions", subscriptions);
app.use("/api/watchlists", watchlists);
app.use("/api/dashboard", dashboard);

// Central error handler (Express 5 forwards async errors here).
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || err.statusCode || 500;
  res
    .status(status)
    .send(status >= 500 ? "Something went wrong on the server." : err.message);
});

module.exports = app;
