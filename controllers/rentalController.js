const Rental = require(`../models/RentalModel.js`);
const Item = require(`../models/ItemModel.js`);
const User = require(`../models/UserModel.js`);

const RETURNABLE_STATUSES = [`approved`, `active`, `overdue`];
const ITEM_CONDITIONS = [`damaged`, `not_damaged`];

const rentalController = {
    markReturned: async function (req, res) {
        try {
            let user = null;
            
            if (req.session && req.session.userId) {
                user = await User.findById(req.session.userId);
            } else {
                user = null; 
            }
            
            if (!user) {
                return res.redirect('/login?error=Unauthorized Access! Please Login First!');
            }

            const rental = await Rental.findById(req.params.id);
            if (!rental||String(rental.lister) !== String(user._id)) {
                return res.status(403).send(`Not allowed`);
            }

            if (!RETURNABLE_STATUSES.includes(rental.status)) {
                return res.status(409).send(`Rental is not awaiting return`);
            }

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
            let user = null;
            
            if (req.session && req.session.userId) {
                user = await User.findById(req.session.userId);
            } else {
                user = null; 
            }
            
            if (!user) {
                return res.redirect('/login?error=Unauthorized Access! Please Login First!');
            }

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

            await Item.updateOne({ _id: rental.item }, { status: `Available` }, { runValidators: true });

            res.redirect(`/dashboard`);
        } catch (err) {
            console.error(err);
            res.status(500).send(`Error completing rental`);
        }
    }
};

module.exports = rentalController;
