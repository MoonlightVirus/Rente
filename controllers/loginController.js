const User = require('../models/UserModel.js');

const { validationResult } = require('express-validator');

const loginController = {

    /**
     * Renders the login page.
     * GET /login
     */
    getLogin: function (req, res) {

        if(req.session && req.session.userId) {
            return res.redirect('/dashboard');
        }
        
        res.render('landing/index');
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
    
                res.render('landing/index', details);
            }
            else{

                try {
                    const user = await User.findOne({ email: req.body.email });

                    if (!user || user.password !== req.body.password) {
                        return res.render('landing/index', { error: 'Invalid email or password. Please try again.' });
                    }

                    req.session.userId = user._id;
                    res.redirect('/dashboard');
                } catch (err) {
                    console.error(err);
                    res.status(500).render('error', { errorMessage: 'Error logging in' });
                }

            }

    },

    getCheckEmail_Login: async function (req, res) {
    
        var email = req.query.email;

        var result = await User.findOne({email: email});
        res.send(result);
    }
};

module.exports = loginController;