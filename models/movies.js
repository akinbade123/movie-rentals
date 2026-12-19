const mongoose = require("mongoose");

const movieSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    minlength: 2,
    maxlength: 100,
    trim: true,
    unique: true,
  },

  description: {
    type: String,
    required: true,
    maxlength: 1000,
    trim: true,
  },

  genres: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Genre",
      required: true,
    },
  ],

  director: {
    type: String,
    required: true,
  },

  language: {
    type: String,
    required: true,
  },

  releaseYear: {
    type: Number,
    required: true,
  },

  duration: {
    type: Number,
    required: true,
  },

  rating: {
    type: Number,
    required: true,
    min: 0,
    max: 10,
  },

  // Movie poster image
  poster: {
    type: String,
    default: null,
  },

  movieKey: {
    type: String,
    default: "",
    select: false,
  },

  // Wide image displayed before the trailer starts
  backdrop: {
    type: String,
    default: null,
  },

  // Trailer video URL
  trailerUrl: {
    type: String,
    default: null,
  },

  // Controls whether the movie appears in the homepage Hero.
  isFeatured: {
    type: Boolean,
    default: false,
  },

  // Controls the display order of featured movies.
  featuredOrder: {
    type: Number,
    default: 0,
    min: 0,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Movie = mongoose.model("Movie", movieSchema);

module.exports = Movie;
