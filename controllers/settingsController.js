const User = require('../models/UserModel.js');
const { imageDataUri } = require('./profileHelpers.js');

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
     * Renders the privacy settings page.
     * GET /settings/privacy
     */
    getPrivacySettings: async function (req, res) {
        const user = await User.findById(req.userId);

        res.render('settings/privacy-settings', { user: user });
    },

    /**
     * Renders the notification settings page.
     * GET /settings/notifications
     */
    getNotificationSettings: async function (req, res) {
        const user = await User.findById(req.userId);

        res.render('settings/notification-settings', { user: user });
    },

    /**
     * Renders the help center page.
     * GET /settings/help
     */
    getHelpCenter: async function (req, res) {
        const user = await User.findById(req.userId);

        res.render('settings/help-center', { user: user });
    },

    /**
     * Changes the user's password.
     * POST /settings/account/password
     */
    changePassword: async function (req, res) {
        try {
            const user = await User.findById(req.userId);

            if (user.password !== req.body.currentPassword) {
                return res.redirect('/settings/account');
            }

            let newPassword = req.body.newPassword;
            let confirmPassword = req.body.confirmPassword;
            if (!newPassword || newPassword !== confirmPassword) {
                return res.redirect('/settings/account');
            }

            user.password = newPassword;
            await user.save();

            res.redirect('/settings/account');
        } catch (err) {
            console.error(err);
            res.status(500).render('error', { errorMessage: 'Error changing password' });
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

            res.redirect('/settings/account');
        } catch (err) {
            console.error(err);
            res.status(500).render('error', { errorMessage: 'Error uploading ID' });
        }
    }
};

module.exports = settingsController;