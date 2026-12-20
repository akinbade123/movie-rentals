const express = require("express");
const Joi = require("joi");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const { Upload } = require("@aws-sdk/lib-storage");
const {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const r2 = require("../config/r2");

const Movie = require("../models/movies");
const Subscription = require("../models/Subscription");
const User = require("../models/users");
const Watchlist = require("../models/watchlists");
const { createMovieCache } = require("../services/movieCache");
const {
  getPosterImage,
  getPosterVersion,
  withPosterBlurs,
  withPosterSizes,
} = require("../services/posterImages");
const { makeStreamable } = require("../services/streamableVideo");

const router = express.Router();

// ======================================================
// POSTER AND TRAILER UPLOAD CONFIGURATION
// ======================================================

const uploadFiles = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
  },
  fileFilter: (req, file, cb) => {
    if (file.fieldname === "poster") {
      const allowedImages = ["image/jpeg", "image/png", "image/webp"];
      if (!allowedImages.includes(file.mimetype)) {
        return cb(
          new Error("Only JPEG, PNG and WebP images are allowed for posters."),
        );
      }
    } else if (file.fieldname === "trailer") {
      const allowedVideos = ["video/mp4", "video/webm", "video/quicktime"];
      if (!allowedVideos.includes(file.mimetype)) {
        return cb(new Error("Only MP4, WebM and MOV trailers are allowed."));
      }
    }

    cb(null, true);
  },
});

// ======================================================
// FULL MOVIE UPLOAD CONFIGURATION (FALLBACK SERVER UPLOAD)
// ======================================================

const movieUpload = multer({
  dest: os.tmpdir(),
  limits: {
    fileSize: 4.5 * 1024 * 1024 * 1024, // 4.5GB
  },
  fileFilter: (req, file, cb) => {
    const allowedVideos = ["video/mp4", "video/webm", "video/quicktime"];
    if (!allowedVideos.includes(file.mimetype)) {
      return cb(new Error("Only MP4, WebM and MOV movie files are allowed."));
    }

    cb(null, true);
  },
});

// ======================================================
// UPLOAD POSTER OR TRAILER TO PUBLIC R2 BUCKET
// ======================================================

async function uploadMedia(file, folderName) {
  if (!file || !file.buffer) {
    throw new Error("The uploaded file is missing.");
  }

  const bucketName = process.env.R2_BUCKET_NAME?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim().replace(/\/+$/, "");

  if (!bucketName || !publicUrl) {
    throw new Error(
      "R2_BUCKET_NAME or R2_PUBLIC_URL is missing from the backend .env file.",
    );
  }

  // Make sure trailers start quickly on the site.
  const body =
    folderName === "movie_trailers" && file.mimetype === "video/mp4"
      ? await makeStreamable(file.buffer)
      : file.buffer;

  const extension = path.extname(file.originalname || "").toLowerCase();
  const safeExtension = /^\.[a-z0-9]{1,10}$/.test(extension) ? extension : "";
  const filename = `${crypto.randomBytes(16).toString("hex")}${safeExtension}`;
  const key = `${folderName}/${filename}`;

  await r2.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: body,
      ContentType: file.mimetype,
      CacheControl: "public, max-age=31536000",
    }),
  );

  const encodedKey = key
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");

  return `${publicUrl}/${encodedKey}`;
}

// ======================================================
// DELETE A POSTER OR TRAILER FROM THE PUBLIC R2 BUCKET
// Best-effort: only removes files this app uploaded to R2.
// ======================================================

async function deleteMedia(url) {
  const bucketName = process.env.R2_BUCKET_NAME?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim().replace(/\/+$/, "");

  if (!url || !bucketName || !publicUrl || !url.startsWith(`${publicUrl}/`)) {
    return;
  }

  const key = url
    .slice(publicUrl.length + 1)
    .split("/")
    .map((part) => decodeURIComponent(part))
    .join("/");

  if (!/^(movie_posters|movie_trailers)\//.test(key)) return;

  try {
    await r2.send(new DeleteObjectCommand({ Bucket: bucketName, Key: key }));
  } catch (error) {
    console.error("Media cleanup failed:", key, error.message);
  }
}

// ======================================================
// NORMALIZE GENRES
// ======================================================

function normalizeGenres(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      return [value];
    }
  }

  return [value];
}

