const express = require("express");
const _ = require("underscore");
const bcrypt = require("bcrypt");
const Joi = require("joi");
const User = require("../models/users");
const Subscription = require("../models/Subscription");
const Watchlist = require("../models/watchlists");

const isSelf = (req) => String(req.params.id) === String(req.user._id);
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

const router = express.Router();

// GET users - Admin only
// Query: page (default 1), limit (default 20, max 100), search (name/email).
// Response: { users, pagination: { currentPage, limit, totalUsers, totalPages } }
router.get("/", [auth, admin], async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const requestedPage = Math.max(parseInt(req.query.page, 10) || 1, 1);

    const search = String(req.query.search || "").trim().slice(0, 100);
    const filter = {};

    if (search) {
      const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: pattern }, { email: pattern }];
    }

    const totalUsers = await User.countDocuments(filter);
    const totalPages = Math.ceil(totalUsers / limit);
    const currentPage = Math.min(requestedPage, Math.max(totalPages, 1));

    const users = await User.find(filter)
      .select("-password")
      .sort({ _id: -1 })
      .skip((currentPage - 1) * limit)
      .limit(limit);

    res.send({
      users,
      pagination: { currentPage, limit, totalUsers, totalPages },
    });
  } catch (error) {
    res.status(500).send("Something went wrong on the server.");
  }
});

function validateUser(user) {
  const schema = Joi.object({
    name: Joi.string().min(3).max(50).required(),
    email: Joi.string().email().max(254).required(),
    password: Joi.string().min(8).max(255).required(),
  });

  return schema.validate(user);
}

// GET own profile - Authenticated users
router.get("/me", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");

    if (!user) {
      return res.status(404).send("User not found");
    }

    res.send(user);
  } catch (error) {
    res.status(500).send("Something went wrong on the server.");
  }
});

// GET user by ID - Admin only
router.get("/:id", [auth, admin], async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");

    if (!user) {
      return res.status(404).send("User not found");
    }

    res.send(user);
  } catch (error) {
    res.status(400).send("Invalid user ID");
  }
});

// Promote user to admin - Admin only
router.put("/:id/promote", [auth, admin], async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isAdmin: true },
      { returnDocument: "after" },
    ).select("-password");

    if (!user) {
      return res.status(404).send("User not found");
    }

    res.send(user);
  } catch (error) {
    res.status(400).send("Invalid user ID");
  }
});

// Demote user from admin - Admin only
router.put("/:id/demote", [auth, admin], async (req, res) => {
  try {
    if (isSelf(req)) {
      return res.status(400).send("You cannot remove your own admin access.");
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isAdmin: false },
      { returnDocument: "after" },
    ).select("-password");

    if (!user) {
      return res.status(404).send("User not found");
    }

    res.send(user);
  } catch (error) {
    res.status(400).send("Invalid user ID");
  }
});

// CHANGE OWN PASSWORD - Authenticated users
router.put("/me/password", auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res
        .status(400)
        .send("Current password and new password are required.");
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).send("User not found.");
    }

    const isValidPassword = await bcrypt.compare(
      currentPassword,
      user.password,
    );

    if (!isValidPassword) {
      return res.status(401).send("Current password is incorrect.");
    }

    if (
      typeof newPassword !== "string" ||
      newPassword.length < 8 ||
      newPassword.length > 255
    ) {
      return res
        .status(400)
        .send("New password must be between 8 and 255 characters.");
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);

    await user.save();

    res.status(200).send("Password changed successfully.");
  } catch (error) {
    res.status(500).send("Internal server error.");
  }
});

// REGISTER
router.post("/", async (req, res) => {
  try {
    // Validate user input
    const { error } = validateUser(req.body);

    if (error) {
      return res.status(400).send(error.details[0].message);
    }

    // Check if the user already exists
    let user = await User.findOne({ email: req.body.email });

    if (user) {
      return res.status(400).send("User already registered.");
    }

    // Create new user
    user = new User(_.pick(req.body, ["name", "email", "password"]));

    // Hash password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password, salt);

    // Save user
    await user.save();

    // Generate token
    const token = user.generateAuthToken();

    res.send({
      token,
      user: _.pick(user, ["_id", "name", "email"]),});
  } catch (error) {
    res.status(500).send("Something went wrong on the server.");
  }
});

// DELETE user - Admin only
router.delete("/:id", [auth, admin], async (req, res) => {
  try {
    if (isSelf(req)) {
      return res.status(400).send("You cannot delete your own account here.");
    }

    const user = await User.findByIdAndDelete(req.params.id).select(
      "-password",
    );

    if (!user) {
      return res.status(404).send("User not found");
    }

    // Remove data that belonged to the deleted user.
    await Promise.all([
      Subscription.deleteMany({ user: user._id }),
      Watchlist.deleteMany({ user: user._id }),
    ]);

    res.send(_.pick(user, ["_id", "name", "email", "isAdmin"]));
  } catch (error) {
    res.status(400).send("Invalid user ID");
  }
});

module.exports = router;
