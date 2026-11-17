const settingsController = {
    getAccountSettings: function (req, res) { 
        res.render('settings/account-settings'); 
    },
    getPrivacySettings: function (req, res) { 
        res.render('settings/privacy-settings'); 
    },
    getNotificationSettings: function (req, res) { 
        res.render('settings/notification-settings'); 
    },
    getHelpCenter: function (req, res) { 
        res.render('settings/help-center'); 
    }
};

module.exports = settingsController;
