const mongoose = require(`mongoose`);

const reviewSchema = new mongoose.Schema({
    item: {
        type: mongoose.Schema.Types.ObjectId,
        ref: `Item`,
        required: true,
        index: true
    },
    reviewer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: `User`,
        required: true,
        index: true
    },
    reviewText: {
        type: String,
        trim: true,
        default: ``
    },
    rating: {
        type: mongoose.Schema.Types.Double,
        default: 0,
        min: 0,
        max: 5
    }
}, {
    timestamps: true
});

module.exports = mongoose.model(`Review`, reviewSchema);