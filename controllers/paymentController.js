const Item = require('../models/ItemModel.js');
const Rental = require('../models/RentalModel.js');
const User = require('../models/UserModel.js');
const { getRenterTier, exceedsBorrowLimit } = require('./tierHelpers.js');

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
    const days = Math.ceil((end-start)/ 86400000) + 1; //subtracting two dates together returns milliseconds
    return start >= new Date(dateInputValue(0)+'T00:00:00')&& (days>= (item.minDays || 1 )) && (days <=(item.maxDays|| 30));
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
    /**
     * Renders the payment options page.
     * GET /payment/options/:itemId
     */
    getPaymentOptions: tryCatch(
        async function (req, res) {
            const itemId = req.params.itemId;
            let item = null;

            if (itemId) {
                item = await Item.findById(itemId)
                    .populate('owner')
                    .lean();
            }

            const renterTemp = await User.findById(req.userId).lean();

            if (!renterTemp) {
                return res.status(404).send('Renter not found');
            }

            if(!item)
                return res.status(404).send('Item not found');

            const tier = await getRenterTier(req.userId);
            const minTotal = (item.minDays || 1) * (item.dailyRate || 0) + (item.deposit || 0);
            if (exceedsBorrowLimit(tier.borrowLimit, minTotal)) {
                let borrowLimitText = 'Unlimited';
                if (tier.borrowLimit !== Infinity) {
                    borrowLimitText = 'PHP ' + Number(tier.borrowLimit).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                }
                req.session.rentError = `This item exceeds your tier borrow limit (${borrowLimitText}).`;
                return res.redirect('/item-details/' + itemId);
            }

            const checkout = req.session.checkout;
            const hasMatchingCheckout = checkout && String(checkout.itemId) === String(itemId);
            const minDate = dateInputValue(0);
            let startDate;
            let returnDate;

            if (item && hasMatchingCheckout) {
                startDate = req.session.checkout.startDate;
                returnDate = req.session.checkout.returnDate;
            }  else {
            startDate = minDate;
            returnDate = addDays(startDate, (item.minDays || 1) - 1);
            }
            let listerTemp = null;

            listerTemp = item.owner;
            let itemTBBPrice = Number(item.tbbPrice) || 0;
            const is_tbb_available = item.listingType === `Try-Before-Buy` && itemTBBPrice > 0;
            
            
            res.render('payment/payment-page-options', {
                item,
                itemId,
                lister: listerTemp, //use this for the header file payment partial
                renter: renterTemp, //and this
                tbbPrice: itemTBBPrice,
                isTryBeforeBuyAvailable: is_tbb_available,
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

    /**
     * Saves checkout options and redirects to payment page.
     * POST /payment/options/:itemId
     */
    postPaymentOptions: tryCatch(
        async function (req, res) {
            const itemId = req.params.itemId;
            const item = await Item.findById(itemId).lean();

            if (!item) return res.status(404).send('Item not found');

            const startDate = req.body.startDate || dateInputValue(0);
            const returnDate = req.body.returnDate || addDays(startDate, (item.minDays || 1)-1);

            if (!isValidRange(startDate, returnDate, item)) {
                return res.status(400).send('Invalid rental dates');
            }

            const start = new Date(startDate + 'T00:00:00');
            const end = new Date(returnDate + 'T00:00:00');
            const rentalDays = Math.max(1, Math.ceil((end - start) / 86400000) + 1);
            const totalFee = rentalDays * (item.dailyRate || 0) + (item.deposit || 0);
            const tier = await getRenterTier(req.userId);
            if (exceedsBorrowLimit(tier.borrowLimit, totalFee)) {
                let borrowLimitText = 'Unlimited';
                if (tier.borrowLimit !== Infinity) {
                    borrowLimitText = 'PHP ' + Number(tier.borrowLimit).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                }
                req.session.rentError = `This rental exceeds your tier borrow limit (${borrowLimitText}).`;
                return res.redirect('/item-details/' + itemId);
            }

            const wantedTBB = req.body.tryBeforeBuy === `Try-Before-Buy`;

            if(wantedTBB && (item.listingType !== `Try-Before-Buy` || Number(item.tbbPrice) <= 0)){
                return res.status(400).send('Invalid rental type');
            }
            let tempPlan;
            if(wantedTBB){
                tempPlan = `Try-Before-Buy`;
            }else{
                tempPlan = `Rent Only`;
            }
            req.session.checkout = {
                itemId,
                startDate,
                returnDate,
                plan: tempPlan
            };

            res.redirect(303, `/payment/payment/${itemId}`); //redirects you to the final payment page after you submit the form
        },
        function (err, req, res) {
            res.status(500).send('Error saving checkout details');
        }
    ),
    /**
     * Returns pricing details for an item.
     * GET /payment/pricing/:itemId
     */
    getItemPricing: tryCatch(
        async function (req, res){
            const item = await Item.findById(req.params.itemId).lean(); //locate where the item is thru url params
            if(!item){
                return res.status(404).json(
                    {error: 'Error, item is not found'}
                )
            }

            res.json(
                {
                    dailyRate: item.dailyRate || 0,
                    deposit: item.deposit || 0,
                    minDays: item.minDays || 1,
                    maxDays: item.maxDays || 30
                }
            );
        },
        function(error, req, res){
            res.status(500).json(
                {error: 'Error, cannot load price'}
            )
        }
    ),
    /**
     * Renders the payment page.
     * GET /payment/payment/:itemId
     */
    getPaymentPayment: tryCatch(
        async function (req, res) {
            const itemId = req.params.itemId;
            const checkout = req.session.checkout;

            if (!checkout || String(checkout.itemId) !== String(itemId)) {
                return res.redirect(`/payment/options/${itemId}`);
            }

            const item = await Item.findById(itemId).populate('owner').lean();
            if (!item) return res.status(404).send('Item not found');

            const tier = await getRenterTier(req.userId);
            const minTotal = (item.minDays || 1) * (item.dailyRate || 0) + (item.deposit || 0);
            if (exceedsBorrowLimit(tier.borrowLimit, minTotal)) {
                let borrowLimitText = 'Unlimited';
                if (tier.borrowLimit !== Infinity) {
                    borrowLimitText = 'PHP ' + Number(tier.borrowLimit).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                }
                req.session.rentError = `This item exceeds your tier borrow limit (${borrowLimitText}).`;
                return res.redirect('/item-details/' + itemId);
            }

            let listerAccounts = [];

            if (item.owner && item.owner.paymentAccountDetails) {
                listerAccounts = item.owner.paymentAccountDetails;
            }
            const start = new Date(`${checkout.startDate}T00:00:00`);
            const end = new Date(`${checkout.returnDate}T00:00:00`);
            const rentalDays = Math.ceil((end - start) / 86400000) + 1;
            const renter= await User.findById(req.userId).lean();
                
            res.render('payment/payment-page-payment', {
                item,
                itemId,
                plan: checkout.plan,
                lister: item.owner,
                renter,
                rentalDays,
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

    /**
     * Submits a payment request and creates a rental.
     * POST /payment/payment/:itemId
     */
    submitPaymentRequest: tryCatch(
        async function (req, res) {
            const renterId = req.userId;
            const itemId = req.params.itemId;
            const checkout = req.session.checkout;

            if (!checkout || String(checkout.itemId) !== String(itemId)) {
                return res.redirect(`/payment/options/${itemId}`);
            }

            const item = await Item.findById(itemId);
            if (!item) return res.status(404).send('Item not found');

            if (String(item.owner) === String(renterId)) {
                return res.status(403).send('You cannot rent your own item');
            }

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
            const rawRentalDays = Math.ceil((endDate - startDate) / 86400000);
            const rentalDays = Math.max(1, rawRentalDays + 1);
            const rentalFeeTemp = rentalDays * (item.dailyRate || 0) ;
            const totalFeeTemp = rentalFeeTemp+(item.deposit || 0);

            const tier = await getRenterTier(req.userId);
            if (exceedsBorrowLimit(tier.borrowLimit, totalFeeTemp)) {
                let borrowLimitText = 'Unlimited';
                if (tier.borrowLimit !== Infinity) {
                    borrowLimitText = 'PHP ' + Number(tier.borrowLimit).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                }
                req.session.rentError = `This rental exceeds your tier borrow limit (${borrowLimitText}).`;
                return res.redirect('/item-details/' + item._id);
            }

            // Atomically claim the item so two concurrent payments cannot book it.
            const claimedItem = await Item.findOneAndUpdate(
                { _id: item._id, status: 'Available' },
                { $set: { status: 'Rented' } },
                { returnDocument: 'after', runValidators: true }
            );
            if (!claimedItem) {
                return res.status(409).send('Item is no longer available');
            }

            let tbbPriceTemp = 0;
            if (checkout.plan === `Try-Before-Buy` && Number(item.tbbPrice) > 0) {
                tbbPriceTemp = item.tbbPrice || 0;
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
                    status: 'approved',
                    listingType: checkout.plan || 'Rent Only',
                    tbbPrice: tbbPriceTemp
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
            req.session.successMessage = 'Payment was successful.';
            delete req.session.checkout;
            res.redirect('/dashboard/renter');
        },
        function (err, req, res) {
            res.status(500).send('Error submitting payment request');
        }
    ),

    /**
     * Renders the payment terms page.
     * GET /payment/terms
     */
    getPaymentTerms: function (req, res) {
        res.render('payment/payment-terms');
    }
};

module.exports = paymentController;