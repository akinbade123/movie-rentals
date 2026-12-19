const mongoose = require('mongoose');
const jwt = require('jsonwebtoken')
const config = require('config')

const usersSchema = new mongoose.Schema({
    
    name: { type: String, required: true, minlength: 3, maxlength: 100, },
    email: { type: String,  required: true,    unique: true , minlength: 5, maxlength: 300  },
    password: {  type: String,  required: true,    minlength: 6   },
    isAdmin: { type: Boolean, default: false },

});
// add a method to generate jwt
usersSchema.methods.generateAuthToken = function() {
    
    const token = jwt.sign(
      { _id: this._id, isAdmin: this.isAdmin },
      config.get("jwtPrivateKey"),
      { expiresIn: "1d" },
    );

return token;

};

const users = mongoose.model('users', usersSchema);
module.exports = users;