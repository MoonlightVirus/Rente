const User = require('../models/UserModel.js');
const Item = require('../models/ItemModel.js');
const ItemRequest = require('../models/ItemRequestModel.js');
const { displayName, avatar, timeAgo, formatDate } = require('./viewHelpers.js');
const { imageDataUri, toRequestCard, toRequestDetail, escapeRegExp } = require('./marketplaceHelpers.js');

const itemReqsController = {

    /**
     * Renders the item requests feed.
     * GET /item-requests
     */
    getItemRequests: async function (req, res) {
        try {
            const filter = { status: 'open' };

            if (req.query.category) {
                filter.category = req.query.category;
            }

            if (req.query.item_query) {
                const regex = new RegExp(escapeRegExp(req.query.item_query), 'i');
                filter.$or = [
                    { title: regex },
                    { description: regex }
                ];
            }
 
            const requests = await ItemRequest.find(filter)
                .populate('requester')
                .sort({ createdAt: -1 })
                .lean();

            res.render('marketplace/item-requests', {
                requests: requests.map(toRequestCard),
                selectedCategory: req.query.category || '',
                searchQuery: req.query.item_query || ''
            });
        } catch (err) {
            console.error('getItemRequests:', err);
            res.status(500).render('error', { errorMessage: 'Error loading item requests' });
        }
    },

    /**
     * Publishes a new item request post.
     * POST /item-requests
     */
    postItemRequest: async function (req, res) {
        try {
            const user = await User.findById(req.userId);

            let image = req.body.image || '';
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
            req.session.successMessage = 'Request posted successfully.';
            res.redirect('/item-requests');
        } catch (err) {
            console.error('postItemRequest:', err);
            res.status(500).render('error', { errorMessage: 'Error publishing request' });
        }
    },

    /**
     * Renders a single request post with its comments.
     * GET /item-requests/:id
     */
    getRequestPost: async function (req, res) {
        try {
            const request = await ItemRequest.findById(req.params.id)
                .populate('requester')
                .populate('comments.author')
                .lean();

            if (!request) {
                return res.status(404).send('Request not found');
            }

            const user = await User.findById(req.userId);

            let canClose = false;
            if (user && String(request.requester._id) === String(user._id)) {
                canClose = true;
            }

            let canEdit = false;
            if (user && String(request.requester._id) === String(user._id)) {
                canEdit = true;
            }

            res.render('marketplace/sample-expanded-post', {
                request: toRequestDetail(request),
                canClose: canClose,
                canEdit: canEdit,
                isClosed: request.status === 'closed'
            });
        } catch (err) {
            console.error('getRequestPost:', err);
            res.status(500).render('error', { errorMessage: 'Error loading request' });
        }
    },

    /**
     * Closes a request post (requester only).
     * POST /item-requests/:id/close
     */
    closeRequest: async function (req, res) {
        try {
            const user = await User.findById(req.userId);

            await ItemRequest.updateOne(
                { _id: req.params.id, requester: user._id },
                { status: 'closed' }
            );
            req.session.successMessage = 'Request closed successfully.';
            if (req.headers['x-requested-with']==='XMLHttpRequest') { 
                res.json({ success:true }); 
            } else { 
                res.redirect('/item-requests/' + req.params.id); 
            }
        } catch (err) {
            console.error('closeRequest:', err);
            res.status(500).render('error', { errorMessage: 'Error closing request' });
        }
    },

    /**
     * Renders the edit form for a request post (requester only).
     * GET /item-requests/:id/edit
     */
    getEditRequest: async function (req, res) {
        try {
            const request = await ItemRequest.findById(req.params.id)
                .populate('requester')
                .populate('comments.author')
                .lean();

            if (!request) {
                return res.status(404).send('Request not found');
            }

            const user = await User.findById(req.userId);

            if (String(request.requester._id) !== String(user._id)) {
                return res.redirect('/item-requests/' + req.params.id);
            }

            res.render('marketplace/sample-expanded-post', {
                request: toRequestDetail(request),
                canClose: true,
                canEdit: true,
                isClosed: request.status === 'closed',
                editMode: true
            });
        } catch (err) {
            console.error('getEditRequest:', err);
            res.status(500).render('error', { errorMessage: 'Error loading request' });
        }
    },

    /**
     * Updates a request post (requester only).
     * POST /item-requests/:id/edit
     */
    updateRequest: async function (req, res) {
        try {
            const request = await ItemRequest.findById(req.params.id);

            if (!request) {
                return res.status(404).send('Request not found');
            }

            const user = await User.findById(req.userId);

            if (String(request.requester) !== String(user._id)) {
                return res.redirect('/item-requests/' + req.params.id);
            }

            if (req.body.title) request.title = req.body.title;
            if (req.body.description !== undefined) request.description = req.body.description;
            if (req.body.category) request.category = req.body.category;

            if (req.file) {
                request.image = imageDataUri(req.file);
            }

            await request.save();
            req.session.successMessage = 'Request updated successfully.';
            res.redirect('/item-requests/' + req.params.id);
        } catch (err) {
            console.error('updateRequest:', err);
            res.status(500).render('error', { errorMessage: 'Error updating request' });
        }
    },

    /**
     * Posts a comment/offer on a request.
     * POST /item-requests/:id/comments
     */
    postRequestComment: async function (req, res) {
        try {
            const body = String(req.body.body || '').trim();
            const listingUrl = String(req.body.listingUrl || '').trim();
            const requestId = req.params.id;

            if (!body) {
                if (req.headers['x-requested-with'] === 'XMLHttpRequest') { 
                    return res.status(400).json({ success: false, message: 'Comment required' }); 
                }
                return res.redirect('/item-requests/' + requestId);
            }

            const user = await User.findById(req.userId);

            await ItemRequest.updateOne(
                { _id: requestId },
                { $push: { comments: { author: user._id, body: body, listingUrl: listingUrl } } }
            );
            req.session.successMessage = 'Comment posted successfully.';
            if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
                res.json({ success: true });
            } else {
                res.redirect('/item-requests/' + requestId);
            }
        } catch (err) {
            console.error('postRequestComment:', err);
            res.status(500).render('error', { errorMessage: 'Error posting comment' });
        }
    },

    /**
     * Renders a sample expanded post.
     * GET /sample-expanded-post
     */
    getSampleExpandedPost: async function (req, res) {
        try {
            const request = await ItemRequest.findOne({ status: 'open' })
                .populate('requester')
                .populate('comments.author')
                .sort({ createdAt: -1 })
                .lean();
            let detail = null;
            if (request) {
                detail = toRequestDetail(request);
            }
            res.render('marketplace/sample-expanded-post', {
                request: detail
            });
        } catch (err) {
            console.error('getSampleExpandedPost:', err);
            res.status(500).render('error', { errorMessage: 'Error loading request' });
        }
    }
};

module.exports = itemReqsController;