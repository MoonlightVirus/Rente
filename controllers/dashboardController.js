const User = require(`../models/UserModel.js`);

const dashboardController = {
    getDashboardLister: async function (req, res) {
        const user = await User.findOne().sort({ createdAt: -1 });
        res.render('dashboard/dashboard-lister', {user: user});
    },

    getDashboardRenter: async function (req, res) {
        const user = await User.findOne().sort({ createdAt: -1 });
        res.render('dashboard/dashboard-renter', {user: user});
    }
};

module.exports = dashboardController;
