// API tests that run without a database. Run with: npm test
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

// Test configuration (set before the app and `config` are loaded).
process.env.NODE_ENV = "test";
process.env.JWT_PRIVATE_KEY = "test-secret-".padEnd(48, "x");
process.env.PAYSTACK_SECRET_KEY = "sk_test_dummy";
process.env.CORS_ORIGINS = "http://localhost:5173";
for (const name of [
  "R2_ENDPOINT",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
  "R2_PUBLIC_URL",
]) {
  process.env[name] ||= name === "R2_ENDPOINT" ? "https://r2.invalid" : "x";
}

const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

// Fail fast instead of waiting for a database that is not there.
mongoose.set("bufferCommands", false);

const app = require("../app");
const {
  activateFromTransaction,
  PaymentError,
} = require("../routes/Subscription");

let server;
let base;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

const quiet = async (fn) => {
  const original = console.error;
  console.error = () => {};
  try {
    return await fn();
  } finally {
    console.error = original;
  }
};

test("GET /health responds ok", async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: "ok" });
});

test("uploaded media can be loaded by the frontends (cross-origin)", async () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const dir = path.join(__dirname, "../public/uploads/posters");
  const poster = fs.existsSync(dir) ? fs.readdirSync(dir)[0] : null;
  if (!poster) return;

  const res = await fetch(`${base}/uploads/posters/${poster}`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cross-origin-resource-policy"), "cross-origin");
});

test("protected routes reject missing tokens", async () => {
  const res = await fetch(`${base}/api/users/me`);
  assert.equal(res.status, 401);
});

test("tokens signed with the old default secret are rejected", async () => {
  const forged = jwt.sign(
    { _id: new mongoose.Types.ObjectId().toString(), isAdmin: true },
    "1234",
  );
  const res = await fetch(`${base}/api/users`, {
    headers: { "x-auth-token": forged },
  });
  assert.equal(res.status, 401);
});

test("CORS allows listed origins only", async () => {
  const allowed = await quiet(() =>
    fetch(`${base}/health`, { headers: { Origin: "http://localhost:5173" } }),
  );
  assert.equal(
    allowed.headers.get("access-control-allow-origin"),
    "http://localhost:5173",
  );

  const blocked = await fetch(`${base}/health`, {
    headers: { Origin: "https://evil.example" },
  });
  assert.equal(blocked.headers.get("access-control-allow-origin"), null);
});

test("movie routes validate IDs before touching the database", async () => {
  let res = await fetch(`${base}/api/movies/not-an-id`);
  assert.equal(res.status, 400);

  res = await fetch(`${base}/api/movies?genre=not-an-id`);
  assert.equal(res.status, 400);
});

test("Paystack webhook rejects bad signatures and accepts valid ones", async () => {
  const body = JSON.stringify({ event: "test.ping" });

  let res = await fetch(`${base}/api/subscriptions/webhook`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-paystack-signature": "bad",
    },
    body,
  });
  assert.equal(res.status, 401);

  const signature = crypto
    .createHmac("sha512", process.env.PAYSTACK_SECRET_KEY)
    .update(body)
    .digest("hex");

  res = await fetch(`${base}/api/subscriptions/webhook`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-paystack-signature": signature,
    },
    body,
  });
  assert.equal(res.status, 200);
});

test("payment activation rejects invalid transactions", async () => {
  const userId = new mongoose.Types.ObjectId().toString();
  const valid = {
    status: "success",
    amount: 230000,
    currency: "NGN",
    reference: "PV-test",
    metadata: {
      userId,
      subscriptionId: new mongoose.Types.ObjectId().toString(),
    },
  };

  await assert.rejects(
    activateFromTransaction({ ...valid, status: "failed" }, userId),
    PaymentError,
  );
  await assert.rejects(
    activateFromTransaction({ ...valid, amount: 100 }, userId),
    PaymentError,
  );
  await assert.rejects(
    activateFromTransaction({ ...valid, currency: "USD" }, userId),
    PaymentError,
  );
  await assert.rejects(
    activateFromTransaction({ ...valid, metadata: {} }, userId),
    PaymentError,
  );
  await assert.rejects(
    activateFromTransaction(
      valid,
      new mongoose.Types.ObjectId().toString(),
    ),
    /do not match this account/,
  );
});

