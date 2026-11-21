// Marketplace controller notes
// Listings live in `items` (models/ItemModel.js).
// Request posts live in `itemrequests` (models/ItemRequestModel.js)

const User = require(`../models/UserModel.js`);
const Item = require(`../models/ItemModel.js`);
const ItemRequest = require(`../models/ItemRequestModel.js`);
const Review = require(`../models/ReviewModel.js`);
const { displayName, avatar, timeAgo, formatDate } = require(`./viewHelpers.js`);

async function getCurrentUser(req) {
    if (req.session && req.session.userId) {
        return await User.findById(req.session.userId);
    }
    return null;
}

// helper function to return converted image bytes to data URI for storing it in mongodb
function imageDataUri(file) {
    if (!file || !file.buffer) {
        return ``;
    }
    return `data:` + file.mimetype + `;base64,` + file.buffer.toString(`base64`);
}

// Date inputs in YYYY-MM-DD, using the server's local date.
function dateInputValue(daysFromNow) {
    const date = new Date();
    date.setDate(date.getDate() + daysFromNow);
    const month = String(date.getMonth() + 1).padStart(2, `0`);
    const day = String(date.getDate()).padStart(2, `0`);
    return `${date.getFullYear()}-${month}-${day}`;
}

// Returns the badge label shown next to a commenter's name.
function getCommentBadge(author) {
    let badge = `Lister`;
    if (author
        && author.verificationDetails
        && author.verificationDetails.status === `verified`) {
        badge = `Verified Lister`;
    }
    return badge;
}

function toRequestCard(request) {
    return {
        id: String(request._id),
        posterName: displayName(request.requester),
        posterAvatar: avatar(request.requester),
        timeAgo: timeAgo(request.createdAt),
        title: request.title,
        description: request.description,
        image: request.image,
        category: request.category,
        offersCount: (request.comments || []).length
    };
}

function toRequestDetail(request) {
    return {
        ...toRequestCard(request),
        postedAt: timeAgo(request.createdAt),
        comments: (request.comments || []).map((comment) => ({
            authorName: displayName(comment.author),
            authorAvatar: avatar(comment.author),
            authorBadge: getCommentBadge(comment.author),
            timeAgo: timeAgo(comment.createdAt),
            body: comment.body,
            listingUrl: comment.listingUrl
        }))
    };
}

function getItemSort(sort) {
    if(sort === 'ascending'){
        return {dailyRate: 1}
    }
    else if(sort === 'descending'){
        return {dailyRate: -1}
    }
    
    return {createdAt: -1}
    
}

