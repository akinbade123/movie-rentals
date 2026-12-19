const express = require ('express')
const router = express.Router();

const genresModel = require('../models/genres');

router.get('/', (req, res) => {
  res.render('index', {title: 'my movie app', message: 'hello world'})
});


module.exports= router