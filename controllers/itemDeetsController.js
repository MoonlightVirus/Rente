const User = require('../models/UserModel.js');
const Item = require('../models/ItemModel.js');
const Review = require('../models/ReviewModel.js');
const Rental = require('../models/RentalModel.js');
const { displayName, avatar, timeAgo, formatDate } = require('./viewHelpers.js');
const { dateInputValue } = require('./marketplaceHelpers.js');
const { recalculateListerScore } = require('./ratingHelpers.js');

const itemDeetsController = {
 
    /**
     * Renders item details page.
     * GET /item-details/:id
     */
    getItemDetails: async function (req, res) {
        try {
            const byId = Boolean(req.params.id);
            let query = Item.findOne(byId ? { _id: req.params.id } : { status: 'Available' })
                .populate('owner')
                .lean();

            if (!byId) {
                query = query.sort({ createdAt: -1 });
            }

            const item = await query;

            if (!item) {
                return res.status(404).send('Item not found. <a href="/marketplace">Back to marketplace</a>');
            }

            const user = await User.findById(req.userId);

            const owner = item.owner;

            const reviewDocs = await Review.find({ item: item._id })
                .populate('reviewer')
                .sort({ createdAt: -1 })
                .lean();

            const reviewCount = reviewDocs.length;
            const avgRating = reviewDocs.reduce((sum, r) => sum + (r.rating || 0), 0) / reviewCount;

            const reviews = reviewDocs.map((r) => {
                let reviewerName = 'Account Deleted';
                if (r.reviewer) {
                    reviewerName = displayName(r.reviewer);
                }

                return {
                    reviewerName: reviewerName,
                    verified: Boolean(r.reviewer
                        && r.reviewer.verificationDetails
                        && r.reviewer.verificationDetails.status === 'verified'),
                    timeAgo: timeAgo(r.createdAt),
                    reviewText: r.reviewText,
                    stars: [1, 2, 3, 4, 5].map((n) => ({ filled: n <= r.rating }))
                };
            });

            let canReview = false;

            if (user) {
                const existingReview = await Review.findOne({
                    item: item._id,
                    reviewer: user._id
                }).lean();

                if (!existingReview) {
                    const completedRental = await Rental.findOne({
                        item: item._id,
                        renter: user._id,
                        status: 'completed'
                    }).lean();

                    canReview = Boolean(completedRental);
                } 
            }

            let avgRatingValue = 0;
            if (avgRating) {
                avgRatingValue = avgRating.toFixed(2);
            }

            let ownerIdValue = null;
            if (owner) {
                ownerIdValue = String(owner._id);
            }

            let ownerUsername = '';
            if (owner && owner.username) {
                ownerUsername = owner.username;
            }

            let ownerReviewCount = 0;
            if (owner) {
                ownerReviewCount = owner.reviewCount || 0;
            }

            let currentUserVerified = false;
            if (user && user.verificationDetails && user.verificationDetails.status === 'verified') {
                currentUserVerified = true;
            }

            let ownerVerified = false;
            if (owner && owner.verificationDetails && owner.verificationDetails.status === 'verified') {
                ownerVerified = true;
            }

            let itemOwnerId = item.owner && item.owner._id ? item.owner._id : item.owner;
            let isOwner = false;
            if (String(itemOwnerId) === String(req.userId)) {
                isOwner = true;
            }

            const rentError = req.session.rentError || null;
            delete req.session.rentError;

            res.render('marketplace/item-details', {
                rentError: rentError,
                item: {
                    id: String(item._id),
                    title: item.title,
                    description: item.description || 'No description provided.',
                    image: item.image,
                    category: item.category,
                    condition: item.condition,
                    listingType: item.listingType,
                    isTryBeforeBuy: item.listingType === 'Try-Before-Buy',
                    location: item.location || '\u2014',
                    rules: item.rules || '',
                    dailyRate: Number(item.dailyRate || 0).toLocaleString('en-PH'),
                    tbbPrice: Number(item.tbbPrice || 0).toLocaleString('en-PH'),
                    deposit: Number(item.deposit || 0).toLocaleString('en-PH'),
                    minDays: item.minDays || 1,
                    maxDays: item.maxDays || 30,
                    listedOn: formatDate(item.createdAt),
                    startDate: dateInputValue(0),
                    returnDate: dateInputValue(1),
                    avgRatingStars: [1, 2, 3, 4, 5].map((n) => ({
                        full: avgRating >= n,
                        half: avgRating >= n - 0.5 && avgRating < n,
                        empty: avgRating < n - 0.5
                    })),
                    averageRating: avgRatingValue,
                    reviewCount: reviewCount
                },
                lister: {
                    id: ownerIdValue,
                    name: displayName(owner),
                    username: ownerUsername,
                    avatar: avatar(owner),
                    verified: ownerVerified,
                    reviewCount: ownerReviewCount
                },
                currentUser: {
                    name: displayName(user),
                    verified: currentUserVerified
                },
                isOwner: isOwner,
                reviews: reviews,
                canReview: canReview
            });
        } catch (err) {
            if (err && err.name === 'CastError') {
                return res.status(404).send('Item not found. <a href="/marketplace">Back to marketplace</a>');
            }
            console.error('getItemDetails:', err);
            res.status(500).render('error', { errorMessage: 'Error loading item details' });
        }
    },

    /**
     * Redirects to item details reviews anchor.
     * GET /item-details-reviews/:id
     */
    getItemDetailsReviews: async function (req, res) {
        res.redirect('/item-details/' + req.params.id + '#reviews');
    },

    /**
     * Submits a review for an item.
     * POST /item-details-reviews/:id
     */
    postItemReview: async function (req, res) {
        try {
            const user = await User.findById(req.userId);

            const item = await Item.findById(req.params.id);
            if (!item) {
                return res.status(404).send('Item not found');
            }

            const rating = Number(req.body.rating);
            if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
                return res.status(400).send('Invalid rating');
            }

            const existingReview = await Review.findOne({ item: item._id, reviewer: user._id }).lean();
            if (existingReview) {
                if (req.headers['x-requested-with'] === 'XMLHttpRequest') { return res.status(403).json({ success: false, message: 'Already reviewed' }); }
                return res.redirect('/item-details/' + item._id + '#reviews');
            }

            const completedRental = await Rental.findOne({ item: item._id, renter: user._id, status: 'completed' }).lean();
            if (!completedRental) {
                if (req.headers['x-requested-with'] === 'XMLHttpRequest') { return res.status(403).json({ success: false, message: 'Rental not completed' }); }
                return res.redirect('/item-details/' + item._id + '#reviews');
            }

            await Review.create({
                item: item._id,
                reviewer: user._id,
                reviewText: req.body.reviewText,
                rating: rating
            });
            await recalculateListerScore(item.owner);
            req.session.successMessage = 'Review posted successfully.';
            if (req.headers['x-requested-with'] === 'XMLHttpRequest') { 
                res.json({ success: true }); 
            } else { 
                res.redirect('/item-details/' + item._id + '#reviews'); 
            }
        } catch (err) {
            console.error('postItemReview:', err);
            res.status(500).render('error', { errorMessage: 'Error publishing review' });
        }
    },

    /**
     * Redirects to item details rental terms anchor.
     * GET /item-details-rentalterms/:id
     */
    getItemDetailsRentalTerms: async function (req, res) {
        res.redirect('/item-details/' + req.params.id + '#rentalterms');
    }
};

module.exports = itemDeetsController;