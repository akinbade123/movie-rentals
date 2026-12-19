const User = require("../models/users");

// Checks admin status against the database (not just the token), so
// demoted or deleted admins lose access immediately.
module.exports = async function (req, res, next) {
  const user = await User.findById(req.user?._id).select("isAdmin");

  if (!user || !user.isAdmin) {
    return res.status(403).send("Access denied, Admin only");
  }

  req.user.isAdmin = true;
  next();
};
