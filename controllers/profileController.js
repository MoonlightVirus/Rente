const User = require(`../models/UserModel.js`);
const Item = require(`../models/ItemModel.js`);
const Rental = require(`../models/RentalModel.js`);
const Review = require("../models/ReviewModel.js");
const { coverImage } = require(`./viewHelpers.js`);

// helper function to return converted image bytes to data URI for mongodb
function imageDataUri(file) {
    if (!file || !file.buffer) {
        return ``;
    }
    return `data:` + file.mimetype + `;base64,` + file.buffer.toString(`base64`);
}

// helps to get user by session, id, or latest
async function getUser(req) {
    if (req && req.session && req.session.userId) {
        return await User.findById(req.session.userId);
    }
    if (req && req.params && req.params.id) {
        return await User.findById(req.params.id);
    }
    if (req && req.params && req.params.userId) {
        return await User.findById(req.params.userId);
    }
    return null;
}

function drawStars(score) {
    const starScore = Math.max(0, Math.min(5, Number(score) || 0));
    const full = Math.floor(starScore);
    const half = starScore - full >= 0.5;
    const stars = [];

    for (let i = 1; i <= 5; i++) {
        if (i <= full)
            stars.push({state: 'full'});
        else if (i === full + 1 && half)
            stars.push({state: 'half'});
        else 
            stars.push({state: 'empty'});
    }
    return stars;
}

