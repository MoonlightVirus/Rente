const User = require(`../models/UserModel.js`);
const Item = require(`../models/ItemModel.js`);
const Rental = require(`../models/RentalModel.js`);
const ItemRequest = require(`../models/ItemRequestModel.js`);
const { drawStars } = require(`./profileHelpers.js`);

// Rentals where the item is still with the renter.
const OUT_STATUSES = [`approved`, `active`, `overdue`, `not_returned`];

// Rentals whose deposit has not been resolved yet: still out, plus returned
// rentals that are waiting for the lister to complete them.
const DEPOSIT_HOLD_STATUSES = [`approved`, `active`, `overdue`, `returned`, `not_returned`];

// The lister table needs the in-flight rentals and the returned ones awaiting
// completion, so both sets of action buttons remain available.
const TABLE_STATUSES = DEPOSIT_HOLD_STATUSES;

// Payment charges the renter when the rental is created, so every lifecycle
// status represents money that has already been collected.
const EARNING_STATUSES = [`approved`, `active`, `overdue`, `returned`, `completed`, `not_returned`];

const MONTH_LABELS = [`JAN`, `FEB`, `MAR`, `APR`, `MAY`, `JUN`, `JUL`, `AUG`, `SEP`, `OCT`, `NOV`, `DEC`];
const DAY_MS = 24 * 60 * 60 * 1000;

const TIER_RULES = [
    { tier: 1, label: `Tier 1`, borrowLimit: 500, minCompleted: 0, nextAt: 3 },
    { tier: 2, label: `Tier 2`, borrowLimit: 15000, minCompleted: 3, nextAt: 10 },
    { tier: 3, label: `Tier 3`, borrowLimit: Infinity, minCompleted: 10, nextAt: null }
];

async function getCurrentUser(req) {
    if (!req.userId) return null;
    return await User.findById(req.userId);
}

