const express = require("express");
const mongoose = require("mongoose");
const Watchlist = require("../models/watchlists");
const Movie = require("../models/movies");
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

const router = express.Router();

// ADD movie to user's watchlist
router.post("/:movieId", auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.movieId)) {
      return res.status(400).send("Invalid movie ID");
    }

    const movie = await Movie.findById(req.params.movieId);

    if (!movie) {
      return res.status(404).send("Movie not found");
    }

    const existingMovie = await Watchlist.findOne({
      user: req.user._id,
      movie: req.params.movieId,
    });

    if (existingMovie) {
      return res.status(400).send("Movie is already in your watchlist");
    }

    const watchlist = new Watchlist({
      user: req.user._id,
      movie: req.params.movieId,
    });

    await watchlist.save();

    res.status(201).send(watchlist);
  } catch (error) {
    res.status(500).send("Something went wrong on the server.");
  }
});

// GET user's watchlist
router.get("/", auth, async (req, res) => {
  try {
    const watchlist = await Watchlist.find({
      user: req.user._id,
    })
      .populate("movie")
      .sort("-createdAt");

    res.send(watchlist);
  } catch (error) {
    res.status(500).send("Something went wrong on the server.");
  }
});

// ADMIN: GET all users' watchlists
router.get("/admin", [auth, admin], async (req, res) => {
  try {
    const watchlists = await Watchlist.find()
      .populate("user", "name email")
      .populate("movie")
      .sort("-createdAt");

    res.send(watchlists);
  } catch (error) {
    res.status(500).send("Something went wrong on the server.");
  }
});

// ADMIN: REMOVE a watchlist entry
router.delete("/admin/:id", [auth, admin], async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).send("Invalid watchlist ID");
    }

    const watchlist = await Watchlist.findByIdAndDelete(req.params.id);

    if (!watchlist) {
      return res.status(404).send("Watchlist entry not found");
    }

    res.send("Watchlist entry removed");
  } catch (error) {
    res.status(500).send("Something went wrong on the server.");
  }
});

// REMOVE movie from user's watchlist
router.delete("/:movieId", auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.movieId)) {
      return res.status(400).send("Invalid movie ID");
    }

    const watchlist = await Watchlist.findOneAndDelete({
      user: req.user._id,
      movie: req.params.movieId,
    });

    if (!watchlist) {
      return res.status(404).send("Movie is not in your watchlist");
    }

    res.send("Movie removed from watchlist");
  } catch (error) {
    res.status(500).send("Something went wrong on the server.");
  }
});

module.exports = router;
