const mongoose = require(`mongoose`);

const commentSchema = new mongoose.Schema({
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: `User`,
        required: true
    },
    body: {
        type: String,
        required: true,
        trim: true
    },
    // Optional link a lister can attach to their offer.
    listingUrl: {
        type: String,
        trim: true,
        default: ``
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const itemRequestSchema = new mongoose.Schema({
    requester: {
        type: mongoose.Schema.Types.ObjectId,
        ref: `User`,
        required: true,
        index: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        trim: true,
        default: ``
    },
    // The badge shown on the post. Same list as the category sidebar.
    category: {
        type: String,
        enum: [
            `Digital Devices`,
            `Power Tools`,
            `Lighting Equipment`,
            `Hair Care Tools`,
            `Childcare Items`,
            `Others`
        ],
        default: `Others`
    },
    // Optional attachment. Empty until file uploads are wired (no multer yet).
    image: {
        type: String,
        default: ``
    },
    status: {
        type: String,
        enum: [`open`, `closed`],
        default: `open`,
        index: true
    },
    comments: {
        type: [commentSchema],
        default: []
    }
}, {
    timestamps: true
});

module.exports = mongoose.model(`ItemRequest`, itemRequestSchema);
