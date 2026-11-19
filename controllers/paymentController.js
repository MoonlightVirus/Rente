const Item = require('../models/ItemModel.js');
const Rental = require('../models/RentalModel.js');
const User = require('../models/UserModel.js');

const tryCatch = function (tryFunc, catchFunc) {
    return async function (req, res, next) {
        try {
            await tryFunc(req, res, next);
        } catch (err) {
            console.error(err);
            if (catchFunc != null) {
                catchFunc(err, req, res, next);
            } else {
                res.status(500).send('Something went wrong');
            }
        }
    };
};

const paymentController = {
    getPaymentOptions: tryCatch(
        async function (req, res) {
            const itemId = req.params.itemId || req.query.itemId || '';
            const item = itemId
                ? await Item.findById(itemId).populate('owner').lean()
                : null;

            const isListerVerified = Boolean(
                item &&
                item.owner &&
                item.owner.verificationDetails &&
                item.owner.verificationDetails.status === 'verified'
            );

            res.render('payment/payment-page-options', {
                item,
                itemId,
                lister: item ? item.owner : null,
                isListerVerified,
                step: '1-2',
                date: {
                    start: req.query.startDate || '',
                    return: req.query.returnDate || ''
                }
            });
        },
        function (err, req, res) {
            res.status(500).send('Error loading payment options');
        }
    ),

    getPaymentPayment: tryCatch(
        async function (req, res) {
            const itemId = req.params.itemId || req.query.itemId || '';
            const plan = req.query.plan || 'monthly';

            const item = itemId
                ? await Item.findById(itemId).populate('owner').lean()
                : null;

            const listerAccounts = item && item.owner && item.owner.paymentAccountDetails
                ? item.owner.paymentAccountDetails
                : [];

            const isListerVerified = Boolean(
                item &&
                item.owner &&
                item.owner.verificationDetails &&
                item.owner.verificationDetails.status === 'verified'
            );

            res.render('payment/payment-page-payment', {
                item,
                itemId,
                plan,
                lister: item ? item.owner : null,
                listerAccounts,
                isListerVerified,
                step: '2-2'
            });
        },
        function (err, req, res) {
            res.status(500).send('Error loading payment page');
        }
    ),

    submitPaymentRequest: tryCatch(
        async function (req, res) {
            const renterId = req.session && req.session.userId;
            if (!renterId) return res.redirect('/login');

            const itemId = req.params.itemId || req.body.itemId;
            const item = await Item.findById(itemId);
            if (!item) return res.status(404).send('Item not found');

            const startDate = new Date();
            const endDate = req.body.returnDate
                ? new Date(req.body.returnDate)
                : new Date(Date.now() + (item.minDays || 1) * 24 * 60 * 60 * 1000);

            const msPerDay = 1000 * 60 * 60 * 24;
            const rentalDays = Math.max(1, Math.ceil((endDate - startDate) / msPerDay));
            const calculatedFee = rentalDays * (item.dailyRate || 0);

            const newRental = await Rental.create({
                item: item._id,
                lister: item.owner,
                renter: renterId,
                startDate,
                endDate,
                dueDate: endDate,
                rentalFee: Number(req.body.rentalFee) || calculatedFee,
                deposit: item.deposit || 0,
                status: 'pending'
            });

            await User.findByIdAndUpdate(renterId, {
                $push: { history: newRental._id }
            });

            res.redirect('/dashboard/renter');
        },
        function (err, req, res) {
            res.status(500).send('Error submitting payment request');
        }
    ),

    getPaymentTerms: function (req, res) {
        res.render('payment/payment-terms');
    }
};

module.exports = paymentController;