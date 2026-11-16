//this is where we connect controller functions to HTTP requests
/**
 * example: app.get('/', getIndex);
 */

// import module `express`
const express = require('express');
const app = express();
// import module `controller` from `../controllers/controller.js`
const controller = require('../controllers/controller.js');
const signupController = require('../controllers/signupController.js');

app.get('/',controller.getIndex);

app.get('/signup',signupController.getSignUp);

module.exports = app;