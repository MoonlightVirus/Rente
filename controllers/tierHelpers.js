const Rental = require('../models/RentalModel.js');

const TIER_RULES = [
    { tier: 1, label: 'Tier 1', borrowLimit: 500, minCompleted: 0, nextAt: 3 },
    { tier: 2, label: 'Tier 2', borrowLimit: 15000, minCompleted: 3, nextAt: 10 },
    { tier: 3, label: 'Tier 3', borrowLimit: Infinity, minCompleted: 10, nextAt: null }
];

function tierForCompleted(completedCount) {
    if (completedCount >= 10) return TIER_RULES[2];
    if (completedCount >= 3) return TIER_RULES[1];
    return TIER_RULES[0];
}

async function getRenterTier(renterId) {
    const completedCount = await Rental.countDocuments({ renter: renterId, status: 'completed' });
    const rule = tierForCompleted(completedCount);
    return {
        tier: rule.tier,
        label: rule.label,
        borrowLimit: rule.borrowLimit,
        completedCount
    };
}

function exceedsBorrowLimit(borrowLimit, amount) {
    return borrowLimit !== Infinity && Number(amount) > borrowLimit;
}

module.exports = {
    TIER_RULES,
    tierForCompleted,
    getRenterTier,
    exceedsBorrowLimit
};
