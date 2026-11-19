const mongoose = require(`mongoose`);


const reviewSchema = new mongoose.Schema({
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
        type: Number,
        default: 0,
        min: 0,        
        max: 5
    }
}, {
    timestamps: true
});