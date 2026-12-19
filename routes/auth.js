const express = require('express');
const Joi = require('joi');
const bcrypt = require('bcrypt');
const users = require('../models/users');

const router = express.Router();


// POST /api/auth
// Login
router.post('/', async (req, res) => {
    
    // Validate input
    const { error } = validate(req.body);
    
    if (error) {
    return res.status(400).send(error.details[0].message); }
    
     // Find user by email
    const user = await users.findOne({
    email: req.body.email });
    
    if (!user) {
    return res.status(400).send('Invalid email or password');}
    
    
     // Check that password hash exists
    if (!user.password) {
    return res.status(400).send('Invalid email or password');}
    
    
    // Compare password
    const validPassword = await bcrypt.compare(
    req.body.password,
    user.password);
    
    if (!validPassword) {
    return res.status(400).send('Invalid email or password');}
    
    
    // Generate JWT
    const token = user.generateAuthToken();
    
    res.send(token);
});


// Joi validation
function validate(req) {
    
    const schema = Joi.object({
    email: Joi.string().max(254).required().email(),

    // No minimum here so users with older, shorter passwords can still log in.
    password: Joi.string().max(255).required()});
    
    return schema.validate(req);
}


module.exports = router;