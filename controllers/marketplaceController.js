// Marketplace controller
//
// Listings live in `items` (models/ItemModel.js).
// Request posts live in `itemrequests` (models/ItemRequestModel.js) and are
// text posts with comments/offers, not budget records.
//
// There is no session yet, so "the current user" is the most recently created
// user - the same shortcut dashboardController and profileController use.
// Swap it for `req.user` when login sessions exist.

const User = require(`../models/UserModel.js`);
const Item = require(`../models/ItemModel.js`);
const ItemRequest = require(`../models/ItemRequestModel.js`);
const { displayName, avatar, timeAgo } = require(`./viewHelpers.js`);

async function getCurrentUser(req) {
    if (req.session && req.session.userId) {
        return await User.findById(req.session.userId);
    }
    return await User.findOne().sort({ createdAt: -1 });
}

// Shape one request document for the feed card.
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
        offersCount: request.comments ? request.comments.length : 0
    };
}

// Same shape plus the comment thread for the expanded post.
function toRequestDetail(request) {
    return {
        ...toRequestCard(request),
        postedAt: timeAgo(request.createdAt),
        comments: (request.comments || []).map((comment) => ({
            authorName: displayName(comment.author),
            authorAvatar: avatar(comment.author),
            authorBadge: comment.author
                && comment.author.verificationDetails
                && comment.author.verificationDetails.status === `verified`
                ? `Verified Lister`
                : `Lister`,
            timeAgo: timeAgo(comment.createdAt),
            body: comment.body,
            listingUrl: comment.listingUrl
        }))
    };
}

const marketplaceController = {
    getMarketplace: async function (req, res) {
        try {
            const items = await Item.find({ status: `active` })
                .populate(`owner`)
                .sort({ createdAt: -1 })
                .lean();

            res.render(`marketplace/marketplace`, {
                listings: items.map((item) => ({
                    title: item.title,
                    image: item.image,
                    location: item.location || `—`,
                    dailyRate: Number(item.dailyRate || 0).toLocaleString(`en-PH`),
                    listingType: item.listingType,
                    category: item.category,
                    ownerName: displayName(item.owner),
                    verified: Boolean(item.owner
                        && item.owner.verificationDetails
                        && item.owner.verificationDetails.status === `verified`),
                    reviewCount: item.owner ? item.owner.reviewCount : 0
                }))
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

            if (req.query.q) {
                const regex = new RegExp(req.query.q, `i`);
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
                return res.redirect(`/signup`);
            }

            // Use uploaded file if present, otherwise fall back to image URL
            let image = req.body.image || ``;
            if (req.file) {
                image = `/uploads/` + req.file.filename;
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
                return res.redirect(`/signup`);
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
                return res.redirect(`/signup`);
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
                return res.redirect(`/signup`);
            }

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
                rules: req.body.rules || ``
            });

            await item.save();

            // Keep the reverse reference on the user in sync.
            user.listedItems.push(item._id);
            await user.save();

            res.redirect(`/dashboard`);
        } catch (err) {
            console.error(`postListItem:`, err);
            res.status(500).send(`Error publishing listing`);
        }
    },

    getItemDetails: function (req, res) {
        res.render('marketplace/item-details');

    },

    // Kept so old links still work: shows the newest open request.
    getSampleExpandedPost: async function (req, res) {
        try {
            const request = await ItemRequest.findOne({ status: `open` })
                .populate(`requester`)
                .populate(`comments.author`)
                .sort({ createdAt: -1 })
                .lean();

            res.render(`marketplace/sample-expanded-post`, {
                request: request ? toRequestDetail(request) : null
            });
        } catch (err) {
            console.error(`getSampleExpandedPost:`, err);
            res.status(500).send(`Error loading request`);
        }
    },

    getItemDetailsReviews: function (req, res) {
        res.render('marketplace/item-details-reviews');
    },
    getItemDetailsRentalTerms: function (req, res) {
        res.render('marketplace/item-details-rentalterms');
    }
};

module.exports = marketplaceController;