// ======================================================
// VALIDATE MOVIE INFORMATION
// ======================================================

function validateMovie(movie) {
  const schema = Joi.object({
    title: Joi.string().min(2).max(100).required(),
    description: Joi.string().max(1000).required(),
    genres: Joi.array().items(Joi.string().hex().length(24)).min(1).required(),
    director: Joi.string().required(),
    releaseYear: Joi.number().required(),
    duration: Joi.number().required(),
    rating: Joi.number().min(0).max(10).required(),
    language: Joi.string().required(),
    trailerUrl: Joi.string().uri().allow("", null),
  });

  return schema.validate(movie);
}

// ======================================================
// REMOVE PRIVATE MOVIE KEY FROM RESPONSES
// ======================================================

function safeMovieResponse(movie) {
  if (!movie) return movie;

  const data = movie.toObject ? movie.toObject() : { ...movie };
  data.hasFullMovie = Boolean(data.movieKey);
  delete data.movieKey;

  return data;
}

// ======================================================
// HANDLE ROUTE AND R2 ERRORS
// ======================================================

function handleError(res, error, action) {
  console.error(`[${action} Error]:`, error);

  if (error.code === 11000) {
    return res.status(400).send("Movie title already exists.");
  }

  if (error instanceof multer.MulterError) {
    return res.status(400).send(`File upload error: ${error.message}`);
  }

  if (error.message && error.message.startsWith("Only ")) {
    return res.status(400).send(error.message);
  }

  if (process.env.NODE_ENV === "production") {
    return res.status(500).send(`${action} failed.`);
  }

  const details = [
    error.message,
    error.Code,
    error.$metadata?.httpStatusCode
      ? `R2 HTTP status: ${error.$metadata.httpStatusCode}`
      : "",
  ]
    .filter(Boolean)
    .join(" | ");

  const providerStatus = error.$metadata?.httpStatusCode;
  const status =
    providerStatus >= 400 && providerStatus < 500 ? providerStatus : 500;

  return res
    .status(status)
    .send(`${action} failed: ${details || "Unknown error"}`);
}

// ======================================================
// HANDLE LARGE MOVIE UPLOAD MIDDLEWARE
// ======================================================

function uploadFullMovie(req, res, next) {
  movieUpload.single("movie")(req, res, (error) => {
    if (error) {
      return handleError(res, error, "Full movie upload");
    }
    next();
  });
}

// ======================================================
// MOVIE LIST, KEPT IN MEMORY
// ======================================================

async function findMovies(query) {
  const movies = await Movie.find(query)
    .select("+movieKey")
    .populate("genres", "name description")
    .sort("title")
    .lean();

  return movies.map((movie) => withPosterSizes(safeMovieResponse(movie)));
}

const movieCache = createMovieCache(() => findMovies({}));

// ======================================================
// GET FEATURED MOVIES — PUBLIC
// ======================================================

router.get("/featured", async (req, res) => {
  try {
    const movies = await movieCache.get();

    // The list is already in title order, so ties stay alphabetical.
    res.send(
      movies
        .filter((movie) => movie.isFeatured)
        .sort((a, b) => (a.featuredOrder || 0) - (b.featuredOrder || 0))
        .slice(0, 10),
    );
  } catch (error) {
    handleError(res, error, "Fetching featured movies");
  }
});

// ======================================================
// GET ALL MOVIES — PUBLIC
// ======================================================

