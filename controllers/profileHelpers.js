const User = require('../models/UserModel.js');

/**
 * Helper: converts an uploaded file buffer to a data URI for MongoDB storage.
 * @param {Object} file - Multer file object with buffer and mimetype
 * @returns {string} data URI string or empty string
 */
function imageDataUri(file) {
    if (!file || !file.buffer) {
        return '';
    }
    return 'data:' + file.mimetype + ';base64,' + file.buffer.toString('base64');
}

/**
 * Helper: fetches a user by session userId, then falls back to req.params.id or req.params.userId.
 * Usually used for lister profile pages now, since session userId alr does it for user.
 * @param {Object} req - Express request object
 * @returns {Object|null} user document or null
 */
async function getUser(req) {
    if (req && req.userId) {
        return await User.findById(req.userId);
    }
    if (req && req.params && req.params.id) {
        return await User.findById(req.params.id);
    }
    if (req && req.params && req.params.userId) {
        return await User.findById(req.params.userId);
    }
    return null;
}

/**
 * Helper: builds an array of star objects for rendering a score (0-5).
 * @param {number} score - rating score
 * @returns {Array} array of { state: 'full' | 'half' | 'empty' }
 */
function drawStars(score) {
    const starScore = Math.max(0, Math.min(5, Number(score) || 0));
    const full = Math.floor(starScore);
    const half = starScore - full >= 0.5;
    const stars = [];

    for (let i = 1; i <= 5; i++) {
        if (i <= full) {
            stars.push({ state: 'full' });
        } else if (i === full + 1 && half) {
            stars.push({ state: 'half' });
        } else {
            stars.push({ state: 'empty' });
        }
    }
    return stars;
}

module.exports = {
    imageDataUri,
    getUser,
    drawStars
};