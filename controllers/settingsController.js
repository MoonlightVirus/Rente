const User = require(`../models/UserModel.js`);

// helper to convert uploaded file buffer to data URI
function imageDataUri(file) {
    if (!file || !file.buffer) {
        return ``;
    }
    return `data:` + file.mimetype + `;base64,` + file.buffer.toString(`base64`);
}

const settingsController = {
    getAccountSettings: async function (req, res) {
        let user = null;

        if (req.session && req.session.userId) {
            user = await User.findById(req.session.userId);
        } else {
            user = null; 
        }

        if (!user) {
            return res.redirect('/login?error=Unauthorized Access! Please Login First!');
        }

        res.render('settings/account-settings', { user: user });
    },

    getPrivacySettings: async function (req, res) {
        let user = null;

        if (req.session && req.session.userId) {
            user = await User.findById(req.session.userId);
        } else {
            user = null; 
        }

        if (!user) {
            return res.redirect('/login?error=Unauthorized Access! Please Login First!');
        }
        res.render('settings/privacy-settings', { user: user });
    },

    getNotificationSettings: async function (req, res) {
        let user = null;

        if (req.session && req.session.userId) {
            user = await User.findById(req.session.userId);
        } else {
            user = null; 
        }

        if (!user) {
            return res.redirect('/login?error=Unauthorized Access! Please Login First!');
        }
        res.render('settings/notification-settings', { user: user });
    },

    getHelpCenter: async function (req, res) {
        let user = null;

        if (req.session && req.session.userId) {
            user = await User.findById(req.session.userId);
        } else {
            user = null; 
        }

        if (!user) {
            return res.redirect('/login?error=Unauthorized Access! Please Login First!');
        }
        res.render('settings/help-center', { user: user });
    },

    // change password (plain text for now)
    changePassword: async function (req, res) {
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

            if (user.password !== req.body.currentPassword) {
                return res.redirect(`/settings/account`);
            }

            if (!req.body.newPassword || req.body.newPassword !== req.body.confirmPassword) {
                return res.redirect(`/settings/account`);
            }

            user.password = req.body.newPassword;
            await user.save();

            res.redirect(`/settings/account`);
        } catch (err) {
            console.error(err);
            res.status(500).send(`Error changing password`);
        }
    },

    // upload government ID and mark user as verified
    uploadId: async function (req, res) {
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

            if (req.file) {
                user.verificationDetails = user.verificationDetails || {};
                user.verificationDetails.status = `verified`;
                user.verificationDetails.idType = req.body.idType || user.verificationDetails.idType;
                user.verificationDetails.validIdUrl = imageDataUri(req.file);
                user.verificationDetails.verifiedDate = new Date();
                await user.save();
            }

            res.redirect(`/settings/account`);
        } catch (err) {
            console.error(err);
            res.status(500).send(`Error uploading ID`);
        }
    }
};

module.exports = settingsController;