router.get("/", async (req, res) => {
  try {
    const query = {};

    if (req.query.search) {
      // Escape regex metacharacters so user input is matched literally
      // (prevents regex injection / ReDoS).
      const search = String(req.query.search)
        .slice(0, 100)
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      query.title = {
        $regex: search,
        $options: "i",
      };
    }

    if (req.query.genre) {
      if (!mongoose.Types.ObjectId.isValid(req.query.genre)) {
        return res.status(400).send("Invalid genre ID.");
      }
      query.genres = req.query.genre;
    }

    const isFullList = Object.keys(query).length === 0;

    const movies = isFullList ? await movieCache.get() : await findMovies(query);

    res.send(withPosterBlurs(movies));
  } catch (error) {
    handleError(res, error, "Fetching movies");
  }
});

// ======================================================
// SMALLER COPY OF A POSTER — PUBLIC
// ======================================================

router.get("/:id/poster/:size", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).send("Invalid movie ID.");
    }

    const movies = await movieCache.get();
    const movie = movies.find((item) => String(item._id) === req.params.id);
    // An old address must not be answered with a newer poster.
    const isCurrent =
      movie?.poster && req.query.v === getPosterVersion(movie.poster);
    const image =
      isCurrent && (await getPosterImage(movie.poster, req.params.size));

    if (!image) {
      return res.status(404).send("Poster not found.");
    }

    res.set("Cache-Control", "public, max-age=31536000, immutable");
    res.type("webp").send(image);
  } catch (error) {
    handleError(res, error, "Loading poster");
  }
});

// ======================================================
// GET ONE MOVIE — PUBLIC
// ======================================================

router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).send("Invalid movie ID.");
    }

    const movie = await Movie.findById(req.params.id)
      .select("+movieKey")
      .populate("genres", "name description");

    if (!movie) {
      return res.status(404).send("Movie not found.");
    }

    res.send(safeMovieResponse(movie));
  } catch (error) {
    handleError(res, error, "Fetching movie");
  }
});

// ======================================================
// UPLOAD OR UPDATE TRAILER — ADMIN ONLY
// ======================================================

router.put(
  "/:id/trailer",
  auth,
  admin,
  uploadFiles.single("trailer"),
  async (req, res) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).send("Invalid movie ID.");
      }

      if (!req.file) {
        return res.status(400).send("Please select a trailer file.");
      }

      const movie = await Movie.findById(req.params.id);

      if (!movie) {
        return res.status(404).send("Movie not found.");
      }

      const oldTrailer = movie.trailerUrl;
      movie.trailerUrl = await uploadMedia(req.file, "movie_trailers");

      await movie.save();
      await deleteMedia(oldTrailer);
      await movie.populate("genres", "name description");

      res.send(safeMovieResponse(movie));
    } catch (error) {
      handleError(res, error, "Trailer upload");
    }
  },
);

// ======================================================
// FEATURED MOVIE TOGGLE — ADMIN ONLY
// ======================================================

router.put("/:id/featured", auth, admin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).send("Invalid movie ID.");
    }

    const { isFeatured, featuredOrder = 0 } = req.body;

    if (typeof isFeatured !== "boolean") {
      return res.status(400).send("isFeatured must be true or false.");
    }

    const order = Number(featuredOrder);

    if (!Number.isInteger(order) || order < 0) {
      return res
        .status(400)
        .send("Featured order must be a non-negative integer.");
    }

    if (isFeatured) {
      const count = await Movie.countDocuments({
        isFeatured: true,
        _id: { $ne: req.params.id },
      });

      if (count >= 10) {
        return res.status(400).send("You can feature a maximum of 10 movies.");
      }
    }

    const movie = await Movie.findByIdAndUpdate(
      req.params.id,
      {
        isFeatured,
        featuredOrder: isFeatured ? order : 0,
      },
      {
        new: true,
        runValidators: true,
      },
    ).populate("genres", "name description");

    if (!movie) {
      return res.status(404).send("Movie not found.");
    }

    res.send(safeMovieResponse(movie));
  } catch (error) {
    handleError(res, error, "Updating featured movie");
  }
});

// ======================================================
// CREATE MOVIE WITH OPTIONAL POSTER AND TRAILER — ADMIN
// ======================================================

