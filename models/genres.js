const mongoose = require("mongoose");

const genreSchema = new mongoose.Schema({
    
    name: {
    type: String,
    required: true,
    minlength: 3,
    maxlength: 50,
    trim: true,
    unique: true,},
    
    description: {
    type: String,
    required: true,
    minlength: 10,
    maxlength: 500,
    trim: true,

},
    
    createdAt: {
    type: Date,
    default: Date.now,

},
});

const Genre = mongoose.model("Genre", genreSchema);

module.exports = Genre;
