const { displayName, avatar, timeAgo, formatDate } = require('./viewHelpers.js');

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
 * Helper: returns a date string in YYYY-MM-DD format, offset by daysFromNow.
 * @param {number} daysFromNow - number of days to offset from today
 * @returns {string} date string
 */
function dateInputValue(daysFromNow) {
    const date = new Date();
    date.setDate(date.getDate() + daysFromNow);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return date.getFullYear() + '-' + month + '-' + day;
}

/**
 * Helper: escapes regular-expression metacharacters in user input so it can be
 * searched literally. Prevents SyntaxError/ReDoS from patterns like "[".
 * @param {string} value - raw user input
 * @returns {string} escaped string safe to pass to new RegExp
 */
function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Helper: returns the badge label shown next to a commenter's name.
 * @param {Object} author - user document
 * @returns {string} badge label
 */
function getCommentBadge(author) {
    let badge = 'Lister';
    if (author && author.verificationDetails && author.verificationDetails.status === 'verified') {
        badge = 'Verified Lister';
    }
    return badge;
}

/**
 * Helper: transforms a request document into a card object for the feed.
 * @param {Object} request - ItemRequest document
 * @returns {Object} card object
 */
function toRequestCard(request) {
    return {
        id: String(request._id),
        posterName: displayName(request.requester),
        posterAvatar: avatar(request.requester),
        timeAgo: timeAgo(request.createdAt),
        title: request.title,
        description: request.description,
        image: request.image,
        category: request.category,
        offersCount: (request.comments || []).length
    };
}

/**
 * Helper: transforms a request document into a detail object.
 * @param {Object} request - ItemRequest document
 * @returns {Object} detail object
 */
function toRequestDetail(request) {
    return {
        ...toRequestCard(request),
        postedAt: timeAgo(request.createdAt),
        comments: (request.comments || []).map((comment) => ({
            authorName: displayName(comment.author),
            authorAvatar: avatar(comment.author),
            authorBadge: getCommentBadge(comment.author),
            timeAgo: timeAgo(comment.createdAt),
            body: comment.body,
            listingUrl: comment.listingUrl
        }))
    };
}

/**
 * Helper: returns a MongoDB sort object based on the sort parameter.
 * @param {string} sort - 'ascending', 'descending', or undefined
 * @returns {Object} sort object
 */
function getItemSort(sort) {
    if (sort === 'ascending') {
        return { dailyRate: 1 };
    } else if (sort === 'descending') {
        return { dailyRate: -1 };
    }
    return { createdAt: -1 };
}

/**
 * Helper: returns the average rating or 0 if undefined.
 * @param {number} rating - average rating value
 * @returns {number} rating or 0
 */
function getItemAvgRating(rating) {
    if (rating === undefined) {
        return 0;
    }
    return rating;
}

module.exports = {
    imageDataUri,
    dateInputValue,
    getCommentBadge,
    toRequestCard,
    toRequestDetail,
    getItemSort,
    getItemAvgRating,
    escapeRegExp
};