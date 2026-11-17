const dashboardController = {
    getDashboardLister: function (req, res) {
        res.render('dashboard/dashboard-lister');
    },

    getDashboardRenter: function (req, res) {
        res.render('dashboard/dashboard-renter');
    }
};

module.exports = dashboardController;
