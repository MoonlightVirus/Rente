const User = require('../models/UserModel.js');

const { validationResult } = require('express-validator');

const bcrypt = require('bcrypt');

const loginController = {

    /**
     * Renders the login page.
     * GET /login
     */
    getLogin: function (req, res) {

        if(req.session && req.session.userId) {
            return res.redirect('/dashboard');
        } 

        let success = null;

        if (req.query.deleted) {
            success = 'Account deleted successfully.';
        }

        res.render('landing/index', { success: success })
    },

    /**
     * Handles user login.
     * POST /login
     */
    postLogin: async function (req, res) {   
        
        var errors = validationResult(req);
            console.log(errors.array())
    
            if (!errors.isEmpty()) {
                errors = errors.errors;
    
                var details = {};
                for(i = 0; i < errors.length; i++)
                    details[errors[i].path + 'Error'] = errors[i].msg;
    
                return res.render('landing/index', details);
            }

            try {
                var password = req.body.password;

                const user = await User.findOne({ email: req.body.email });

                if (!user) {
                    return res.render('landing/index', { error: 'Email and/or Password is incorrect.' });
                }

                const equal = await bcrypt.compare(password, user.password);

                if (equal) {
                    req.session.userId = user._id;
                    res.redirect('/dashboard');
                } else {
                    return res.render('landing/index', { error: 'Email and/or Password is incorrect.' });
                }
            
            } catch (err) {
                console.error(err);
                res.status(500).render('error', { errorMessage: 'Email and/or Password is incorrect.' });
            }
    },

    getCheckEmail_Login: async function (req, res) {
        try {
            var email = req.query.email;
            const result = await User.findOne({ email: email }).lean();

            email = null;
            if (result) {
                email = result.email;
            }

            res.json({ email: email });
        } catch (err) {
            res.status(500).json({ email: null });
        }

    }
};

module.exports = loginController;