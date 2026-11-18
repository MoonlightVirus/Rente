const User = require(`../models/UserModel.js`);
const Item = require(`../models/ItemModel.js`);
const Rental = require(`../models/RentalModel.js`);

// helps to get user by session, id, or latest
async function getUser(req) {
    if (req.session && req.session.userId) {
        return await User.findById(req.session.userId);
    }
    if (req.params.id) {
        return await User.findById(req.params.id);
    }
    return await User.findOne().sort({ createdAt: -1 });
}

const profileController = {
    getProfileEdit: async function (req, res) {
        const user = await getUser(req);
        res.render(`profile/profile-edit`, { user: user });
    },

    updateProfile: async function (req, res) {
        try {
            const user = (req.session && req.session.userId)
                ? await User.findById(req.session.userId)
                : (req.params.id
                    ? await User.findById(req.params.id)
                    : await User.findOne().sort({ createdAt: -1 }));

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
            res.redirect(`/profile/edit/${user._id}`);
        } catch (err) {
            console.error(err);
            res.status(500).send(`Error updating profile`);
        }
    },

    getProfileListings: async function (req, res) {
        const user = await getUser(req);
        const listings = user
            ? await Item.find({ owner: user._id }).sort({ createdAt: -1 }).lean()
            : [];
        res.render(`profile/listings-profile`, { user: user, listings: listings });
    },

    getProfileHistory: async function (req, res) {
        const user = await getUser(req);
        const rentals = user
            ? await Rental.find({ renter: user._id })
                .populate('item')
                .populate('lister')
                .sort({ createdAt: -1 })
                .lean()
            : [];
        res.render(`profile/history-profile`, { user: user, rentals: rentals });
    }
};

module.exports = profileController;