router.post(
  "/",
  auth,
  admin,
  uploadFiles.fields([
    { name: "poster", maxCount: 1 },
    { name: "trailer", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      req.body.genres = normalizeGenres(req.body.genres);

      const { error } = validateMovie(req.body);
      if (error) {
        return res.status(400).send(error.details[0].message);
      }

      let posterUrl = "";
      let trailerUrl = req.body.trailerUrl || "";

      if (req.files?.poster?.[0]) {
        posterUrl = await uploadMedia(req.files.poster[0], "movie_posters");
      }

      if (req.files?.trailer?.[0]) {
        trailerUrl = await uploadMedia(req.files.trailer[0], "movie_trailers");
      }

      const movie = new Movie({
        title: req.body.title,
        description: req.body.description,
        genres: req.body.genres,
        director: req.body.director,
        releaseYear: req.body.releaseYear,
        duration: req.body.duration,
        rating: req.body.rating,
        language: req.body.language,
        poster: posterUrl,
        trailerUrl,
      });

      await movie.save();
      await movie.populate("genres", "name description");

      res.status(201).send(safeMovieResponse(movie));
    } catch (error) {
      handleError(res, error, "Creating movie");
    }
  },
);

// ======================================================
// UPDATE MOVIE AND OPTIONAL POSTER/TRAILER — ADMIN
// ======================================================

router.put(
  "/:id",
  auth,
  admin,
  uploadFiles.fields([
    { name: "poster", maxCount: 1 },
    { name: "trailer", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).send("Invalid movie ID.");
      }

      req.body.genres = normalizeGenres(req.body.genres);

      const { error } = validateMovie(req.body);
      if (error) {
        return res.status(400).send(error.details[0].message);
      }

      const movie = await Movie.findById(req.params.id);
      if (!movie) {
        return res.status(404).send("Movie not found.");
      }

      const oldPoster = movie.poster;
      const oldTrailer = movie.trailerUrl;

      movie.title = req.body.title;
      movie.description = req.body.description;
      movie.genres = req.body.genres;
      movie.director = req.body.director;
      movie.releaseYear = req.body.releaseYear;
      movie.duration = req.body.duration;
      movie.rating = req.body.rating;
      movie.language = req.body.language;

      if (req.body.trailerUrl !== undefined) {
        movie.trailerUrl = req.body.trailerUrl;
      }

      if (req.files?.poster?.[0]) {
        movie.poster = await uploadMedia(req.files.poster[0], "movie_posters");
      }

      if (req.files?.trailer?.[0]) {
        movie.trailerUrl = await uploadMedia(
          req.files.trailer[0],
          "movie_trailers",
        );
      }

      await movie.save();

      // Remove replaced files from R2 only after the new values are saved.
      if (oldPoster !== movie.poster) await deleteMedia(oldPoster);
      if (oldTrailer !== movie.trailerUrl) await deleteMedia(oldTrailer);

      await movie.populate("genres", "name description");

      res.send(safeMovieResponse(movie));
    } catch (error) {
      handleError(res, error, "Updating movie");
    }
  },
);

// ======================================================
// 1. DIRECT UPLOAD: GET PRESIGNED URL FOR FULL MOVIE — ADMIN
// ======================================================

router.get("/:id/presigned-movie-url", auth, admin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).send("Invalid movie ID.");
    }

    const bucketName = process.env.R2_PRIVATE_BUCKET_NAME?.trim();
    if (!bucketName) {
      return res
        .status(500)
        .send("R2_PRIVATE_BUCKET_NAME is missing from .env.");
    }

    const movie = await Movie.findById(req.params.id);
    if (!movie) {
      return res.status(404).send("Movie not found.");
    }

    const { fileName, fileType } = req.query;
    const allowedVideos = ["video/mp4", "video/webm", "video/quicktime"];
    if (fileType && !allowedVideos.includes(fileType)) {
      return res
        .status(400)
        .send("Only MP4, WebM and MOV movie files are allowed.");
    }

    const extension = path.extname(fileName || "").toLowerCase();
    const safeExtension = /^\.[a-z0-9]{1,10}$/.test(extension)
      ? extension
      : ".mp4";

    const key = `full_movies/${crypto.randomBytes(24).toString("hex")}${safeExtension}`;

    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      ContentType: fileType || "video/mp4",
    });

    const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 7200 });

    res.send({
      uploadUrl,
      movieKey: key,
    });
  } catch (error) {
    handleError(res, error, "Generating presigned movie URL");
  }
});

