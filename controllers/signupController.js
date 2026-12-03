const User = require('../models/UserModel.js');

const { validationResult } = require('express-validator');

const signupController = {

    /**
     * Renders the sign-up page.
     * GET /signup
     */
    getSignUp: function (req, res) {

        if(req.session && req.session.userId) {
            return res.redirect('/dashboard');
        }

        res.render('landing/sign-up');
    },

    /**
     * Registers a new user.
     * POST /signup
     */
    registerUser: async function (req, res) {                                 
                                                                                // + RENEEEEEEEEEEEEEEEE ADD bcrypt for password hashing

        var errors = validationResult(req);
        console.log(errors.array())

        if (!errors.isEmpty()) {
            errors = errors.errors;

            var details = {};
            for(i = 0; i < errors.length; i++)
                details[errors[i].path + 'Error'] = errors[i].msg;

            res.render('landing/sign-up', details);
        }
        else{

            try {
            const newUser = new User({
                firstName: req.body.firstName,
                lastName: req.body.lastName,
                username: req.body.username,
                email: req.body.email,
                password: req.body.password,
                bio: req.body.bio,
                phoneNumber: req.body.phoneNumber
            });

            await newUser.save();
            req.session.successMessage = 'Account created successfully.';
            res.redirect('/login');
            } catch (err) {
                console.error(err);
                res.status(500).render('error', { errorMessage: 'Error registering user' });
            }
        }

    },

    getCheckUsername: async function (req, res) {

        var username = req.query.username;

        var result = await User.findOne({username: username});
        res.send(result);
    },

    getCheckEmail: async function (req, res) {

        var email = req.query.email;

        var result = await User.findOne({email: email});
        res.send(result);
    }
};

module.exports = signupController;