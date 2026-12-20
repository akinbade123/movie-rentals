// Makes small WebP copies of posters. Uploaded posters can be over 1 MB, far
// more than a movie card needs.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { GetObjectCommand } = require("@aws-sdk/client-s3");

const r2 = require("../config/r2");

const SIZES = { small: 500, large: 1100 };
const BLUR_WIDTH = 24;
const MAX_CACHED = 120;
const LOCAL_FOLDER = path.join(__dirname, "../public/uploads/posters");

// Keep memory use low on small servers.
sharp.cache(false);
sharp.concurrency(1);

const images = new Map();
const blurs = new Map();

// Where the original is kept, or null if it isn't one of our own files.
function locatePoster(poster) {
  if (!poster || typeof poster !== "string") return null;

  const local = poster.match(/^\/?uploads\/posters\/([\w.-]+)$/);
  if (local && !local[1].startsWith(".")) return { file: local[1] };

  const publicUrl = process.env.R2_PUBLIC_URL?.trim().replace(/\/+$/, "");
  if (publicUrl && poster.startsWith(`${publicUrl}/`)) {
    const key = poster.slice(publicUrl.length + 1);
    if (/^movie_posters\/[\w.-]+$/.test(key)) return { key };
  }

  return null;
}

async function readOriginal({ file, key }) {
  if (file) return fs.promises.readFile(path.join(LOCAL_FOLDER, file));

  const object = await r2.send(
    new GetObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME.trim(),
      Key: key,
    }),
  );

  return Buffer.from(await object.Body.transformToByteArray());
}

async function getPosterImage(poster, size) {
  const source = locatePoster(poster);
  const width = Object.hasOwn(SIZES, size) ? SIZES[size] : null;
  if (!source || !width) return null;

  const id = `${size}:${poster}`;

  if (!images.has(id)) {
    const image = readOriginal(source).then((original) =>
      sharp(original)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 78 })
        .toBuffer(),
    );

    images.set(id, image);
    // A failed attempt should be tried again next time.
    image.catch(() => images.delete(id));

    if (images.size > MAX_CACHED) images.delete(images.keys().next().value);
  }

  return images.get(id);
}

// A tiny picture, small enough to travel inside the movie list, that is shown
// blurred while the real poster loads. Made in the background: until it is
// ready the list is sent without it.
function getPosterBlur(poster) {
  if (!blurs.has(poster)) {
    blurs.set(poster, undefined);

    getPosterImage(poster, "small")
      .then((image) =>
        sharp(image)
          .resize({ width: BLUR_WIDTH })
          .blur(1.5)
          .webp({ quality: 70 })
          .toBuffer(),
      )
      .then((tiny) =>
        blurs.set(poster, `data:image/webp;base64,${tiny.toString("base64")}`),
      )
      .catch(() => blurs.delete(poster));
  }

  return blurs.get(poster);
}

// A new poster gets a new version, so each copy can be kept for good.
const getPosterVersion = (poster) =>
  crypto.createHash("sha1").update(poster).digest("hex").slice(0, 10);

// Adds the addresses of the smaller copies to a movie.
function withPosterSizes(movie) {
  if (!locatePoster(movie.poster)) return movie;

  const version = getPosterVersion(movie.poster);
  const url = (size) =>
    `/api/movies/${movie._id}/poster/${size}?v=${version}`;

  return {
    ...movie,
    posterSmall: url("small"),
    posterLarge: url("large"),
  };
}

// Adds the previews that are ready by now. Done for every reply, so they show
// up as soon as they are made.
const withPosterBlurs = (movies) =>
  movies.map((movie) =>
    movie.posterSmall
      ? { ...movie, posterBlur: getPosterBlur(movie.poster) }
      : movie,
  );

module.exports = {
  getPosterImage,
  getPosterVersion,
  locatePoster,
  withPosterBlurs,
  withPosterSizes,
};
