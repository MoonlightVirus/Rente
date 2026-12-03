// User model (Mongoose)

const mongoose = require(`mongoose`);

const verificationSchema = new mongoose.Schema({
    status: {
        type: String,
        enum: [`unverified`, `pending`, `verified`, `rejected`],
        default: `unverified`
    },
    idType: {
        type: String
    },
    validIdUrl: {
        type: String
    },
    verifiedDate: {
        type: Date
    }
}, { _id: false });
const paymentAccountDetailsSchema = new mongoose.Schema({
    paymentMethod : {
        type: String,
        enum: ['Cash','Alibaba', 'GCash', 'PayMaya', 'BPI', 'BDO', 'Metrobank'],
        default: 'Cash'
    },
    accountName : String,
    accountNumber : {
        type: String,
        trim: true,
        minlength: 4,
        maxlength: 24
    }
})
const locationSchema = new mongoose.Schema({
    address: {
        type: String
    },
    city: {
        type: String
    },
    country: {
        type: String
    }
}, { _id: false });

const userSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: true,
        trim: true
    },
    lastName: {
        type: String,
        required: true,
        trim: true
    },
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    profilePic: {
        type: String,
        default: `/assets/images/profile-picture-placeholder.jpg`
    },
    profileBanner: {
        type: String,
        default: `/assets/images/profile-cover-placeholder.jpg`
    },
    bio: {
        type: String,
        maxlength: 500,
        default: "Hi! Welcome to my Page!"
    },
    renterScore: {
        type: mongoose.Schema.Types.Double,
        min: 0,
        max: 5,
        default: 0
    },
    renterRank: {
        type: Number,
        min: 1,
        max: 5,
        default: 1
    },
    listerScore: {
        type: mongoose.Schema.Types.Double,
        min: 0,
        max: 5,
        default: 0
    },
    verificationDetails: {
        type: verificationSchema,
        default: {}
    },
    listedItems: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: `Item`
    }],
    history: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: `Rental`
    }],
    paymentAccountDetails: [{
        type: paymentAccountDetailsSchema
    }],
    phoneNumber: {
        type: String
    },
    location: {
        type: locationSchema,
        default: {}
    },
    accountStatus: {
        type: String,
        enum: [`active`, `suspended`, `banned`],
        default: `active`
    },
    reviewCount: {
        type: Number,
        default: 0
    },
    listerReviewCount: {
        type: Number,
        default: 0
    }
}, {
    timestamps: { createdAt: true, updatedAt: false }
});




// DisplayName is a combination of firstName and lastName
userSchema.virtual(`displayName`).get(function () {
    return this.firstName + ` ` + this.lastName;
});

// Include virtuals when converting to JSON/Object
userSchema.set(`toJSON`, { virtuals: true });
userSchema.set(`toObject`, { virtuals: true });

module.exports = mongoose.model(`User`, userSchema);
