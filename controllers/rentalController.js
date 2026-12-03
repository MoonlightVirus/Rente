const Rental = require('../models/RentalModel.js');
const Item = require('../models/ItemModel.js');
const User = require('../models/UserModel.js');


// This controller is for handling the rental status in the lister dashboard, like approving rentals, marking them as returned, and completing rentals.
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
            if (!rental || String(rental.lister) !== String(user._id)) {
                return res.status(403).send('Not allowed');
            }

            rental.status = 'returned';
            await rental.save();
            req.session.successMessage = 'Rental marked as returned.';
            await Item.updateOne({ _id: rental.item }, { status: 'Returned' }, { runValidators: true });

            res.redirect('/dashboard');
        } catch (err) {
            console.error(err);
            res.status(500).render('error', { errorMessage: 'Error marking returned' });
        }
    },

    /**
     * Marks a rental as completed and sets item back to available.
     * POST /rentals/:id/complete
     */
    completeRental: async function (req, res) {
        try {
            const user = await User.findById(req.userId);

            const rental = await Rental.findById(req.params.id);
            if (!rental || String(rental.lister) !== String(user._id)) {
                return res.status(403).send('Not allowed');
            }

            rental.status = 'completed';
            await rental.save();
            req.session.successMessage = 'Rental completed successfully.';
            await Item.updateOne({ _id: rental.item }, { status: 'Available' }, { runValidators: true });

            res.redirect('/dashboard');
        } catch (err) {
            console.error(err);
            res.status(500).render('error', { errorMessage: 'Error completing rental' });
        }
    }
};

module.exports = rentalController;