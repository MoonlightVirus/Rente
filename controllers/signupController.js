const User = require(`../models/UserModel.js`);

const signupController = {
    getSignUp: function (req, res) {
        res.render('landing/sign-up');
    },

    registerUser: async function (req, res) {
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
            res.redirect(`/login`);
        } catch (err) {
            console.error(err);
            res.status(500).send(`Error registering user`);
        }
    },

    loginUser: async function (req, res) {
        try {
            const user = await User.findOne({ email: req.body.email });

            if (!user || user.password !== req.body.password) {
                return res.render(`landing/index`, { error: `Invalid email or password. Please try again.` });
            }

            req.session.userId = user._id;
            res.redirect(`/dashboard`);
        } catch (err) {
            console.error(err);
            res.status(500).send(`Error logging in`);
        }
    },

    logoutUser: function (req, res) {
        req.session.destroy(function () {
            res.redirect(`/login`);
        });
    }
};

module.exports = signupController;
