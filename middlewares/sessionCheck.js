// middleware/sessionCheck.js

/**
 * Middleware to check if user is logged in, makes it easier and convenient as a function.
 * If no session exists, redirects to login with an error.
 * If it has session, calls next() so the controller can proceed.
 */
function checkSession(req, res, next) {
    if (!req.session || !req.session.userId) {
        return res.redirect('/login?error=Unauthorized Access! Please Login First!');
    }
    req.userId = req.session.userId;
    next();
}

module.exports = checkSession;