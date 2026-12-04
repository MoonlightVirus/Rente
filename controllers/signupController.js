const User = require('../models/UserModel.js');
const { validationResult } = require('express-validator');
const bcrypt = require('bcrypt');
const saltRounds = 10;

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
                                                                                // + RENEEEEEEEEEEEEEEEE ADD bcrypt for password hashing    ---------- LOUIS WILL TAKE OVER NOWWW NWAHAHHAH

        var errors = validationResult(req);
        console.log(errors.array())

        if (!errors.isEmpty()) {
            errors = errors.errors;

            var details = {};
            for(i = 0; i < errors.length; i++)
                details[errors[i].path + 'Error'] = errors[i].msg;

            return res.render('landing/sign-up', details);
        } 

        try {
            var firstName = req.body.firstName;
            var lastName = req.body.lastName;
            var username = req.body.username;
            var email = req.body.email;
            var password = req.body.password;
            var bio = req.body.bio;
            var phoneNumber = req.body.phoneNumber;

            var hash = await bcrypt.hash(password, saltRounds);

            const newUser = new User({
                firstName: firstName,
                lastName: lastName,
                username: username,
                email: email,
                password: hash,
                bio: bio,
                phoneNumber: phoneNumber
            });
            
            await newUser.save();
            req.session.successMessage = 'Account created successfully.';
            res.redirect('/login');
                
        } catch (err) {
            console.error(err);
            res.status(500).render('error', { errorMessage: 'Error registering user' });
        }

    },

    getCheckUsername: async function (req, res) {
        try {
            var username = req.query.username;

            const result = await User.findOne({ username: username }).lean();

            let username = null;
            if (result) {
                username = result.username;
            }

            res.json({ username: username });
        } catch (err) {
            res.status(500).json({ username: null });
        }
    },

    getCheckEmail: async function (req, res) {
        try {
            var email = req.query.email;
            const result = await User.findOne({ email: email }).lean();

            let email = null;
            if (result) {
                email = result.email;
            }

            res.json({ email: email });
        } catch (err) {
            res.status(500).json({ email: null });
        }
    }
};

module.exports = signupController;