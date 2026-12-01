const User = require('../models/UserModel.js');
const Item = require('../models/ItemModel.js');
const Rental = require('../models/RentalModel.js');
const Review = require('../models/ReviewModel.js');
const { imageDataUri, getUser, drawStars } = require('./profileHelpers.js');

const profileController = {

    // ================================= USER PROFILE FUNCTIONS ================================= //

    /**
     * Renders the profile edit page.
     * GET /profile/edit/:id
     * GET /profile/edit
     * GET /profile
     */
    getProfileEdit: async function (req, res) {
        const user = await User.findById(req.userId);

        res.render('profile/profile-edit', {
            user: user,
            renterStars: drawStars(user.renterScore),
            listerStars: drawStars(user.listerScore)
        });
    },

    /**
     * Updates the user's profile.
     * POST /profile/edit/:id
     * POST /profile/edit
     */
    updateProfile: async function (req, res) {
        try {
            const user = await User.findById(req.userId);

            if (req.file) {
                user.profilePic = imageDataUri(req.file);
            }

            if (req.body.username) user.username = req.body.username;
            if (req.body.display) {
                const parts = req.body.display.trim().split(' ');
                if (parts[0]) {
                    user.firstName = parts[0];
                }
                const lastName = parts.slice(1).join(' ');
                if (lastName) {
                    user.lastName = lastName;
                }
            }
            if (req.body.about !== undefined) user.bio = req.body.about;
            if (req.body.email && req.body.email !== user.email) user.email = req.body.email;
            if (req.body.phone && req.body.phone !== user.phoneNumber) user.phoneNumber = req.body.phone;

            if (!user.location) {
                user.location = {};
            }
            if (req.body.country) user.location.country = req.body.country;
            if (req.body.city) user.location.city = req.body.city;
            if (req.body.address) user.location.address = req.body.address;

            await user.save();
            res.redirect('/profile/edit/' + user._id);
        } catch (err) {
            console.error(err);
            res.status(500).render('error', { errorMessage: 'Error updating profile' });
        }
    },

    /**
     * Renders the user's listings with rental status.
     * GET /profile/listings/:id
     * GET /profile/listings
     */
    getProfileListings: async function (req, res) {
        const user = await User.findById(req.userId);

        const filter = { owner: user._id };

        if (req.query.search) {
            const regex = new RegExp(req.query.search, 'i');
            filter.$or = [
                { title: regex },
                { description: regex }
            ];
        }

        let listings = [];
        if (user) {
            listings = await Item.find(filter).sort({ createdAt: -1 }).lean();
        }

        // All rentals for this user's items, to show the latest rental state
        let allRentals = [];
        if (user) {
            allRentals = await Rental.find({ lister: user._id })
                .populate('renter')
                .sort({ createdAt: -1 })
                .lean();
        }

        const latestRentalByItem = {};
        const returnedRentalByItem = {};
        allRentals.forEach(function (rental) {
            if (!rental.item) return;
            const key = String(rental.item);
            if (!latestRentalByItem[key]) {
                latestRentalByItem[key] = rental;
            }
            if ((rental.status === 'returned' || rental.status === 'completed') && !rental.renterRating && !returnedRentalByItem[key]) {
                returnedRentalByItem[key] = rental;
            }
        });

        const listingsWithRental = listings.map(function (item) {
            const latest = latestRentalByItem[String(item._id)];
            const returned = returnedRentalByItem[String(item._id)];
            let rentalStatus = null;
            if (latest) {
                rentalStatus = latest.status;
            }
            let returnedRentalId = null;
            if (returned) {
                returnedRentalId = returned._id;
            }
            let renterName = null;
            if (returned && returned.renter) {
                renterName = returned.renter.firstName + ' ' + returned.renter.lastName;
            }
            return Object.assign({}, item, {
                rentalStatus: rentalStatus,
                returnedRentalId: returnedRentalId,
                renterName: renterName
            });
        });

        res.render('profile/listings-profile', {
            user: user,
            listings: listingsWithRental,
            renterStars: drawStars(user.renterScore),
            listerStars: drawStars(user.listerScore),
            listingsSearch: req.query.search || ''
        });
    },

    /**
     * Renders the user's rental history.
     * GET /profile/history/:id
     * GET /profile/history
     */
    getProfileHistory: async function (req, res) {
        const user = await User.findById(req.userId);

        const filter = { renter: user._id };

        if (req.query.search) {
            const regex = new RegExp(req.query.search, 'i');
            const rentalItem = await Item.find({
                $or: [
                    { title: regex },
                    { description: regex }
                ]
            })
            .select('_id')
            .lean();

            filter.item = { $in: rentalItem.map((i) => i._id) };
        }

        let rentals = [];
        if (user) {
            rentals = await Rental.find(filter)
                .populate('item')
                .populate('lister')
                .sort({ createdAt: -1 })
                .lean();
        }
        res.render('profile/history-profile', {
            user: user,
            rentals: rentals,
            renterStars: drawStars(user.renterScore),
            listerStars: drawStars(user.listerScore),
            historySearch: req.query.search || ''
        });
    },

    /**
     * Renders the rate-renter page for a completed rental.
     * GET /rentals/:id/rate-renter
     */
    getRateRenter: async function (req, res) {
        const user = await User.findById(req.userId);

        const rental = await Rental.findById(req.params.id)
            .populate('renter')
            .populate('lister')
            .populate('item')
            .lean();

        if (!rental || String(rental.lister._id || rental.lister) !== String(user._id)) {
            return res.redirect('/profile/listings');
        }

        if (rental.renterRating) {
            return res.redirect('/profile/listings');
        }

        res.render('profile/rate-renter', { user: user, rental: rental });
    },

    /**
     * Submits a renter rating for a completed rental.
     * POST /rentals/:id/rate-renter
     */
    submitRenterRating: async function (req, res) {
        try {
            const user = await User.findById(req.userId);

            const rental = await Rental.findById(req.params.id);

            if (!rental || String(rental.lister) !== String(user._id)) {
                return res.redirect('/profile/listings');
            }

            if (rental.renterRating) {
                return res.redirect('/profile/listings');
            }

            const score = Number(req.body.score);
            if (score < 1 || score > 5) {
                return res.redirect('/rentals/' + req.params.id + '/rate-renter');
            }

            rental.renterRating = score;
            let reviewText = '';
            if (req.body.review) {
                reviewText = req.body.review;
            }
            rental.renterReview = reviewText;
            await rental.save();

            // Updates renter's average score
            const renter = await User.findById(rental.renter);
            if (renter) {
                renter.renterScore = score;
                let reviewCount = renter.reviewCount || 0;
                renter.reviewCount = reviewCount + 1;
                await renter.save();
            }

            res.redirect('/profile/listings');
        } catch (err) {
            console.error(err);
            res.status(500).render('error', { errorMessage: 'Error saving rating' });
        }
    },

    // ================================= LISTER PROFILE FUNCTIONS ================================= //

    /**
     * Renders a lister's public profile with their listings.
     * GET /lister/:id
     */
    getListerProfile: async function (req, res) {
        let userId = null;
        if (req.params && req.params.id) {
            userId = req.params.id;
        }

        let user = null;
        if (userId) {
            user = await User.findById(userId);
        }

        if (!user) {
            return res.status(404).send('Lister not found');
        }

        const filter = { owner: user._id, status: { $in: ['active', 'Available'] } };

        if (req.query.search) {
            const regex = new RegExp(req.query.search, 'i');
            filter.$or = [
                { title: regex },
                { description: regex }
            ];
        }

        const listings = await Item.find(filter)
            .sort({ createdAt: -1 })
            .lean();

        res.render('profile/lister-profile', {
            user: user,
            userFN: user.firstName,
            userLN: user.lastName,
            listings: listings,
            renterStars: drawStars(user.renterScore),
            listerStars: drawStars(user.listerScore),
            listingsSearch: req.query.search || ''
        });
    },

    /**
     * Renders the edit listing form.
     * GET /profile/listings/:id/edit
     */
    getEditListing: async function (req, res) {
        const item = await Item.findById(req.params.id).lean();
        if (!item || String(item.owner) !== String(req.userId)) {
            return res.redirect('/profile/listings');
        }
        res.render('marketplace/edit-listing', { item: item });
    },

    /**
     * Updates a listing.
     * POST /profile/listings/:id/edit
     */
    updateListing: async function (req, res) {
        const item = await Item.findById(req.params.id);
        if (!item || String(item.owner) !== String(req.userId)) {
            return res.redirect('/profile/listings');
        }

        var itemTBBPrice = Number(req.body.tbbPrice);

        if (req.body.listingType === 'Rent Only') {
            itemTBBPrice = 0;
        }

        item.title = req.body.title;
        item.description = req.body.description;
        item.category = req.body.category;
        item.condition = req.body.condition;
        item.listingType = req.body.listingType;
        item.dailyRate = Number(req.body.dailyRate);
        item.tbbPrice = itemTBBPrice;
        item.deposit = Number(req.body.deposit) || 0;
        item.minDays = Number(req.body.minDays) || 1;
        item.maxDays = Number(req.body.maxDays) || 30;
        item.location = req.body.location;
        item.rules = req.body.rules || '';

        await item.save();
        res.redirect('/item-details/' + item._id);
    },

    /**
     * Deletes a listing.
     * POST /profile/listings/:id/delete
     */
    deleteListing: async function (req, res) {
        const item = await Item.findById(req.params.id);
        if (!item || String(item.owner) !== String(req.userId)) {
            return res.redirect('/profile/listings');
        }

        await Item.deleteOne({ _id: item._id });

        await Review.deleteMany({ item: item._id });

        await User.updateOne(
            { _id: req.userId },
            { $pull: { listedItems: item._id } }
        );

        res.redirect('/profile/listings');
    }
};

module.exports = profileController;