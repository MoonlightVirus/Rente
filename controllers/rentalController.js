const Rental = require(`../models/RentalModel.js`);
const Item = require(`../models/ItemModel.js`);
const User = require(`../models/UserModel.js`);

const RETURNABLE_STATUSES = [`approved`, `active`, `overdue`];
const ITEM_CONDITIONS = [`damaged`, `not_damaged`];

const rentalController = {

    /**
     * Approves a rental request.
     * POST /rentals/:id/approve
     */
    approveRental: async function (req, res) {
        try {
            const user = await User.findById(req.userId);

            const rental = await Rental.findById(req.params.id);
            if (!rental || String(rental.lister) !== String(user._id)) {
                return res.status(403).send('Not allowed');
            }

            rental.status = 'approved';
            await rental.save();
            req.session.successMessage = 'Rental approved successfully.';
            await Item.updateOne({ _id: rental.item }, { status: 'Rented' }, { runValidators: true });
            
            res.redirect('/dashboard');
        } catch (err) {
            console.error(err);
            res.status(500).render('error', { errorMessage: 'Error approving rental' });
        }
    },

    /**
     * Marks a rental as returned.
     * POST /rentals/:id/mark-returned
     */
    markReturned: async function (req, res) {
        try {
            const user = await User.findById(req.userId);

            const rental = await Rental.findById(req.params.id);
            if (!rental||String(rental.lister) !== String(user._id)) {
                return res.status(403).send(`Not allowed`);
            }

            // Check if the rental is in a status that allows marking as returned
            if (!RETURNABLE_STATUSES.includes(rental.status)) {
                return res.status(409).send(`Rental is not awaiting return`);
            }

            rental.status = 'returned';
            await rental.save();
            req.session.successMessage = 'Rental marked as returned.';
            await Item.updateOne({ _id: rental.item }, { status: 'Returned' }, { runValidators: true });

            const itemCondition = req.body.item_condition;
            if (!ITEM_CONDITIONS.includes(itemCondition)) {
                return res.status(400).send(`Please select the item condition`);
            }

            rental.status = `returned`;
            rental.item_condition = itemCondition;
            if (rental.returnedOnTime == null) {
                const due = rental.dueDate ? new Date(rental.dueDate) : null;
                rental.returnedOnTime = due ? new Date() <= due : true;
            }
            await rental.save();
            await Item.updateOne({ _id: rental.item }, { status: `Returned` }, { runValidators: true });

            res.redirect(`/dashboard`);
        } catch (err) {
            console.error(err);
            res.status(500).send(`Error marking returned`);
        }
    },

    completeRental: async function (req, res) {
        try {
            const user = await User.findById(req.userId);

            const rental = await Rental.findById(req.params.id);
            if (!rental || String(rental.lister) !== String(user._id)) {
                return res.status(403).send(`Not allowed`);
            }

            if (rental.status !== `returned`) {
                return res.status(409).send(`Rental must be marked returned before completion`);
            }

            if (!ITEM_CONDITIONS.includes(rental.item_condition)) {
                return res.status(409).send(`Item condition has not been recorded`);
            }

            const depositChoice = req.body.deposit_refunded;
            if (depositChoice !== `true` && depositChoice !== `false`) {
                return res.status(400).send(`Please confirm the deposit refund decision`);
            }

            rental.status = `completed`;
            rental.depositRefunded = depositChoice === `true`;
            if (rental.returnedOnTime == null) {
                const due = rental.dueDate ? new Date(rental.dueDate) : null;
                rental.returnedOnTime = due ? new Date() <= due : true;
            }
            await rental.save();
            req.session.successMessage = 'Rental completed successfully.';
            await Item.updateOne({ _id: rental.item }, { status: 'Available' }, { runValidators: true });

            res.redirect(`/dashboard`);
        } catch (err) {
            console.error(err);
            res.status(500).send(`Error completing rental`);
        }
    }
};

module.exports = rentalController;