function money(value) {
    return `PHP ` + Number(value || 0).toLocaleString(`en-PH`, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function peso(value) {
    return `₱` + Number(value || 0).toLocaleString(`en-PH`, {
        maximumFractionDigits: 0
    });
}

function formatDate(value) {
    if (!value) return `—`;
    return new Date(value).toLocaleDateString(`en-US`, {
        month: `long`,
        day: `numeric`,
        year: `numeric`
    });
}

function shortId(id) {
    return String(id || ``).slice(-9).toUpperCase();
}

function daysLeftText(dueDate) {
    const due = new Date(dueDate);
    const now = new Date();
    const dueDay = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
    const nowDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const days = Math.round((dueDay - nowDay) / DAY_MS);

    if (days > 1) return `${days} Days Left`;
    if (days === 1) return `1 Day Left`;
    if (days === 0) return `Due Today`;

    let daySuffix = `s`;
    if (Math.abs(days) === 1) {
        daySuffix = ``;
    }
    return `${Math.abs(days)} Day${daySuffix} Overdue`;
}

function timeAgo(value) {
    const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);

    if (minutes < 60) return `${Math.max(minutes, 1)}m ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.round(hours / 24);
    if (days < 7) return `${days}d ago`;
    return formatDate(value);
}

function coverImage(value) {
    if (Array.isArray(value)) return value[0] || `/assets/images/items/notfound.png`;
    return value || `/assets/images/items/notfound.png`;
}

// The lifecycle never persists `overdue`; derive it from the due date so the
// dashboard stops showing a stale APPROVED badge on a rental that is late.
// Late only after the due day has passed.
function isRentalOverdue(rental) {
    if (![`approved`, `active`].includes(rental.status) || !rental.dueDate) {
        return false;
    }

    const due = new Date(rental.dueDate);
    const now = new Date();
    const dueDay = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
    const nowDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

    return nowDay > dueDay;
}

// Table badge colors come from .status.rented / .status.overdue.
function statusMeta(status, rental) {
    if (isRentalOverdue(rental)) {
        return { label: `OVERDUE`, className: `overdue`, badge: `OVERDUE` };
    }

    switch (status) {
        case `overdue`:
            return { label: `OVERDUE`, className: `overdue`, badge: `OVERDUE` };
        case `returned`:
            return { label: `RETURNED`, className: `rented`, badge: `RETURNED` };
        case `completed`:
            return { label: `COMPLETED`, className: `rented`, badge: `COMPLETED` };
        case `approved`:
            return { label: `APPROVED`, className: `rented`, badge: `APPROVED` };
        case `not_returned`:
            return { label: `NOT RETURNED`, className: `overdue`, badge: `NOT RETURNED` };
        default:
            return { label: `RENTED`, className: `rented`, badge: `ACTIVE` };
    }
}

function buildEarnings(rentals) {
    const now = new Date();
    const earning = rentals.filter((rental) => EARNING_STATUSES.includes(rental.status));

    const yearly = { labels: [], values: [] };
    for (let offset = 6; offset >= 0; offset--) {
        const month = new Date(now.getFullYear(), now.getMonth() - offset, 1);
        const total = earning
            .filter((rental) => {
                // Payment is charged at creation, so bucket by the payment date.
                const when = new Date(rental.createdAt || rental.endDate);
                return when.getFullYear() === month.getFullYear()
                    && when.getMonth() === month.getMonth();
            })
            .reduce((sum, rental) => sum + rental.rentalFee, 0);

        yearly.labels.push(MONTH_LABELS[month.getMonth()]);
        yearly.values.push(total);
    }

    const monthly = { labels: [`WK 1`, `WK 2`, `WK 3`, `WK 4`], values: [0, 0, 0, 0] };
    earning.forEach((rental) => {
        const when = new Date(rental.createdAt || rental.endDate);
        if (when.getFullYear() !== now.getFullYear() || when.getMonth() !== now.getMonth()) return;

        const week = Math.min(3, Math.floor((when.getDate() - 1) / 7));
        monthly.values[week] += rental.rentalFee;
    });

    return { yearly, monthly };
}

function buildMostRented(items, rentals, onlyThisMonth) {
    const now = new Date();

    let pool;
    if (onlyThisMonth) {
        pool = rentals.filter((rental) => {
            const when = new Date(rental.createdAt || rental.startDate);
            return when.getFullYear() === now.getFullYear()
                && when.getMonth() === now.getMonth();
        });
    } else {
        pool = rentals;
    }

    const rows = items.map((item) => ({
        label: item.title,
        count: pool.filter((rental) => rental.item && String(rental.item._id) === String(item._id)).length
    }));

    rows.sort((a, b) => b.count - a.count);
    const top = rows.slice(0, 6);

    return {
        labels: top.map((row) => row.label),
        values: top.map((row) => row.count)
    };
}

const dashboardController = {
    /**
     * Renders the lister dashboard.
     * GET /dashboard
     */
    getDashboardLister: async function (req, res) {
        try {
            const user = await getCurrentUser(req);

            if (!user) {
                return res.redirect('/login?error=Unauthorized Access! Please Login First!');
            }

            const [items, rentals] = await Promise.all([
                Item.find({ owner: user._id }).sort({ createdAt: -1 }).lean(),
                Rental.find({ lister: user._id })
                    .populate(`item`)
                    .populate(`renter`)
                    .sort({ createdAt: -1 })
                    .lean()
            ]);

            const outRentals = rentals.filter((rental) => rental.item && OUT_STATUSES.includes(rental.status));
            const tableRentals = rentals.filter((rental) => rental.item && TABLE_STATUSES.includes(rental.status));
            const totalProfit = rentals
                .filter((rental) => EARNING_STATUSES.includes(rental.status))
                .reduce((sum, rental) => sum + rental.rentalFee, 0);

            const tableRows = tableRentals.map((rental) => {
            const meta = statusMeta(rental.status, rental);

            let itemTitle;
            let idSource;
            if (rental.item) {
                itemTitle = rental.item.title;
                idSource = rental.item._id;
            } else {
                itemTitle = `Deleted item`;
                idSource = rental._id;
            }
            let borrower;
            if (rental.renter) {
                borrower = `${rental.renter.firstName} ${rental.renter.lastName}`;
            } else {
                borrower = `Unknown`;
            }
            return {
                rentalId: String(rental._id),
                itemTitle: itemTitle,
                shortId: shortId(idSource),
                fee: Number(rental.rentalFee || 0).toLocaleString(`en-PH`, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                borrower: borrower,
                period: `${formatDate(rental.startDate)} - ${formatDate(rental.endDate)}`,
                statusLabel: meta.label,
                statusClass: meta.className,
                isActive: [`active`, `approved`, `overdue`, `not_returned`].includes(rental.status),
                isReturned: rental.status === `returned`,
                depositWithholdDefault: rental.returnedOnTime === false || rental.item_condition === `damaged`
            };
        });

            const chartData = {
                earnings: buildEarnings(rentals),
                mostRented: {
                    yearly: buildMostRented(items, rentals, false),
                    monthly: buildMostRented(items, rentals, true)
                }
            };

            res.render(`dashboard/dashboard-lister`, {
                user: user,
                summary: {
                    activeItems: items.filter((item) => item.status === `Available`).length,
                    itemsOut: outRentals.length,
                    totalProfit: money(totalProfit)
                },
                rentals: tableRows,
                chartData: JSON.stringify(chartData)
            });
        } catch (err) {
            console.error(`getDashboardLister:`, err);
            res.status(500).send(`Error loading dashboard`);
        }
    },

    /**
     * Renders the renter dashboard.
     * GET /dashboard/renter
     */
    getDashboardRenter: async function (req, res) {
        try {
            const user = await getCurrentUser(req);

            if (!user) {
                return res.redirect('/login?error=Unauthorized Access! Please Login First!');
            }

            const [rentals, requests] = await Promise.all([
                Rental.find({ renter: user._id })
                    .populate(`item`)
                    .populate(`lister`)
                    .sort({ dueDate: 1 })
                    .lean(),
                ItemRequest.find({ requester: user._id }).sort({ createdAt: -1 }).lean()
            ]);

            const currentRented = rentals
                .filter((rental) => rental.item && OUT_STATUSES.includes(rental.status))
                .map((rental) => {
                    const meta = statusMeta(rental.status, rental);

                    let image;
                    let title;
                    if (rental.item) {
                        image = coverImage(rental.item.image);
                        title = rental.item.title;
                    } else {
                        image = `/assets/images/items/notfound.png`;
                        title = `Deleted item`;
                    }

                    let listerName;
                    if (rental.lister) {
                        listerName = `${rental.lister.firstName} ${rental.lister.lastName}`;
                    } else {
                        listerName = `Unknown`;
                    }

                    return {
                        image: image,
                        title: title,
                        listerName: listerName,
                        dueDate: formatDate(rental.dueDate),
                        daysLeft: daysLeftText(rental.dueDate),
                        rentTotal: peso(rental.rentalFee),
                        badge: meta.badge
                    };
                });

            const now = new Date();
            const spendThisMonth = rentals
                .filter((rental) => EARNING_STATUSES.includes(rental.status))
                .filter((rental) => {
                    const when = new Date(rental.createdAt || rental.startDate);
                    return when.getFullYear() === now.getFullYear() && when.getMonth() === now.getMonth();
                })
                .reduce((sum, rental) => sum + rental.rentalFee, 0);

            const depositHeld = rentals
                .filter((rental) => DEPOSIT_HOLD_STATUSES.includes(rental.status))
                .reduce((sum, rental) => sum + rental.deposit, 0);

            res.render(`dashboard/dashboard-renter`, {
                user: user,
                currentRented: currentRented,
                requests: requests.map((request) => {
                    let offersCount = 0;
                    if (Array.isArray(request.comments)) {
                        offersCount = request.comments.length;
                    }

                    return {
                        id: String(request._id),
                        title: request.title,
                        description: request.description,
                        offersCount: offersCount,
                        timeAgo: timeAgo(request.createdAt),
                        isClosed: request.status === 'closed'
                    };
                }),
                spend: {
                    total: peso(spendThisMonth),
                    deposit: peso(depositHeld)
                },
                metrics: buildMetrics(user, rentals),
                accountability: buildAccountability(user, rentals)
            });
        } catch (err) {
            console.error(`getDashboardRenter:`, err);
            res.status(500).send(`Error loading dashboard`);
        }
    }
};

function tierForCompleted(completedCount) {
    if (completedCount >= 10) return TIER_RULES[2];
    if (completedCount >= 3) return TIER_RULES[1];
    return TIER_RULES[0];
}

function buildMetrics(user, rentals) {
    const completed = rentals.filter((rental) => rental.status === `completed`);
    const refunded = completed.filter((rental) => rental.depositRefunded === true).length;
    let depositRefundRate = 0;
    if (completed.length) {
        depositRefundRate = Math.round((refunded / completed.length) * 100);
    }

    const completedCount = completed.length;
    const tierRule = tierForCompleted(completedCount);
    let nextRule = null; // tier is 1-based, next is at index = tier
    if (TIER_RULES[tierRule.tier]) {
        nextRule = TIER_RULES[tierRule.tier];
    }
    const progressTarget = tierRule.nextAt;

    let progressValue = completedCount;
    if (progressTarget) {
        progressValue = Math.min(completedCount, progressTarget);
    }

    let progressPercent = 100;
    if (progressTarget) {
        progressPercent = Math.round((progressValue / progressTarget) * 100);
    }

    let verificationLabel = `Not verified`;
    if (user.verificationDetails && user.verificationDetails.status === `verified`) {
        verificationLabel = `PH Govt ID Verified`;
    }

    let borrowLimit = peso(tierRule.borrowLimit);
    if (tierRule.borrowLimit === Infinity) {
        borrowLimit = `Unlimited`;
    }

    let tierProgress = `Max tier reached`;
    if (progressTarget) {
        tierProgress = `${progressValue} / ${progressTarget} Rentals`;
    }

    let nextTier = `Top Tier`;
    if (nextRule) {
        nextTier = `${nextRule.label} Renter`;
    }

    let verificationClass = `unverified`;
    if (user.verificationDetails && user.verificationDetails.status === `verified`) {
        verificationClass = `identified`;
    }

    const renterStars = drawStars(user.renterScore || 0).map((star) => {
        let className = `iconOrange outlinestar-icon`;
        if (star.state === `full`) {
            className = `iconOrange star-icon`;
        } else if (star.state === `half`) {
            className = `iconOrange halfstar-icon`;
        }
        return { className: className };
    });

    return {
        trustScore: Number(user.renterScore || 0).toFixed(1),
        reviewCount: user.reviewCount || 0,
        renterStars: renterStars,
        verificationLabel: verificationLabel,
        verificationClass: verificationClass,
        completedRentals: completedCount,
        depositRefundRate: depositRefundRate,
        tierLabel: `${tierRule.label} Verified`,
        borrowLimit: borrowLimit,
        tierProgress: tierProgress,
        tierProgressPercent: progressPercent,
        nextTier: nextTier
    };
}

function depositPenalty(rental, lockedLabel, releasedLabel) {
    if (rental.depositRefunded === true) {
        return releasedLabel;
    }
    return lockedLabel;
}

function buildAccountability(user, rentals) {
    // Damage is physical condition; deposit refund is tracked separately.
    const lateRentals = rentals.filter((rental) =>
        rental.status === `not_returned`
        || rental.returnedOnTime === false
        || isRentalOverdue(rental)
        || (rental.status === `overdue` && rental.dueDate && isRentalOverdue({ status: `approved`, dueDate: rental.dueDate }))
    );
    const damageRentals = rentals.filter((rental) =>
        rental.item_condition === `damaged`
    );

    // a rental can be both late and damaged
    // function will count it once per type but track records separately
    const records = [];
    lateRentals.forEach((rental) => {
        let itemTitle = `Deleted item`;
        if (rental.item && rental.item.title) {
            itemTitle = rental.item.title;
        }

        const isNotReturned = rental.status === `not_returned`;
        let type = `Late Return`;
        let statusClass = `review`;
        let statusLabel = `LATE`;
        if (isNotReturned) {
            type = `Not Returned`;
            statusClass = `locked`;
            statusLabel = `NOT RETURNED`;
        }

        records.push({
            itemTitle: itemTitle,
            type: type,
            date: formatDate(rental.dueDate || rental.updatedAt || rental.createdAt),
            penalty: depositPenalty(rental, `Warning & Deposit Lock`, `Warning (Deposit Released)`),
            statusClass: statusClass,
            statusLabel: statusLabel
        });
    });
    damageRentals.forEach((rental) => {
        let itemTitle = `Deleted item`;
        if (rental.item && rental.item.title) {
            itemTitle = rental.item.title;
        }

        records.push({
            itemTitle: itemTitle,
            type: `Damage Report`,
            date: formatDate(rental.updatedAt || rental.endDate || rental.createdAt),
            penalty: depositPenalty(rental, `Deposit Lock`, `Damage Report (Deposit Released)`),
            statusClass: `locked`,
            statusLabel: `DAMAGED`
        });
    });

    records.sort((a, b) => new Date(b.date) - new Date(a.date));

    const lateReturns = lateRentals.length;
    const damages = damageRentals.length;
    const totalViolations = lateReturns + damages;

    let standingClass = `good`;
    let standingLabel = `Good Standing`;
    if (user.accountStatus === `banned` || totalViolations >= 3) {
        standingClass = `banned`;
        standingLabel = `Banned`;
    } else if (user.accountStatus === `suspended` || totalViolations >= 1) {
        standingClass = `warning`;
        standingLabel = `Warning`;
    }

    return {
        standingClass,
        standingLabel,
        lateReturns,
        damages,
        totalViolations,
        records
    };
}

module.exports = dashboardController;