// ======================================================
// 2. DIRECT UPLOAD: CONFIRM & SAVE MOVIE KEY — ADMIN
// ======================================================

router.post("/:id/confirm-movie-upload", auth, admin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).send("Invalid movie ID.");
    }

    const { movieKey } = req.body;
    if (!movieKey || !movieKey.startsWith("full_movies/")) {
      return res.status(400).send("Valid movieKey is required.");
    }

    const bucketName = process.env.R2_PRIVATE_BUCKET_NAME?.trim();
    if (!bucketName) {
      return res
        .status(500)
        .send("R2_PRIVATE_BUCKET_NAME is missing from .env.");
    }

    const movie = await Movie.findById(req.params.id).select("+movieKey");
    if (!movie) {
      return res.status(404).send("Movie not found.");
    }

    const oldMovieKey = movie.movieKey;
    movie.movieKey = movieKey;
    await movie.save();

    if (oldMovieKey && oldMovieKey !== movieKey) {
      try {
        await r2.send(
          new DeleteObjectCommand({
            Bucket: bucketName,
            Key: oldMovieKey,
          }),
        );
      } catch (deleteError) {
        console.error("Old movie cleanup failed:", deleteError);
      }
    }

    await movie.populate("genres", "name description");

    return res.send({
      message: "Full movie uploaded successfully.",
      movieId: movie._id,
      uploaded: true,
      movie: safeMovieResponse(movie),
    });
  } catch (error) {
    handleError(res, error, "Confirming full movie upload");
  }
});

// ======================================================
// 3. SERVER UPLOAD FALLBACK: PUT FULL MOVIE — ADMIN
// FormData field name: movie
// ======================================================

router.put("/:id/movie", auth, admin, uploadFullMovie, async (req, res) => {
  let uploadedKey = null;
  const bucketName = process.env.R2_PRIVATE_BUCKET_NAME?.trim();

  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).send("Invalid movie ID.");
    }

    if (!req.file) {
      return res.status(400).send("Please select a full movie file.");
    }

    if (!bucketName) {
      return res
        .status(500)
        .send("R2_PRIVATE_BUCKET_NAME is missing from .env.");
    }

    const movie = await Movie.findById(req.params.id).select("+movieKey");
    if (!movie) {
      return res.status(404).send("Movie not found.");
    }

    const extension = path.extname(req.file.originalname || "").toLowerCase();
    const safeExtension = /^\.[a-z0-9]{1,10}$/.test(extension)
      ? extension
      : ".mp4";

    const key = `full_movies/${crypto.randomBytes(24).toString("hex")}${safeExtension}`;
    const oldMovieKey = movie.movieKey;

    const multipartUpload = new Upload({
      client: r2,
      params: {
        Bucket: bucketName,
        Key: key,
        Body: fs.createReadStream(req.file.path),
        ContentType: req.file.mimetype,
      },
      queueSize: 4,
      partSize: 50 * 1024 * 1024, // 50MB parts
      leavePartsOnError: false,
    });

    await multipartUpload.done();
    uploadedKey = key;

    movie.movieKey = key;
    await movie.save();

    if (oldMovieKey && oldMovieKey !== key) {
      try {
        await r2.send(
          new DeleteObjectCommand({
            Bucket: bucketName,
            Key: oldMovieKey,
          }),
        );
      } catch (deleteError) {
        console.error("Old movie cleanup failed:", deleteError);
      }
    }

    return res.send({
      message: "Full movie uploaded successfully.",
      movieId: movie._id,
      uploaded: true,
    });
  } catch (error) {
    if (uploadedKey && bucketName) {
      try {
        await r2.send(
          new DeleteObjectCommand({
            Bucket: bucketName,
            Key: uploadedKey,
          }),
        );
      } catch (cleanupError) {
        console.error("Failed to clean up uploaded movie:", cleanupError);
      }
    }

    return handleError(res, error, "Full movie upload");
  } finally {
    if (req.file?.path) {
      try {
        await fs.promises.unlink(req.file.path);
      } catch (cleanupError) {
        console.error("Temporary file cleanup failed:", cleanupError);
      }
    }
  }
});

