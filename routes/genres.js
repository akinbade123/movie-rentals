const express = require("express");
const Genre = require("../models/genres");
const Movie = require("../models/movies");
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

const router = express.Router();

// GET all genres - Authenticated users
router.get("/", auth, async (req, res) => {
  try {
    const genres = await Genre.find().sort("name");

    res.send(genres);
  } catch (error) {
    res.status(500).send("Something went wrong on the server.");
  }
});

// GET genre by ID - Authenticated users
router.get("/:id", auth, async (req, res) => {
  try {
    const genre = await Genre.findById(req.params.id);

    if (!genre) {
      return res.status(404).send("Genre not found");
    }

    res.send(genre);
  } catch (error) {
    res.status(400).send("Invalid genre ID");
  }
});

// CREATE genre - Admin only
router.post("/", [auth, admin], async (req, res) => {
  try {
    const genre = new Genre({
      name: req.body.name,
      description: req.body.description,
    });

    await genre.save();

    res.status(201).send(genre);
  } catch (error) {
    res.status(400).send(error.message);
  }
});

// UPDATE genre - Admin only
router.put("/:id", [auth, admin], async (req, res) => {
  try {
    const genre = await Genre.findByIdAndUpdate(
      req.params.id,
      {
        name: req.body.name,
        description: req.body.description,
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!genre) {
      return res.status(404).send("Genre not found");
    }

    res.send(genre);
  } catch (error) {
    res.status(400).send(error.message);
  }
});

// DELETE genre - Admin only
router.delete("/:id", [auth, admin], async (req, res) => {
  try {
    const genre = await Genre.findByIdAndDelete(req.params.id);

    if (!genre) {
      return res.status(404).send("Genre not found");
    }

    // Remove the deleted genre from any movies that referenced it.
    await Movie.updateMany(
      { genres: genre._id },
      { $pull: { genres: genre._id } },
    );

    res.send(genre);
  } catch (error) {
    res.status(400).send("Invalid genre ID");
  }
});

module.exports = router;
