const User = require(`../models/UserModel.js`);

const profileController = {
    getProfileEdit: async function (req, res) {
        const user = await User.findOne().sort({ createdAt: -1 });
        res.render(`profile/profile-edit`, { user: user });
    },

    updateProfile: async function (req, res) {
        try {
            const user = await User.findOne().sort({ createdAt: -1 });

            if (!user) {
                return res.redirect(`/profile/edit`);
            }

            if (req.body.username) user.username = req.body.username;
            if (req.body.display) {
                const parts = req.body.display.trim().split(` `);
                user.firstName = parts[0] || user.firstName;
                user.lastName = parts.slice(1).join(` `) || user.lastName;
            }
            if (req.body.about !== undefined) user.bio = req.body.about;
            if (req.body.email) user.email = req.body.email;
            if (req.body.phone) user.phoneNumber = req.body.phone;

            user.location = user.location || {};
            if (req.body.country) user.location.country = req.body.country;
            if (req.body.city) user.location.city = req.body.city;
            if (req.body.address) user.location.address = req.body.address;

            await user.save();
            res.redirect(`/profile/edit`);
        } catch (err) {
            console.error(err);
            res.status(500).send(`Error updating profile`);
        }
    },

    getProfileListings: async function (req, res) {
        const user = await User.findOne().sort({ createdAt: -1 });
        res.render(`profile/listings-profile`, { user: user });
    },

    getProfileHistory: async function (req, res) {
        const user = await User.findOne().sort({ createdAt: -1 });
        res.render(`profile/history-profile`, { user: user });
    }
};

module.exports = profileController;
