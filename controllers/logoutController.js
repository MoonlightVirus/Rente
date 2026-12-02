const logoutController = {

    /**
     * Destroys the session and redirects to login.
     * GET /logout
     */
    getLogout: function (req, res) {
        req.session.destroy(function () {
            res.redirect('/login');
        });
    }
};

module.exports = logoutController;