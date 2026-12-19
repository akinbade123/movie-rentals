const express = require("express");

const Movie = require("../models/movies");
const Genre = require("../models/genres");
const User = require("../models/users");
const Watchlist = require("../models/watchlists");

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

const router = express.Router();

router.get("/", [auth, admin], async (req, res) => {
try {
    const [movies, genres, users, watchlists] = await Promise.all([
      Movie.countDocuments(),
      Genre.countDocuments(),
      User.countDocuments(),
      Watchlist.countDocuments(),
    ]);

    res.send({
    movies,
    genres,
    users,
    watchlists,
    });
} catch (error) {
    res.status(500).send("Something went wrong on the server.");
}
});

module.exports = router;