const marketplaceController = {
    getMarketplace: async function (req, res) {
        try {
            let user = null;
            
            if (req.session && req.session.userId) {
                user = await User.findById(req.session.userId);
            } else {
                user = null; 
            }
            
            if (!user) {
                return res.redirect('/login?error=Unauthorized Access! Please Login First!');
            }

            const filter = { status: `Available` };

            if (req.query.category) {
                filter.category = req.query.category;
            }

            if (req.query.search) {
                const regex = new RegExp(req.query.search, `i`);
                filter.$or = [
                    { title: regex },
                    { description: regex }
                ];
            }

            if(req.query.location){
                filter.location = req.query.location;
            }

            if(req.query.rent_type){
                filter.listingType = req.query.rent_type;
            }

            var sort = 'undefined';

            if(req.query.price){
                sort = req.query.price.toString();
            }

            const items = await Item.find(filter)
                .populate(`owner`)
                .sort(getItemSort(sort))
                .lean();

            const itemIds = items.map((item) => item._id);

            const reviewCounts = await Review.aggregate([
                { $match: { item: { $in: itemIds } } },
                { $group: { _id: `$item`, count: { $sum: 1 } } }
            ]);

            const reviewCountByItem = new Map(
                reviewCounts.map((c) => [String(c._id), c.count])
            );

            const avgRating = await Review.aggregate([
                { $match: { item: { $in: itemIds } } },
                { $group: { _id: `$item`, average: { $avg: '$rating' } } }
            ]);

            const avgRatingByItem = new Map(
                avgRating.map((a) => [String(a._id), a.average]),
            );

            res.render(`marketplace/marketplace`, {
                listings: items.map((item) => ({
                    id: String(item._id),
                    title: item.title,
                    image: item.image,
                    location: item.location || `—`,
                    dailyRate: Number(item.dailyRate || 0).toLocaleString(`en-PH`),
                    listingType: item.listingType,
                    category: item.category,
                    ownerName: displayName(item.owner),
                    ownerId: item.owner ? String(item.owner._id || item.owner) : null,
                    verified: Boolean(item.owner
                        && item.owner.verificationDetails
                        && item.owner.verificationDetails.status === `verified`),
                    avgRating: avgRatingByItem.get(String(item._id))?.toFixed(2),
                    avgRatingStars: [1, 2, 3, 4, 5].map((n) => ({
                                    full:  avgRatingByItem.get(String(item._id)) >= n,
                                    half:  avgRatingByItem.get(String(item._id)) >= n - 0.5 && avgRatingByItem.get(String(item._id)) < n,
                                    empty: avgRatingByItem.get(String(item._id)) < n - 0.5,
                                })),
                    reviewCount: reviewCountByItem.get(String(item._id)) || 0
                })),
                searchQuery: req.query.search || ``
            });
        } catch (err) {
            console.error(`getMarketplace:`, err);
            res.status(500).send(`Error loading marketplace`);
        }
    },

    // GET /item-requests - the post feed (supports ?category= and ?q=)
    getItemRequests: async function (req, res) {
        try {
            const filter = { status: `open` };

            if (req.query.category) {
                filter.category = req.query.category;
            }

            if (req.query.item_query) {
                const regex = new RegExp(req.query.item_query, `i`);
                filter.$or = [
                    { title: regex },
                    { description: regex }
                ];
            }

            const requests = await ItemRequest.find(filter)
                .populate(`requester`)
                .sort({ createdAt: -1 })
                .lean();

            res.render(`marketplace/item-requests`, {
                requests: requests.map(toRequestCard),
                selectedCategory: req.query.category || ``,
                searchQuery: req.query.item_query || ``
            });
        } catch (err) {
            console.error(`getItemRequests:`, err);
            res.status(500).send(`Error loading item requests`);
        }
    },

    // POST /item-requests - publish a request post
    postItemRequest: async function (req, res) {
        try {
            const user = await getCurrentUser(req);

            if (!user) {
                return res.redirect('/login?error=Unauthorized Access! Please Login First!');
            }

            let image = req.body.image || ``;
            if (req.file) {
                image = imageDataUri(req.file);
            }
            await ItemRequest.create({
                requester: user._id,
                title: req.body.title,
                description: req.body.description,
                category: req.body.category,
                image: image
            });

            res.redirect(`/item-requests`);
        } catch (err) {
            console.error(`postItemRequest:`, err);
            res.status(500).send(`Error publishing request`);
        }
    },

    // GET /item-requests/:id - one post with its offers/comments
    getRequestPost: async function (req, res) {
        try {
            const request = await ItemRequest.findById(req.params.id)
                .populate(`requester`)
                .populate(`comments.author`)
                .lean();

            if (!request) {
                return res.status(404).send(`Request not found`);
            }

            const user = await getCurrentUser(req);

            if (!user) {
                return res.redirect('/login?error=Unauthorized Access! Please Login First!');
            }

            res.render(`marketplace/sample-expanded-post`, {
                request: toRequestDetail(request),
                canClose: Boolean(user && String(request.requester._id) === String(user._id)),
                isClosed: request.status === `closed`
            });
        } catch (err) {
            console.error(`getRequestPost:`, err);
            res.status(500).send(`Error loading request`);
        }
    },

    // POST /item-requests/:id/close - close a request (requester only)
    closeRequest: async function (req, res) {
        try {
            const user = await getCurrentUser(req);
            if (!user) {
                return res.redirect('/login?error=Unauthorized Access! Please Login First!');
            }

            await ItemRequest.updateOne(
                { _id: req.params.id, requester: user._id },
                { status: `closed` }
            );

            res.redirect(`/item-requests/` + req.params.id);
        } catch (err) {
            console.error(`closeRequest:`, err);
            res.status(500).send(`Error closing request`);
        }
    },

    // POST /item-requests/:id/comments - leave an offer/comment
    postRequestComment: async function (req, res) {
        try {
            const body = String(req.body.body || ``).trim();
            const listingUrl = String(req.body.listingUrl || ``).trim();
            const requestId = req.params.id;

            if (!body) {
                return res.redirect(`/item-requests/` + requestId);
            }

            const user = await getCurrentUser(req);
            if (!user) {
                return res.redirect('/login?error=Unauthorized Access! Please Login First!');
            }

            await ItemRequest.updateOne(
                { _id: requestId },
                { $push: { comments: { author: user._id, body: body, listingUrl: listingUrl } } }
            );

            res.redirect(`/item-requests/` + requestId);
        } catch (err) {
            console.error(`postRequestComment:`, err);
            res.status(500).send(`Error posting comment`);
        }
    },

    getListItems: function (req, res) {
        res.render('marketplace/list-items');
    },

    // POST /list-items - saves the form in views/marketplace/list-items.hbs
    postListItem: async function (req, res) {
        try {
            const user = await getCurrentUser(req);

            if (!user) {
                return res.redirect('/login?error=Unauthorized Access! Please Login First!');
            }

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
                deposit: Number(req.body.deposit) || 0,
                minDays: Number(req.body.minDays) || 1,
                maxDays: Number(req.body.maxDays) || 30,
                location: req.body.location,
                rules: req.body.rules || ``,
                image: images.length ? images : [`/assets/images/items/dji.jpg`]
            });

            await item.save();
            user.listedItems.push(item._id);
            await user.save();

            res.redirect(`/dashboard`);
        } catch (err) {
            console.error(`postListItem:`, err);
            res.status(500).send(`Error publishing listing`);
        }
    },

    // GET /item-details/:id
    getItemDetails: async function (req, res) {
        try {
            const byId = Boolean(req.params.id);
            let query = Item.findOne(byId ? { _id: req.params.id } : { status: `Available` })
                .populate(`owner`)
                .lean();

            if (!byId) {
                query = query.sort({ createdAt: -1 });
            }

            const item = await query;

            if (!item) {
                return res.status(404).send(`Item not found. <a href="/marketplace">Back to marketplace</a>`);
            }

            const owner = item.owner;

            const reviewDocs = await Review.find({ item: item._id })
                .populate(`reviewer`)
                .sort({ createdAt: -1 })
                .lean();

            const reviewCount = reviewDocs.length;
            const avgRating = reviewDocs.reduce((sum, r) => sum + (r.rating || 0), 0) / reviewCount;
        
            res.render(`marketplace/item-details`, {
                item: {
                    id: String(item._id),
                    title: item.title,
                    description: item.description || `No description provided.`,
                    image: item.image,
                    category: item.category,
                    condition: item.condition,
                    listingType: item.listingType,
                    isTryBeforeBuy: item.listingType === `Try-Before-Buy`,
                    location: item.location || `—`,
                    rules: item.rules || ``,
                    dailyRate: Number(item.dailyRate || 0).toLocaleString(`en-PH`),
                    deposit: Number(item.deposit || 0).toLocaleString(`en-PH`),
                    minDays: item.minDays || 1,
                    maxDays: item.maxDays || 30,
                    listedOn: formatDate(item.createdAt),
                    startDate: dateInputValue(0),
                    returnDate: dateInputValue(1),
                    avgRatingStars: [1, 2, 3, 4, 5].map((n) => ({
                                    full:  avgRating >= n,
                                    half:  avgRating >= n - 0.5 && avgRating < n,
                                    empty: avgRating < n - 0.5,
                                })),
                    averageRating: avgRating ? avgRating.toFixed(2) : 0,
                    reviewCount: reviewCount
                },
                lister: {
                    id: owner ? String(owner._id): null,
                    name: displayName(owner),
                    username: owner && owner.username ? owner.username : ``,
                    avatar: avatar(owner),
                    verified: Boolean(owner
                        && owner.verificationDetails
                        && owner.verificationDetails.status === `verified`),
                    reviewCount: owner ? owner.reviewCount || 0 : 0
                }
            });
        } catch (err) {
            if (err && err.name === `CastError`) {
                return res.status(404).send(`Item not found. <a href="/marketplace">Back to marketplace</a>`);
            }
            console.error(`getItemDetails:`, err);
            res.status(500).send(`Error loading item details`);
        }
    },

    getSampleExpandedPost: async function (req, res) {
        try {
            const request = await ItemRequest.findOne({ status: `open` })
                .populate(`requester`)
                .populate(`comments.author`)
                .sort({ createdAt: -1 })
                .lean();
            let detail = null;
            if (request) {
                detail = toRequestDetail(request);
            }
            res.render(`marketplace/sample-expanded-post`, {
                request: detail
            });
        } catch (err) {
            console.error(`getSampleExpandedPost:`, err);
            res.status(500).send(`Error loading request`);
        }
    },

    getItemDetailsReviews: async function (req, res) {
        try {
            const byId = Boolean(req.params.id);
            let query = Item.findOne(byId ? { _id: req.params.id } : { status: `Available` })
                .populate(`owner`)
                .lean();

            if (!byId) {
                query = query.sort({ createdAt: -1 });
            }

            const item = await query;

            if (!item) {
                return res.status(404).send(`Item not found. <a href="/marketplace">Back to marketplace</a>`);
            }

            const owner = item.owner;
            const user = await getCurrentUser(req);

            const reviewDocs = await Review.find({ item: item._id })
                .populate(`reviewer`)
                .sort({ createdAt: -1 })
                .lean();

            const reviewCount = reviewDocs.length;
            const avgRating = reviewDocs.reduce((sum, r) => sum + (r.rating || 0), 0) / reviewCount;

            const reviews = reviewDocs.map((r) => ({
                reviewerName: displayName(r.reviewer),
                verified: Boolean(r.reviewer
                    && r.reviewer.verificationDetails
                    && r.reviewer.verificationDetails.status === `verified`),
                timeAgo: timeAgo(r.createdAt),
                reviewText: r.reviewText,
                stars: [1, 2, 3, 4, 5].map((n) => ({ filled: n <= r.rating }))
            }));

            res.render(`marketplace/item-details-reviews`, {
                item: {
                    id: String(item._id),
                    title: item.title,
                    description: item.description || `No description provided.`,
                    image: item.image,
                    category: item.category,
                    condition: item.condition,
                    listingType: item.listingType,
                    isTryBeforeBuy: item.listingType === `Try-Before-Buy`,
                    location: item.location || `—`,
                    rules: item.rules || ``,
                    dailyRate: Number(item.dailyRate || 0).toLocaleString(`en-PH`),
                    deposit: Number(item.deposit || 0).toLocaleString(`en-PH`),
                    minDays: item.minDays || 1,
                    maxDays: item.maxDays || 30,
                    listedOn: formatDate(item.createdAt),
                    startDate: dateInputValue(0),
                    returnDate: dateInputValue(1),
                    avgRatingStars: [1, 2, 3, 4, 5].map((n) => ({
                                    full:  avgRating >= n,
                                    half:  avgRating >= n - 0.5 && avgRating < n,
                                    empty: avgRating < n - 0.5,
                                })),
                    averageRating: avgRating ? avgRating.toFixed(2) : 0,
                    reviewCount: reviewCount
                },
                lister: {
                    id: owner ? String(owner._id) : null,
                    name: displayName(owner),
                    username: owner && owner.username ? owner.username : ``,
                    avatar: avatar(owner),
                    verified: Boolean(owner
                        && owner.verificationDetails
                        && owner.verificationDetails.status === `verified`),
                    reviewCount: owner ? owner.reviewCount || 0 : 0
                },
                currentUser: {
                    name: displayName(user),
                    verified: Boolean(user
                        && user.verificationDetails
                        && user.verificationDetails.status === `verified`)
                },
                reviews: reviews
            });
        } catch (err) {
            if (err && err.name === `CastError`) {
                return res.status(404).send(`Item not found. <a href="/marketplace">Back to marketplace</a>`);
            }
            console.error(`getItemDetailsReviews:`, err);
            res.status(500).send(`Error loading item reviews`);
        }
    },

    postItemReview: async function (req, res) {
        try {
            const user = await getCurrentUser(req);
            if (!user) {
                return res.redirect('/login?error=Unauthorized Access! Please Login First!');
            }

            const item = await Item.findById(req.params.id);
            if (!item) {
                return res.status(404).send(`Item not found`);
            }

            const rating = Number(req.body.rating);
            if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
                return res.status(400).send(`Invalid rating`);
            }

            await Review.create({
                item: item._id,
                reviewer: user._id,
                reviewText: req.body.reviewText,
                rating: rating
            });

            res.redirect(`/item-details-reviews/${item._id}`);
        } catch (err) {
            console.error(`postItemReview:`, err);
            res.status(500).send(`Error publishing review`);
        }
    },

    getItemDetailsRentalTerms: async function (req, res) {
        try {
            const byId = Boolean(req.params.id);
            let query = Item.findOne(byId ? { _id: req.params.id } : { status: `active` })
                .populate(`owner`)
                .lean();

            if (!byId) {
                query = query.sort({ createdAt: -1 });
            }

            const item = await query;

            if (!item) {
                return res.status(404).send(`Item not found. <a href="/marketplace">Back to marketplace</a>`);
            }

            const owner = item.owner;

            const reviewDocs = await Review.find({ item: item._id })
                .populate(`reviewer`)
                .sort({ createdAt: -1 })
                .lean();

            const reviewCount = reviewDocs.length;
            const avgRating = reviewDocs.reduce((sum, r) => sum + (r.rating || 0), 0) / reviewCount;

            res.render(`marketplace/item-details-rentalterms`, {
                item: {
                    id: String(item._id),
                    title: item.title,
                    description: item.description || `No description provided.`,
                    image: item.image,
                    category: item.category,
                    condition: item.condition,
                    listingType: item.listingType,
                    isTryBeforeBuy: item.listingType === `Try-Before-Buy`,
                    location: item.location || `—`,
                    rules: item.rules || ``,
                    dailyRate: Number(item.dailyRate || 0).toLocaleString(`en-PH`),
                    deposit: Number(item.deposit || 0).toLocaleString(`en-PH`),
                    minDays: item.minDays || 1,
                    maxDays: item.maxDays || 30,
                    listedOn: formatDate(item.createdAt),
                    startDate: dateInputValue(0),
                    returnDate: dateInputValue(1),
                    avgRatingStars: [1, 2, 3, 4, 5].map((n) => ({
                                    full:  avgRating >= n,
                                    half:  avgRating >= n - 0.5 && avgRating < n,
                                    empty: avgRating < n - 0.5,
                                })),
                    averageRating: avgRating ? avgRating.toFixed(2) : 0,
                    reviewCount: reviewCount
                },
                lister: {
                    name: displayName(owner),
                    username: owner && owner.username ? owner.username : ``,
                    avatar: avatar(owner),
                    verified: Boolean(owner
                        && owner.verificationDetails
                        && owner.verificationDetails.status === `verified`),
                    reviewCount: owner ? owner.reviewCount || 0 : 0
                }
            });
        } catch (err) {
            if (err && err.name === `CastError`) {
                return res.status(404).send(`Item not found. <a href="/marketplace">Back to marketplace</a>`);
            }
            console.error(`getItemDetails:`, err);
            res.status(500).send(`Error loading item details`);
        }
    }
};

module.exports = marketplaceController;