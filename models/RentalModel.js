const mongoose = require('mongoose');

const rentalSchema = new mongoose.Schema({
    item: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Item',
        required: true,
        index: true
    },
    lister: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    renter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    startDate: {
        type: Date,
        required: true
    },
    endDate: {
        type: Date,
        required: true
    },
    dueDate: {
        type: Date,
        required: true
    },
    rentalFee: {
        type: Number,
        required: true,
        min: 0
    },
    deposit: {
        type: Number,
        default: 0,
        min: 0
    },
    totalFee: {
        type: Number,
        default: 0,
        min: 0
    },
    status: {
        type: String,
        enum: [`approved`, `active`, `overdue`, `returned`, `completed`, `not_returned`],
        default: `approved`,
        index: true
    },
    item_condition: {
        type: String,
        enum: [`damaged`, `not_damaged`]
    },
    returnedOnTime: {
        type: Boolean,
        default: null
    },
    depositRefunded: {
        type: Boolean,
        default: null
    },
    renterRating: {
        type: Number,
        min: 1,
        max: 5
    },
    renterReview: {
        type: String,
        trim: true
    },
    listingType: {
        type: String,
        enum: ['Rent Only', 'Try-Before-Buy'],
        default: 'Rent Only',
        index: true
    },
    tbbPrice: {
        type: Number,
        min: 0,
        default: 0
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Rental', rentalSchema);
