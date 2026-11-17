const profileController = {
    getProfileEdit: function (req, res) { 
        res.render('profile/profile-edit'); 
    },
    getProfileListings: function (req, res) { 
        res.render('profile/listings-profile'); 
    },
    getProfileHistory: function (req, res) { 
        res.render('profile/history-profile'); 
    }
};

module.exports = profileController;
