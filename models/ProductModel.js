// Listing model (Mongoose)

const mongoose = require(`mongoose`);

const pricingSchema = new mongoose.Schema({
    dailyRate: {
        type: Number,
        required: true,
        min: 0
    },
    securityDeposit: {
        type: Number,
        required: true,
        min: 0,
        default: 0
    },
    tryBeforeBuyPrice: {
        type: Number,
        min: 0,
        default: null
    },
    minDurationDays: {
        type: Number,
        required: true,
        min: 1,
        default: 1
    },
    maxDurationDays: {
        type: Number,
        required: true,
        min: 1
    }
}, { _id: false });

const rentalTermsSchema = new mongoose.Schema({
    inclusions: {
        type: String,
        trim: true
    },
    conditionNote: {
        type: String,
        trim: true
    },
    damageCompensation: {
        type: String,
        trim: true
    },
    lateReturnPolicy: {
        type: String,
        trim: true
    },
    generalRules: [{
        type: String,
        trim: true
    }],
    tryBeforeBuyInfo: [{
        type: String,
        trim: true
    }]
}, { _id: false });

const statsSchema = new mongoose.Schema({
    ratingAvg: {
        type: Number,
        min: 0,
        max: 5,
        default: 0
    },
    reviewCount: {
        type: Number,
        min: 0,
        default: 0
    },
    timesRented: {
        type: Number,
        min: 0,
        default: 0
    },
    earnings: {
        type: Number,
        min: 0,
        default: 0
    }
}, { _id: false });

const listingSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        match: [/^\d{9}$/, `Code must be a 9-digit string`]
    },
    listerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: `User`,
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    category: {
        type: String,
        required: true,
        trim: true
        // enum: [`Electronics`, `Cameras`, `Tools`, ...] // Add your categories here
    },
    condition: {
        type: String,
        enum: [`Brand New`, `Like New`, `Good`, `Fair`],
        required: true
    },
    description: {
        type: String,
        required: true,
        trim: true
    },
    photos: {
        type: [String],
        validate: {
            validator: function (arr) {
                return arr.length <= 5;
            },
            message: `A listing can have a maximum of 5 photos.`
        },
        default: []
    },
    listingType: {
        type: String,
        enum: [`rent-only`, `try-before-buy`],
        default: `rent-only`,
        required: true
    },
    pricing: {
        type: pricingSchema,
        required: true
    },
    pickupArea: {
        type: String,
        required: true,
        trim: true
    },
    pickupLocationText: {
        type: String,
        required: true,
        trim: true
    },
    listerRules: {
        type: String,
        trim: true
    },
    rentalTerms: {
        type: rentalTermsSchema,
        default: {}
    },
    status: {
        type: String,
        enum: [`active`, `paused`, `rented`, `removed`],
        default: `active`
    },
    stats: {
        type: statsSchema,
        default: {}
    }
}, {
    timestamps: true 
});

// Virtual for the cover photo (index 0 of photos)
listingSchema.virtual(`coverPhoto`).get(function () {
    return this.photos && this.photos.length > 0
        ? this.photos[0]
        : `/assets/images/listing-placeholder.jpg`;
});

// Include virtuals when converting to JSON/Object
listingSchema.set(`toJSON`, { virtuals: true });
listingSchema.set(`toObject`, { virtuals: true });

module.exports = mongoose.model(`Listing`, listingSchema);
