const User = require('../models/UserModel.js');
const Item = require('../models/ItemModel.js');
const ItemRequest = require('../models/ItemRequestModel.js');
const Review = require('../models/ReviewModel.js');
const Rental = require('../models/RentalModel.js');
const { displayName, avatar, timeAgo, formatDate, coverImage } = require('./viewHelpers.js');
const { getItemSort, getItemAvgRating, imageDataUri, escapeRegExp } = require('./marketplaceHelpers.js');

const marketplaceController = {

    /**
     * Renders the marketplace page with available listings.
     * GET /marketplace
     */
    getMarketplace: async function (req, res) {
        try {
            const user = await User.findById(req.userId);

            const filter = { status: 'Available' };

            if (req.query.category) {
                filter.category = req.query.category;
            }

            if (req.query.search) {
                const regex = new RegExp(escapeRegExp(req.query.search), 'i');
                filter.$or = [
                    { title: regex },
                    { description: regex }
                ];
            }

            if (req.query.location) {
                filter.location = req.query.location;
            }

            if (req.query.rent_type) {
                filter.listingType = req.query.rent_type;
            }

            var sort = 'undefined';

            if (req.query.price) {
                sort = req.query.price.toString();
            }

            const items = await Item.find(filter)
                .populate('owner')
                .sort(getItemSort(sort))
                .lean();

            const itemIds = items.map((item) => item._id);

            const reviewCounts = await Review.aggregate([
                { $match: { item: { $in: itemIds } } },
                { $group: { _id: '$item', count: { $sum: 1 } } }
            ]);

            const reviewCountByItem = new Map(
                reviewCounts.map((c) => [String(c._id), c.count])
            );

            const avgRating = await Review.aggregate([
                { $match: { item: { $in: itemIds } } },
                { $group: { _id: '$item', average: { $avg: '$rating' } } }
            ]);

            const avgRatingByItem = new Map(
                avgRating.map((a) => [String(a._id), a.average])
            );

            let mappedListings = items.map((item) => {
                let ownerId = null;
                if (item.owner) {
                    ownerId = String(item.owner._id || item.owner);
                }
                let avgRatingValue = 0;
                if (avgRatingByItem.get(String(item._id))) {
                    avgRatingValue = avgRatingByItem.get(String(item._id));
                }
                if (!avgRatingValue && avgRatingValue !== 0) {
                    avgRatingValue = 0;
                }
                let reviewCountValue = 0;
                if (reviewCountByItem.get(String(item._id))) {
                    reviewCountValue = reviewCountByItem.get(String(item._id));
                }
                return {
                    id: String(item._id),
                    title: item.title,
                    image: item.image,
                    location: item.location || '\u2014',
                    dailyRate: Number(item.dailyRate || 0).toLocaleString('en-PH'),
                    listingType: item.listingType,
                    category: item.category,
                    ownerName: displayName(item.owner),
                    ownerId: ownerId,
                    verified: Boolean(item.owner
                        && item.owner.verificationDetails
                        && item.owner.verificationDetails.status === 'verified'),
                    avgRating: Math.round((getItemAvgRating(avgRatingValue) + Number.EPSILON) * 100) / 100,
                    avgRatingStars: [1, 2, 3, 4, 5].map((n) => ({
                        full: avgRatingValue >= n,
                        half: avgRatingValue >= n - 0.5 && avgRatingValue < n,
                        empty: avgRatingValue < n - 0.5
                    })),
                    reviewCount: reviewCountValue
                };
            });

            if (req.query.rating) {
                const ratingMin = parseInt(req.query.rating, 10);
                console.log('Rating filter:', ratingMin);
                if (!isNaN(ratingMin) && ratingMin > 0) {
                    mappedListings = mappedListings.filter((item) => {
                        console.log('Item:', item.title, 'avgRating:', item.avgRating);
                        return item.avgRating >= ratingMin;
                    });
                }
            }

            res.render('marketplace/marketplace', {
                listings: mappedListings,
                searchQuery: req.query.search || ''
            });
        } catch (err) {
            console.error('getMarketplace:', err);
            res.status(500).render('error', { errorMessage: 'Error loading marketplace' });
        }
    },

    /**
     * Renders search dropdown for marketplace items.
     * GET /marketplace/search
     */
    getMarketplaceSearch: async function (req, res) {
        try {
            var que = req.query.search || '';
            var filter = { 
                status: 'Available' 
            };

            if (que !== '') {
                var regex = new RegExp(escapeRegExp(que), 'i');
                filter.$or = [
                    { title: regex },
                    { description: regex }
                ];
            }

            var listings = await Item.find(filter)
                .sort({ createdAt: -1 })
                .limit(8)
                .lean();

            var mappedListings = listings.map(function (item) {
                return Object.assign({}, item, { id: String(item._id) });
            });

            res.render('partials/search', {
                listings: mappedListings,
                searchQuery: que
            });
        } catch (err) {
            console.error('getMarketplaceSearch:', err);
            res.status(500).send('Error searching');
        }
    },

    /**
     * Renders the list-items form page.
     * GET /list-items
     */
    getListItems: function (req, res) {
        res.render('marketplace/list-items');
    },

    /**
     * Publishes a new listing.
     * POST /list-items
     */
    postListItem: async function (req, res) {
        try {
            const user = await User.findById(req.userId);

            const files = req.files && req.files.length ? req.files : (req.file ? [req.file] : []);

            // Store uploaded files as data URIs
            const images = files.map(function (file) {
                return imageDataUri(file);
            }).filter(function (uri) {
                return uri;
            });

            const item = new Item({
                owner: user._id,
                title: req.body.title,
                description: req.body.description,
                category: req.body.category,
                condition: req.body.condition,
                listingType: req.body.listingType,
                dailyRate: Number(req.body.dailyRate),
                tbbPrice: Number(req.body.tbbPrice) || 0,
                deposit: Number(req.body.deposit) || 0,
                minDays: Number(req.body.minDays) || 1,
                maxDays: Number(req.body.maxDays) || 30,
                location: req.body.location,
                rules: req.body.rules || '',
                image: (function () {
                    if (images.length) {
                        return images;
                    }
                    return ['/assets/images/items/dji.jpg'];
                })()
            });

            await item.save();
            user.listedItems.push(item._id);
            await user.save();
            req.session.successMessage = 'Listing published successfully.';
            res.redirect('/dashboard');
        } catch (err) {
            console.error('postListItem:', err);
            res.status(500).render('error', { errorMessage: 'Error publishing listing' });
        }
    }
};

module.exports = marketplaceController;