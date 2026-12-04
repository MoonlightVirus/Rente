const User = require('../models/UserModel.js');
const Item = require('../models/ItemModel.js');
const Rental = require('../models/RentalModel.js');
const Review = require('../models/ReviewModel.js');
const { imageDataUri, getUser, drawStars } = require('./profileHelpers.js');
const { coverImage } = require('./viewHelpers.js');
const { escapeRegExp } = require('./marketplaceHelpers.js');
const { recalculateListerScore } = require('./ratingHelpers.js');
const { validationResult } = require('express-validator');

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
            const errors = validationResult(req);

            if (!errors.isEmpty()) {
                const profileDetails = {
                    user: user,
                    renterStars: drawStars(user.renterScore),
                    listerStars: drawStars(user.listerScore),
                    formValues: {
                        username: req.body.username,
                        display: req.body.display,
                        email: req.body.email,
                        about: req.body.about
                    }
                };
                const errorList = errors.array();
                for (let i = 0; i < errorList.length; i++) {
                    profileDetails[errorList[i].path + 'Error'] = errorList[i].msg;
                }
                return res.status(400).render('profile/profile-edit', profileDetails);
            }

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
            if(req.body.isPaymentOptionSubmitted === 'true'){
                const allowedMethods = [
                    'Alibaba',
                    'GCash',
                    'PayMaya',
                    'BPI',
                    'BDO',
                    'Metrobank'
                ];

                let submittedAccounts = req.body.paymentAccountDetails;

                if(submittedAccounts === undefined){
                    submittedAccounts = [];
                }
                if(!Array.isArray(submittedAccounts)){
                    return res.status(400).send('Invalid payment account data.');
                }
                if(submittedAccounts.length>10){
                    return res.status(400).send('You can add up to 10 payment accounts.');
                }

                const validatedAccounts = [];

                for(const account of submittedAccounts){
                    if (
                        !account || 
                        typeof account.paymentMethod !== 'string' ||
                        typeof account.accountName !== 'string' ||
                        typeof account.accountNumber !== 'string'
                    ){
                        return res.status(400).send('Invalid payment account details');

                    
                    }
                    const paymentMethod = account.paymentMethod.trim();
                    const accountName = account.accountName.trim();
                    const accountNumber = account.accountNumber.trim();


                    if(!allowedMethods.includes(paymentMethod) || !accountName || accountNumber.length < 4 || accountNumber.length > 24){
                        return res.status(400).send('Invalid payment account details');

            
                    }

                    validatedAccounts.push(
                        {
                            paymentMethod: paymentMethod,
                            accountName: accountName,
                            accountNumber: accountNumber 
                        }
                    );


                }
                user.paymentAccountDetails = validatedAccounts
            }
            
            await user.save();
            req.session.successMessage = 'Profile updated successfully.';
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
            const regex = new RegExp(escapeRegExp(req.query.search), 'i');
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
                image: coverImage(item.image),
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
            const regex = new RegExp(escapeRegExp(req.query.search), 'i');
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
        const rentalsWithCover = rentals.map(function (rental) {
            if (!rental.item) return rental;
            return Object.assign({}, rental, {
                item: Object.assign({}, rental.item, {
                    image: coverImage(rental.item.image)
                })
            });
        });
        res.render('profile/history-profile', {
            user: user,
            rentals: rentalsWithCover,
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
        try {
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
        } catch (err) {
            console.error(err);
            res.status(500).render('error', { errorMessage: 'Error getting rate renter page' });
        }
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
            if (!Number.isInteger(score) || score < 1 || score > 5) {
                return res.status(400).send('Invalid score');
            }

            rental.renterRating = score;
            let reviewText = '';
            if (req.body.review) {
                reviewText = req.body.review;
            }
            rental.renterReview = reviewText;
            await rental.save();
            req.session.successMessage = 'Rating submitted successfully.';
            // Updates renter's average score
            const renter = await User.findById(rental.renter);
            if (renter) {
                const RentalswithRatings = await Rental.find({
                    renter: renter._id,
                    renterRating: { $gte: 1 }
                }).lean();

                const reviewCount = RentalswithRatings.length;

                let renterScore = 0;

                if (reviewCount > 0) {
                    let totalScore = 0;
                    for (let i = 0; i < RentalswithRatings.length; i++) {
                        totalScore += RentalswithRatings[i].renterRating;
                    }
                    renterScore = totalScore / reviewCount;
                    
                }

                renter.renterScore = renterScore;
                renter.reviewCount = reviewCount;     
                await renter.save();
            }

            if (req.headers['x-requested-with'] === 'XMLHttpRequest') { 
                res.json({ success: true }); 
            } else { 
                res.redirect('/profile/listings'); 
            }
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
        try {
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
                const regex = new RegExp(escapeRegExp(req.query.search), 'i');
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
        } catch (err) {
            console.error(err);
            res.status(404).render('error', { errorMessage: 'Error getting Lister Profile' });
        }
    },

    /**
     * Renders the edit listing form.
     * GET /profile/listings/:id/edit
     */
    getEditListing: async function (req, res) {
        try {
            const item = await Item.findById(req.params.id).lean();
            if (!item || String(item.owner) !== String(req.userId)) {
                return res.redirect('/profile/listings');
            }
            res.render('marketplace/edit-listing', { item: item });
        } catch (err) {
            console.error(err);
            res.status(404).render('error', { errorMessage: 'Error getting Edit Listing' });
        }
    },

    /**
     * Updates a listing.
     * POST /profile/listings/:id/edit
     */
    updateListing: async function (req, res) {
        try {
            const item = await Item.findById(req.params.id);
            if (!item || String(item.owner) !== String(req.userId)) {
                if (req.headers['x-requested-with'] === 'XMLHttpRequest') { 
                    return res.status(403).json({ success: false, message: 'Unauthorized' }); 
                }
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
            req.session.successMessage = 'Listing updated successfully.';
            if (req.headers['x-requested-with'] === 'XMLHttpRequest') { 
                res.json({ success: true, itemId: String(item._id) }); 
            } else { 
                res.redirect('/item-details/' + item._id); 
            }
        } catch (err) {
            console.error(err);
            res.status(500).render('error', { 
                errorMessage: 'Error updating Listing' 
            });
        }
    },

    /**
     * Deletes a listing.
     * POST /profile/listings/:id/delete
     */
    deleteListing: async function (req, res) {
        try {
            const item = await Item.findById(req.params.id);
            if (!item || String(item.owner) !== String(req.userId)) {
                return res.redirect('/profile/listings');
            }

            await Item.deleteOne({ _id: item._id });

            await Review.deleteMany({ item: item._id });
            await recalculateListerScore(item.owner);

            await User.updateOne(
                { _id: req.userId },
                { $pull: { listedItems: item._id } }
            );
            req.session.successMessage = 'Listing deleted successfully.';
            if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
                res.json({ success: true });
            } else {
                res.redirect('/profile/listings');
            }
        } catch (err) {
            console.error(err);
            res.status(500).render('error', { errorMessage: 'Error deleting Listing' });
        }
    },
    addPaymentAccount: async function (req, res) {
        try {
            const allowedMethods = ['Cash','Alibaba', 'GCash', 'PayMaya', 'BPI', 'BDO', 'Metrobank'];
            const user = await User.findById(req.userId);

            if (!user) {
                return res.status(404).send('User not found');
            }
            //const paymentMethod = req.body.paymentMethod;

            let paymentMethod='';
            let accountName='';
            let accountNumber='';

            if(typeof req.body.paymentMethod === 'string'){
                paymentMethod = req.body.paymentMethod.trim();
            }
            if(typeof req.body.accountName === 'string'){
                accountName = req.body.accountName.trim();
            }
            if(typeof req.body.accountNumber === 'string'){
                accountNumber = req.body.accountNumber.trim();
            }
            if (!allowedMethods.includes(paymentMethod) || !accountName || !accountNumber || accountNumber.length < 4 || accountNumber.length > 24) {
                return res.status(400).send('Invalid payment method or account details');
            }   
            if (user.paymentAccountDetails.length >= 10) {
                return res.status(400).send('Maximum number of payment accounts reached');
            }
            user.paymentAccountDetails.push({
                paymentMethod: paymentMethod,
                accountName: accountName,
                accountNumber: accountNumber
            });
            await user.save();
            req.session.successMessage = 'Payment account added successfully.';
            res.redirect('/profile/edit/' + user._id);
        } catch (err) {
            console.error(err);
            res.status(500).render('error', { errorMessage: 'Error adding payment account' });
        }
    },
    deletePaymentAccount: async function (req, res) {
        try {
            const user = await User.findById(req.userId);

            if (!user) {
                return res.status(404).send('User not found');
            }

            const account = user.paymentAccountDetails.id(req.params.paymentAccountID);

            if (!account) {
                return res.status(404).send('Payment account not found');
            }

            user.paymentAccountDetails.pull(account._id);
            await user.save();
            req.session.successMessage = 'Payment account deleted successfully.';
            res.redirect('/profile/edit/' + user._id);
        } catch (err) {
            console.error(err);
            res.status(500).render('error', { errorMessage: 'Error deleting payment account' });
        }
    // addPaymentAccount: async function (req, res) {
    //     try {
    //         const user = await User.findById(req.userId);
    }   
};

module.exports = profileController;