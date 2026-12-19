const jwt = require("jsonwebtoken")
const config = require('config')

function auth(req, res, next) {

    // GET TOKEN
    const token = req.header("x-auth-token");

    if (!token) {
        return res.status(401).send("No token provided");
    }

    // Verify token
    try {
        
        const decoded = jwt.verify(token, config.get("jwtPrivateKey"));
        req.user = decoded;

        next();
    }
    catch (ex) {
        return res.status(401).send("Invalid or expired token");
    }
}

module.exports = auth;