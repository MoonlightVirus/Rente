const User = require('../models/UserModel.js');
const { imageDataUri } = require('./profileHelpers.js');
const { validationResult } = require('express-validator');
const bcrypt = require('bcrypt');
const saltRounds = 10;

const settingsController = {

    /**
     * Renders the account settings page.
     * GET /settings/account
     */
    getAccountSettings: async function (req, res) {
        const user = await User.findById(req.userId);

        res.render('settings/account-settings', { user: user });
    },

    /**
     * Changes the user's password.
     * POST /settings/account/password
     */
    changePassword: async function (req, res) {
        try {
            var errors = validationResult(req);
            if (!errors.isEmpty()) {
                if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
                    return res.status(400).json({ success: false, errors: {} });
                }
                return res.redirect('/settings/account');
            }

            const user = await User.findById(req.userId);

            const equal = bcrypt.compare(req.body.currentPassword, user.password);

            if (!equal) {
                if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
                    return res.status(400).json({ success: false, errors: { currentPassword: 'Current password is incorrect.' } });
                }
                return res.redirect('/settings/account');
            }

            let newPassword = req.body.newPassword;

            if (!newPassword || newPassword.length < 8) { 
                if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
                    return res.status(400).json({ success: false, errors: { newPassword: 'New password should contain at least 8 characters.' } });
                }
                return res.redirect('/settings/account'); 
            }

            const check = bcrypt.compare(user.password, newPassword);

            if (!check) {
                user.password = await bcrypt.hash(newPassword, saltRounds);
            } else {
                if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
                    return res.status(400).json({ success: false, errors: { newPassword: 'New Password should not be the same as Old Password.' } });
                }
                return res.redirect('/settings/account');
            }

            await user.save();
            req.session.successMessage = 'Password changed successfully.';
            if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
                return res.json({ success: true });
            }
            return res.redirect('/settings/account');
        } catch (err) {
            if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
                return res.status(500).json({ success: false, message: 'Error changing password' });
            }
            return res.status(500).render('error', { errorMessage: 'Error changing password' });
        }
    },

    /**
     * Uploads a government ID and marks user as verified.
     * POST /settings/account/verify
     */
    uploadId: async function (req, res) {
        try {
            const user = await User.findById(req.userId);

            if (req.file) {
                let verificationDetails = user.verificationDetails;
                if (!verificationDetails) {
                    verificationDetails = {};
                    user.verificationDetails = verificationDetails;
                }
                verificationDetails.status = 'verified';
                let idType = req.body.idType;
                if (!idType) {
                    idType = verificationDetails.idType;
                }
                verificationDetails.idType = idType;
                verificationDetails.validIdUrl = imageDataUri(req.file);
                verificationDetails.verifiedDate = new Date();
                await user.save();
            }
            req.session.successMessage = 'ID uploaded and verified successfully.';
            res.redirect('/settings/account');
        } catch (err) {
            console.error(err);
            res.status(500).render('error', { errorMessage: 'Error uploading ID' });
        }
    },

    deleteAccount: async function (req, res) {
        try {
            const userId = req.userId;

            const user = await User.findById(req.userId);
            if (!user) {
                if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
                    return res.status(404).json({ success: false, message: 'User not found' });
                }
                return res.redirect('/login');
            }

            await Item.deleteMany({owner: userId});
            await Rental.deleteMany({ $or: [{lister: userId}, {renter: userId}] });
            await Review.deleteMany({reviewer: userId});
            await ItemRequest.deleteMany({requester: userId});

            await User.deleteOne({_id: userId});

            req.session.destroy (function () {
                if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
                    return res.json({ success: true, redirect: '/login' });
                }
                req.session.successMessage = 'Account deleted successfully.';
                res.redirect('/login');
            });

        } catch (err) {
            console.error(err);
            if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
                return res.status(500).json({ success: false, message: 'Error deleting account' });
            }
            res.status(500).render('error', { errorMessage: 'Error deleting account' });
        }
    }
};

module.exports = settingsController;