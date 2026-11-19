// Item (listing) model (Mongoose)
//
// One document per item a user publishes from /list-items.
// The dashboard groups these by `owner`, and the marketplace shows every
// listing whose `status` is `available `.

const mongoose = require(`mongoose`);

const itemSchema = new mongoose.Schema({
    owner: {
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
    category: {
        type: String,
        trim: true,
        default: `Others`
    },
    condition: {
        type: String,
        enum: [`Brand New`, `Like New`, `Good`, `Fair`],
        default: `Good`
    },
    listingType: {
        type: String,
        enum: [`Rent Only`, `Try-Before-Buy`],
        default: `Rent Only`
    },
    dailyRate: {
        type: Number,
        required: true,
        min: 0
    },
    deposit: {
        type: Number,
        default: 0,
        min: 0
    },
    minDays: {
        type: Number,
        default: 1,
        min: 1
    },
    maxDays: {
        type: Number,
        default: 30,
        min: 1
    },
    location: {
        type: String,
        trim: true,
        default: ``
    },
    rules: {
        type: String,
        trim: true,
        default: ``
    },
    image: {
        type: [String],
        default: [`/assets/images/items/notfound.png`]
    },
    status: {
        type: String,
        enum: [`Available`, `Returned`, `Rented`],
        default: `Available`,
        index: true
    },
    rentalCount: {
        type: Number,
        default: 0,
        min: 0
    }
}, {
    timestamps: true
});

module.exports = mongoose.model(`Item`, itemSchema);