const profileController = {
    getProfileEdit: async function (req, res) {
        const user = await getUser(req);
        if (!user) {
            return res.redirect('/login?error=Unauthorized Access! Please Login First!');
        }
        
        res.render(`profile/profile-edit`, {
             user: user,
             renterStars: drawStars(user.renterScore),
             listerStars: drawStars(user.listerScore)
        });
    },

    updateProfile: async function (req, res) {
        try {
            let user = null;

            if (req.session && req.session.userId) {
                user = await User.findById(req.session.userId);
            } else if (req.params && req.params.id) {
                user = await User.findById(req.params.id);
            } else {
                user = null;
            }

            if (!user) {
                return res.redirect('/login?error=Unauthorized Access! Please Login First!');
            }

            if (req.file) {
                user.profilePic = imageDataUri(req.file);
            }

            if (req.body.username) user.username = req.body.username;
            if (req.body.display) {
                const parts = req.body.display.trim().split(` `);
                user.firstName = parts[0] || user.firstName;
                user.lastName = parts.slice(1).join(` `) || user.lastName;
            }
            if (req.body.about !== undefined) user.bio = req.body.about;
            if (req.body.email && req.body.email !== user.email) user.email = req.body.email;
            if (req.body.phone && req.body.phone !== user.phoneNumber) user.phoneNumber = req.body.phone;

            user.location = user.location || {};
            if (req.body.country) user.location.country = req.body.country;
            if (req.body.city) user.location.city = req.body.city;
            if (req.body.address) user.location.address = req.body.address;

            await user.save();
            res.redirect(`/profile/edit/${user._id}`);
        } catch (err) {
            console.error(err);
            res.status(500).send(`Error updating profile`);
        }
    },

    getProfileListings: async function (req, res) {
        const user = await getUser(req);

        if (!user) {
            return res.redirect('/login?error=Unauthorized Access! Please Login First!');
        }

        const filter = { owner: user._id };

        if (req.query.search) {
            const regex = new RegExp(req.query.search, `i`);
            filter.$or = [
                { title: regex },
                { description: regex }
            ];
        }

        const listings = user
            ? await Item.find(filter).sort({ createdAt: -1 }).lean()
            : [];

        // All rentals for this user's items, to show the latest rental state
        const allRentals = user
            ? await Rental.find({ lister: user._id })
                .populate(`renter`)
                .sort({ createdAt: -1 })
                .lean()
            : [];

        const latestRentalByItem = {};
        const returnedRentalByItem = {};
        allRentals.forEach(function (rental) {
            if (!rental.item) return;
            const key = String(rental.item);
            if (!latestRentalByItem[key]) {
                latestRentalByItem[key] = rental;
            }
            if ((rental.status === `returned` || rental.status === `completed`) && !rental.renterRating && !returnedRentalByItem[key]) {
                returnedRentalByItem[key] = rental;
            }
        });

        const listingsWithRental = listings.map(function (item) {
            const latest = latestRentalByItem[String(item._id)];
            const returned = returnedRentalByItem[String(item._id)];
            return Object.assign({}, item, {
                image: coverImage(item.image),
                rentalStatus: latest ? latest.status : null,
                returnedRentalId: returned ? returned._id : null,
                renterName: returned && returned.renter
                    ? returned.renter.firstName + ` ` + returned.renter.lastName
                    : null
            });
        });

        res.render(`profile/listings-profile`, {
            user: user,
            listings: listingsWithRental,
            renterStars: drawStars(user.renterScore),
            listerStars: drawStars(user.listerScore),
            listingsSearch: req.query.search || ``
        });
    },

    getProfileHistory: async function (req, res) {
        const user = await getUser(req);

        if (!user) {
            return res.redirect('/login?error=Unauthorized Access! Please Login First!');
        }

        const filter = { renter:  user._id};


        if (req.query.search) {
            const regex = new RegExp(req.query.search, `i`);
            const rentalItem = await Item.find({
                $or: [
                    { title: regex },
                    { description: regex }
                ]
            })
            .select(`_id`)
            .lean();

            filter.item = { $in: rentalItem.map((i) => i._id) };
        }
        
        const rentals = user
            ? await Rental.find(filter)
                .populate('item')
                .populate('lister')
                .sort({ createdAt: -1 })
                .lean()
            : [];
        const rentalsWithCover = rentals.map(function (rental) {
            if (!rental.item) return rental;
            return Object.assign({}, rental, {
                item: Object.assign({}, rental.item, {
                    image: coverImage(rental.item.image)
                })
            });
        });
        res.render(`profile/history-profile`, { 
            user: user, 
            rentals: rentalsWithCover,
            renterStars: drawStars(user.renterScore),
            listerStars: drawStars(user.listerScore),
            historySearch: req.query.search || ``
        });
    },

    getRateRenter: async function (req, res) {
        const user = await getUser(req);

        if (!user) {
            return res.redirect('/login?error=Unauthorized Access! Please Login First!');
        }

        const rental = await Rental.findById(req.params.id)
            .populate('renter')
            .populate('lister')
            .populate('item')
            .lean();

        if (!rental || String(rental.lister._id || rental.lister) !== String(user._id)) {
            return res.redirect(`/profile/listings`);
        }

        if (rental.renterRating) {
            return res.redirect(`/profile/listings`);
        }

        res.render(`profile/rate-renter`, { user: user, rental: rental });
    },

    submitRenterRating: async function (req, res) {
        try {
            const user = await getUser(req);

            if (!user) {
                return res.redirect('/login?error=Unauthorized Access! Please Login First!');
            }

            const rental = await Rental.findById(req.params.id);

            if (!rental || String(rental.lister) !== String(user._id)) {
                return res.redirect(`/profile/listings`);
            }

            if (rental.renterRating) {
                return res.redirect(`/profile/listings`);
            }

            const score = Number(req.body.score);
            if (score < 1 || score > 5) {
                return res.redirect(`/rentals/${req.params.id}/rate-renter`);
            }

            rental.renterRating = score;
            rental.renterReview = req.body.review || ``;
            await rental.save();

            // Updates renter's average score 
            const renter = await User.findById(rental.renter);
            if (renter) {
                renter.renterScore = score;
                renter.reviewCount = (renter.reviewCount || 0) + 1;
                await renter.save();
            }

            res.redirect(`/profile/listings`);
        } catch (err) {
            console.error(err);
            res.status(500).send(`Error saving rating`);
        }
    },

    getListerProfile: async function (req, res) {

        let userId = null;
        let user = null;

        if (req.params && req.params.id) {
            userId = req.params.id;
        } else {
            userId = null;
        }

        if (userId) {
            user = await User.findById(userId);
        } else {
            user = null;
        }

        if (!user) {
            return res.status(404).send('Lister not found');
        }

        const listings = await Item.find({ owner: user._id, status: { $in: ['active', 'Available'] } })
            .sort({ createdAt: -1 })
            .lean();

        res.render('profile/lister-profile', {
            user: user,
            listings: listings,
            renterStars: drawStars(user.renterScore),
            listerStars: drawStars(user.listerScore)
        });
    },

    getEditListing: async function (req, res) {
        const item = await Item.findById(req.params.id).lean();
        if (!item || String(item.owner) !== String(req.session.userId)) {
            return res.redirect('/profile/listings');
        }
        res.render('marketplace/edit-listing', { item: item });
    },

    updateListing: async function (req, res) {
        const item = await Item.findById(req.params.id);
        if (!item || String(item.owner) !== String(req.session.userId)) {
            return res.redirect('/profile/listings');
        }

        var itemTBBPrice = Number(req.body.tbbPrice);

        if(req.body.listingType === 'Rent Only'){
            itemTBBPrice = 0;
        }

        item.title = req.body.title;
        item.description = req.body.description;
        item.category = req.body.category;
        item.condition = req.body.condition;
        item.listingType = req.body.listingType;
        item.dailyRate = Number(req.body.dailyRate);
        item.tbbPrice = itemTBBPrice;
        item.deposit = Number(req.body.deposit) || 0;
        item.minDays = Number(req.body.minDays) || 1;
        item.maxDays = Number(req.body.maxDays) || 30;
        item.location = req.body.location;
        item.rules = req.body.rules || '';

        await item.save();
        res.redirect('/profile/listings');
    },

    deleteListing: async function (req, res) {
        const item = await Item.findById(req.params.id);
        if (!item || String(item.owner) !== String(req.session.userId)) {
            return res.redirect('/profile/listings');
        } 

        await Item.deleteOne({_id: item._id}); 

        await Review.deleteMany({item: item._id}); 

        await User.updateOne(
            {_id: req.session.userId},
            {$pull: {listedItems: item._id}}
        );

        res.redirect('/profile/listings');
    }

};

module.exports = profileController;