// ======================================================
// WATCH MOVIE — SUBSCRIPTION REQUIRED (ADMIN BYPASS)
// ======================================================

router.get("/:id/watch", auth, async (req, res) => {
  try {
    // 1. Validate movie ID
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).send("Invalid movie ID.");
    }

    // 2. Get authenticated user ID
    const userId = req.user?._id || req.user?.id || req.user?.userId;

    if (!userId) {
      return res.status(401).send("Please sign in to watch this movie.");
    }

    // 3. Find movie
    const movie = await Movie.findById(req.params.id).select("+movieKey");

    if (!movie) {
      return res.status(404).send("Movie not found.");
    }

    if (!movie.movieKey) {
      return res.status(404).json({
        success: false,
        uploaded: false,
        message: "The full movie has not been uploaded yet.",
      });
    }

    // 4. Allow admins to watch without a subscription
    // Check the database, not the token, so demoted admins lose the bypass.
    const currentUser = await User.findById(userId).select("isAdmin");
    const isAdmin = currentUser?.isAdmin === true;

    if (!isAdmin) {
      // 5. Find the user's subscription
      const subscription = await Subscription.findOne({
        user: userId,
      });

      // 6. Check whether the subscription is active
      const hasActiveSubscription =
        subscription && subscription.isActive();

      if (!hasActiveSubscription) {
        return res.status(403).json({
          success: false,
          subscribed: false,
          message: "An active Crown Pass is required to watch this movie.",
        });
      }
    }

    // 7. Get private R2 bucket
    const bucketName = process.env.R2_PRIVATE_BUCKET_NAME?.trim();

    if (!bucketName) {
      return res.status(500).send(
        "Private movie storage is not configured.",
      );
    }

    // 8. Generate secure signed movie URL
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: movie.movieKey,
      ResponseContentDisposition: "inline",
    });

    // Keep the link alive for twice the movie's length (at least an hour),
    // so it doesn't expire partway through.
    const expiresIn = Math.min(
      Math.max(3600, Math.round((movie.duration || 0) * 120)),
      12 * 3600,
    );
    const movieUrl = await getSignedUrl(r2, command, { expiresIn });

    // 9. Return movie URL
    return res.status(200).json({
      success: true,
      message: "Movie access granted.",
      movieUrl,
      expiresIn,
      movie: { _id: movie._id, title: movie.title },
    });

  } catch (error) {
    return handleError(res, error, "Movie playback");
  }
});

// ======================================================
// DELETE MOVIE — ADMIN ONLY
// ======================================================

router.delete("/:id", auth, admin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).send("Invalid movie ID.");
    }

    const movie = await Movie.findById(req.params.id).select("+movieKey");

    if (!movie) {
      return res.status(404).send("Movie not found.");
    }

    if (movie.movieKey && process.env.R2_PRIVATE_BUCKET_NAME) {
      try {
        await r2.send(
          new DeleteObjectCommand({
            Bucket: process.env.R2_PRIVATE_BUCKET_NAME.trim(),
            Key: movie.movieKey,
          }),
        );
      } catch (deleteError) {
        console.error("Private movie deletion failed:", deleteError);
      }
    }

    await Movie.findByIdAndDelete(req.params.id);
    await Promise.all([
      Watchlist.deleteMany({ movie: req.params.id }),
      deleteMedia(movie.poster),
      deleteMedia(movie.trailerUrl),
    ]);

    res.send({
      message: "Movie deleted successfully.",
    });
  } catch (error) {
    handleError(res, error, "Deleting movie");
  }
});

module.exports = router;
module.exports.movieCache = movieCache;
