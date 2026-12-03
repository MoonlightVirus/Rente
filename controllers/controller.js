const controller = {
    /**
     * Renders the index page. (login page)
     * GET /
     */
    getIndex: function (req, res) {
        
        if(req.session && req.session.userId) {
            return res.redirect('/dashboard');
        }

        res.render('landing/index');
    },

    /**
     * Renders the error page with an optional error message.
     * GET /error?error=message
     */
    getError: function (req, res) {
        const errorMessage = req.query.error || 'An error occurred';
        res.render('error', { errorMessage: errorMessage });
    }
};

module.exports = controller;