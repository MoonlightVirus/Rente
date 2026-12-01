const User = require('../models/UserModel.js');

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
    postLogin: async function (req, res) {                                  // ERINNNNNNNNNNNNNNNNN EDIT THIS FOR VALIDATION AND STUFF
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
};

module.exports = loginController;