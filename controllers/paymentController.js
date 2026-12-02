const Item = require('../models/ItemModel.js');
const Rental = require('../models/RentalModel.js');
const User = require('../models/UserModel.js');

// Any of these means the item is already committed to another rental.
const ACTIVE_RENTAL_STATUSES = ['approved', 'active', 'overdue', 'returned', 'not_returned'];

function dateInputValue(daysFromNow){
    const curDate = new Date();
    curDate.setDate(curDate.getDate() + daysFromNow); //get the current date, add days from now to it
    const month = String(curDate.getMonth()+1).padStart(2, '0'); //for some reason javascript uses 0 based months, also pad it if ever at the start with 0
    const day = String(curDate.getDate()).padStart(2, '0');
    return `${curDate.getFullYear()}-${month}-${day}`;
} //add the dates together from the current date now

function addDays(targetDate, days){
    const curDate = new Date(targetDate + 'T00:00:00');
    curDate.setDate(curDate.getDate()+days);

    const month = String(curDate.getMonth()+1).padStart(2, '0'); //for some reason javascript uses 0 based months, also pad it if ever at the start with 0
    const day = String(curDate.getDate()).padStart(2, '0');
    return `${curDate.getFullYear()}-${month}-${day}`;
}

function isValidRange(startDate, returnDate, item){
    const start = new Date(startDate + 'T00:00:00');
    const end = new Date(returnDate+'T00:00:00');
    const days = Math.ceil((end-start)/ 86400000); //subtracting two dates together returns milliseconds
    return start >= new Date(dateInputValue(0)+'T00:00:00')&& (days>= (item.minDays || 1 )) && (days <=(item.maxDays|| 31));
}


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
            let item = null;

            if (itemId) {
                item = await Item.findById(itemId)
                    .populate('owner')
                    .lean();
            }

            const checkout = req.session.checkout;
            const hasMatchingCheckout = checkout && String(checkout.itemId) === String(itemId);
            const minDate = dateInputValue(0);
            let startDate;
            let returnDate;

            if (item && hasMatchingCheckout) {
                startDate = req.session.checkout.startDate;
                returnDate = req.session.checkout.returnDate;
            } else {
                startDate = minDate;

                let minDays = 1;

                if (item && item.minDays) {
                    minDays = item.minDays;
                }

                returnDate = addDays(startDate, minDays);
            }
            let listerTemp = null;
            if (item) listerTemp = item.owner;
            res.render('payment/payment-page-options', {
                item,
                itemId,
                lister: listerTemp,
                isListerVerified: Boolean(
                    item && item.owner &&
                    item.owner.verificationDetails &&
                    item.owner.verificationDetails.status === 'verified'
                ),
                step: '1-2',
                minDate,
                startDate,
                returnDate
            });
        },
        function (err, req, res) {
            res.status(500).send('Error loading payment options');
        }
    ),

    postPaymentOptions: tryCatch(
        async function (req, res) {
            const itemId = req.params.itemId;
            const item = await Item.findById(itemId).lean();

            if (!item) return res.status(404).send('Item not found');

            const startDate = req.body.startDate || dateInputValue(0);
            const returnDate = req.body.returnDate || addDays(startDate, item.minDays || 1);

            if (!isValidRange(startDate, returnDate, item)) {
                return res.status(400).send('Invalid rental dates');
            }

            req.session.checkout = {
                itemId,
                startDate,
                returnDate,
                plan: req.body.plan || ''
            };

            res.redirect(303, `/payment/payment/${itemId}`);
        },
        function (err, req, res) {
            res.status(500).send('Error saving checkout details');
        }
    ),

    getPaymentPayment: tryCatch(
        async function (req, res) {
            const itemId = req.params.itemId;
            const checkout = req.session.checkout;

            if (!checkout || String(checkout.itemId) !== String(itemId)) {
                return res.redirect(`/payment/options/${itemId}`);
            }

            const item = await Item.findById(itemId).populate('owner').lean();
            if (!item) return res.status(404).send('Item not found');

            let listerAccounts = [];

            if (item.owner && item.owner.paymentAccountDetails) {
                listerAccounts = item.owner.paymentAccountDetails;
            }

            res.render('payment/payment-page-payment', {
                item,
                itemId,
                plan: checkout.plan,
                lister: item.owner,
                listerAccounts,
                isListerVerified: Boolean(
                    item.owner &&
                    item.owner.verificationDetails &&
                    item.owner.verificationDetails.status === 'verified'
                ),
                step: '2-2',
                startDate: checkout.startDate,
                returnDate: checkout.returnDate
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

            const itemId = req.params.itemId;
            const checkout = req.session.checkout;

            if (!checkout || String(checkout.itemId) !== String(itemId)) {
                return res.redirect(`/payment/options/${itemId}`);
            }

            const item = await Item.findById(itemId);
            if (!item) return res.status(404).send('Item not found');

            if (item.status !== 'Available') {
                return res.status(409).send('Item is no longer available');
            }

            const activeRental = await Rental.exists({
                item: item._id,
                status: { $in: ACTIVE_RENTAL_STATUSES }
            });
            if (activeRental) {
                return res.status(409).send('Item already has an active rental');
            }

            if (!isValidRange(checkout.startDate, checkout.returnDate, item)) {
                return res.status(400).send('Invalid rental dates');
            }

            const startDate = new Date(checkout.startDate + 'T00:00:00');
            const endDate = new Date(checkout.returnDate + 'T00:00:00');
            const rentalDays = Math.max(1, Math.ceil((endDate - startDate) / 86400000));
            const rentalFeeTemp = rentalDays * (item.dailyRate || 0) ;
            const totalFeeTemp = rentalFeeTemp+(item.deposit || 0);

            // Atomically claim the item so two concurrent payments cannot book it.
            const claimedItem = await Item.findOneAndUpdate(
                { _id: item._id, status: 'Available' },
                { $set: { status: 'Rented' } },
                { returnDocument: 'after', runValidators: true }
            );
            if (!claimedItem) {
                return res.status(409).send('Item is no longer available');
            }

            let newRental;
            try {
                newRental = await Rental.create({
                    item: item._id,
                    lister: item.owner,
                    renter: renterId,
                    startDate,
                    endDate,
                    dueDate: endDate,
                    rentalFee: rentalFeeTemp,
                    deposit: item.deposit || 0,
                    totalFee: totalFeeTemp, //added total fee
                    status: 'approved'
                });
            } catch (err) {
                // Compensation because standalone MongoDB has no cross-collection transaction.
                await Item.updateOne(
                    { _id: item._id, status: 'Rented' },
                    { $set: { status: 'Available' } },
                    { runValidators: true }
                );
                throw err;
            }

            await User.findByIdAndUpdate(renterId, {
                $push: { history: newRental._id }
            });

            delete req.session.checkout;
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