// Keep this last: it uses up the login rate limit.
test("login is rate limited after 20 attempts", async () => {
  const statuses = [];
  for (let i = 0; i < 22; i++) {
    const res = await fetch(`${base}/api/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "not-an-email", password: "x" }),
    });
    statuses.push(res.status);
  }
  assert.ok(statuses.slice(0, 20).every((s) => s === 400));
  assert.deepEqual(statuses.slice(20), [429, 429]);
});

test("the movie list is cached, shared and refreshed after a change", async () => {
  const { createMovieCache } = require("../services/movieCache");
  let reads = 0;
  let release;
  const cache = createMovieCache(() => {
    const value = [`read ${(reads += 1)}`];
    return reads === 2
      ? new Promise((resolve) => (release = () => resolve(value)))
      : Promise.resolve(value);
  });

  await Promise.all([cache.get(), cache.get()]);
  await cache.get();
  assert.equal(reads, 1);

  // A list read before a change must not be kept after it.
  cache.clear();
  const slow = cache.get();
  cache.clear();
  release();
  await slow;
  assert.deepEqual(await cache.get(), ["read 3"]);
});

test("a failed movie list is not cached", async () => {
  const { createMovieCache } = require("../services/movieCache");
  let reads = 0;
  const cache = createMovieCache(async () => {
    reads += 1;
    if (reads === 1) throw new Error("offline");
    return ["ok"];
  });

  await assert.rejects(cache.get());
  assert.deepEqual(await cache.get(), ["ok"]);
});

test("only this app's own posters can be resized", () => {
  const { locatePoster } = require("../services/posterImages");
  const base = process.env.R2_PUBLIC_URL.trim().replace(/\/+$/, "");

  assert.deepEqual(locatePoster("/uploads/posters/a-1.jpg"), { file: "a-1.jpg" });
  assert.deepEqual(locatePoster(`${base}/movie_posters/a.jpg`), {
    key: "movie_posters/a.jpg",
  });

  for (const bad of [
    null,
    "",
    "/uploads/posters/../../.env",
    "/uploads/posters/..",
    `${base}/full_movies/a.mp4`,
    "https://example.com/a.jpg",
  ]) {
    assert.equal(locatePoster(bad), null);
  }
});

test("only videos that start slowly are rebuilt", async () => {
  const {
    makeStreamable,
    startsSlowly,
  } = require("../services/streamableVideo");
  const file = (...names) =>
    Buffer.concat(
      names.map((name) => {
        const box = Buffer.alloc(16);
        box.writeUInt32BE(16, 0);
        box.write(name, 4, "latin1");
        return box;
      }),
    );

  assert.equal(startsSlowly(file("ftyp", "moov", "mdat")), false);
  assert.equal(startsSlowly(file("ftyp", "mdat", "moov")), true);
  assert.equal(startsSlowly(file("ftyp", "moov", "moof", "mdat")), true);
  assert.equal(startsSlowly(Buffer.from("not a video")), false);

  // A file that can't be rebuilt is kept as it was.
  const broken = file("ftyp", "moov", "moof", "mdat");
  assert.equal(await quiet(() => makeStreamable(broken)), broken);
});

test("a poster's version changes with the poster", () => {
  const { getPosterVersion } = require("../services/posterImages");
  assert.match(getPosterVersion("a.jpg"), /^[a-f0-9]{10}$/);
  assert.equal(getPosterVersion("a.jpg"), getPosterVersion("a.jpg"));
  assert.notEqual(getPosterVersion("a.jpg"), getPosterVersion("b.jpg"));
});
