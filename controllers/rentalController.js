const Rental = require(`../models/RentalModel.js`);
const Item = require(`../models/ItemModel.js`);
const User = require(`../models/UserModel.js`);

const rentalController = {
    approveRental: async function (req, res) {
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

            rental.status = `approved`;
            await rental.save();

            await Item.updateOne({ _id: rental.item },{ status: `Rented` },{ runValidators: true });

            res.redirect(`/dashboard`);
        } catch (err) {
            console.error(err);
            res.status(500).send(`Error approving rental`);
        }
    },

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

            rental.status = `returned`;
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

            rental.status = `completed`;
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
