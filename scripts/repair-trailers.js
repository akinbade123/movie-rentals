// Rebuilds trailers that start slowly because of how the file was saved.
//
//   node scripts/repair-trailers.js          lists them, changes nothing
//   node scripts/repair-trailers.js --apply  uploads fixed copies and uses them
//
// The old files stay in R2, and their addresses are printed, so this can be undone.
require("dotenv").config({ quiet: true });

const crypto = require("crypto");
const mongoose = require("mongoose");
const { PutObjectCommand } = require("@aws-sdk/client-s3");

const connect = require("../config/db");
const r2 = require("../config/r2");
const Movie = require("../models/movies");
const { makeStreamable, startsSlowly } = require("../services/streamableVideo");

const apply = process.argv.includes("--apply");

async function main() {
  await connect();

  const publicUrl = process.env.R2_PUBLIC_URL.trim().replace(/\/+$/, "");
  const movies = await Movie.find({
    trailerUrl: { $regex: "^https?://" },
  }).select("title trailerUrl");

  for (const movie of movies) {
    if (!movie.trailerUrl.startsWith(`${publicUrl}/movie_trailers/`)) continue;

    const response = await fetch(movie.trailerUrl);
    if (!response.ok) {
      console.log(`${movie.title}: could not download (${response.status})`);
      continue;
    }

    const original = Buffer.from(await response.arrayBuffer());
    if (!startsSlowly(original)) {
      console.log(`${movie.title}: already fine`);
      continue;
    }

    const fixed = await makeStreamable(original);
    if (fixed === original) {
      console.log(`${movie.title}: could not be fixed`);
      continue;
    }

    if (!apply) {
      console.log(`${movie.title}: needs fixing, and can be fixed`);
      continue;
    }

    const key = `movie_trailers/${crypto.randomBytes(16).toString("hex")}.mp4`;
    await r2.send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME.trim(),
        Key: key,
        Body: fixed,
        ContentType: "video/mp4",
        CacheControl: "public, max-age=31536000",
      }),
    );

    const oldUrl = movie.trailerUrl;
    // Only replace the trailer that was checked, in case it just changed.
    const result = await Movie.updateOne(
      { _id: movie._id, trailerUrl: oldUrl },
      { trailerUrl: `${publicUrl}/${key}` },
    );
    console.log(
      result.modifiedCount === 1
        ? `${movie.title}: fixed. Old file: ${oldUrl}`
        : `${movie.title}: changed meanwhile, left alone`,
    );
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
