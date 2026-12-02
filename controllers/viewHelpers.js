
const PLACEHOLDER_AVATAR = `/assets/images/profile-picture-placeholder.jpg`;
const PLACEHOLDER_ITEM = `/assets/images/items/notfound.png`;

function displayName(user) {
    if (!user) return `Unknown`;
    return `${user.firstName || ``} ${user.lastName || ``}`.trim() || user.username || `Unknown`;
}

function avatar(user) {
    return (user && user.profilePic) || PLACEHOLDER_AVATAR;
}

function formatDate(value) {
    if (!value) return `—`;
    return new Date(value).toLocaleDateString(`en-US`, {
        month: `long`,
        day: `numeric`,
        year: `numeric`
    });
}

// "3h ago" / "2d ago" - the relative stamps used by the request feed.
function timeAgo(value) {
    if (!value) return ``;
    const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);

    if (minutes < 1) return `Just now`;
    if (minutes < 60) return `${minutes}m ago`;

    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours}h ago`;

    const days = Math.round(hours / 24);
    if (days < 7) return `${days}d ago`;

    return formatDate(value);
}

function fallbackLogin(req, res) {
    if (!req.session || !req.session.userId) {
        return res.redirect('/login?error=Unauthorized Access! Please Login First!');
    }
    return null;
}

function coverImage(value) {
    if (Array.isArray(value)) return value[0] || PLACEHOLDER_ITEM;
    return value || PLACEHOLDER_ITEM;
}

module.exports = {
    PLACEHOLDER_AVATAR,
    PLACEHOLDER_ITEM,
    displayName,
    avatar,
    formatDate,
    timeAgo,
    fallbackLogin,
    coverImage
};
