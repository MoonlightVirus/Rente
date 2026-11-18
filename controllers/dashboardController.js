const User = require(`../models/UserModel.js`);
const Item = require(`../models/ItemModel.js`);
const Rental = require(`../models/RentalModel.js`);
const ItemRequest = require(`../models/ItemRequestModel.js`);

// Rentals that still count as "the item is out right now".
const OUT_STATUSES = [`pending`, `approved`, `active`, `overdue`, `returned`, `completed`];

// Rentals that have earned (or will earn) the lister money.
const EARNING_STATUSES = [`active`, `overdue`, `returned`, `completed`];

const MONTH_LABELS = [`JAN`, `FEB`, `MAR`, `APR`, `MAY`, `JUN`, `JUL`, `AUG`, `SEP`, `OCT`, `NOV`, `DEC`];
const DAY_MS = 24 * 60 * 60 * 1000;

const BORROW_LIMITS = {
    1: 5000,
    2: 10000,
    3: 15000,
    4: 25000,
    5: 50000
};

async function getCurrentUser(req) {
    if (req.session && req.session.userId) {
        return await User.findById(req.session.userId);
    }
    return await User.findOne().sort({ createdAt: -1 });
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
    const days = Math.ceil((new Date(dueDate).getTime() - Date.now()) / DAY_MS);

    if (days > 1) return `${days} Days Left`;
    if (days === 1) return `1 Day Left`;
    if (days === 0) return `Due Today`;
    return `${Math.abs(days)} Day${Math.abs(days) === 1 ? `` : `s`} Overdue`;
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

// Table badge colors come from .status.rented / .status.overdue / .status.pending.
function statusMeta(status) {
    switch (status) {
        case `overdue`:
            return { label: `OVERDUE`, className: `overdue`, badge: `OVERDUE` };
        case `returned`:
            return { label: `RETURNED`, className: `rented`, badge: `RETURNED` };
        case `completed`:
            return { label: `COMPLETED`, className: `rented`, badge: `COMPLETED` };
        case `pending`:
            return { label: `PENDING`, className: `pending`, badge: `PENDING` };
        case `approved`:
            return { label: `APPROVED`, className: `rented`, badge: `APPROVED` };
        case `cancelled`:
            return { label: `CANCELLED`, className: `overdue`, badge: `CANCELLED` };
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
                const when = new Date(rental.endDate || rental.createdAt);
                return when.getFullYear() === month.getFullYear()
                    && when.getMonth() === month.getMonth();
            })
            .reduce((sum, rental) => sum + rental.rentalFee, 0);

        yearly.labels.push(MONTH_LABELS[month.getMonth()]);
        yearly.values.push(total);
    }

    const monthly = { labels: [`WK 1`, `WK 2`, `WK 3`, `WK 4`], values: [0, 0, 0, 0] };
    earning.forEach((rental) => {
        const when = new Date(rental.endDate || rental.createdAt);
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
            const when = new Date(rental.startDate || rental.createdAt);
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
    getDashboardLister: async function (req, res) {
        try {
            const user = await getCurrentUser(req);

            if (!user) {
                return res.render(`dashboard/dashboard-lister`, {
                    user: null,
                    summary: { activeItems: 0, itemsOut: 0, totalProfit: money(0), pendingRequests: 0 },
                    rentals: [],
                    chartData: JSON.stringify({
                        earnings: { yearly: { labels: [], values: [] }, monthly: { labels: [], values: [] } },
                        mostRented: { yearly: { labels: [], values: [] }, monthly: { labels: [], values: [] } }
                    })
                });
            }

            const [items, rentals] = await Promise.all([
                Item.find({ owner: user._id }).sort({ createdAt: -1 }).lean(),
                Rental.find({ lister: user._id })
                    .populate(`item`)
                    .populate(`renter`)
                    .sort({ createdAt: -1 })
                    .lean()
            ]);

            const outRentals = rentals.filter((rental) => OUT_STATUSES.includes(rental.status));
            const totalProfit = rentals
                .filter((rental) => EARNING_STATUSES.includes(rental.status))
                .reduce((sum, rental) => sum + rental.rentalFee, 0);

            const tableRows = outRentals.map((rental) => {
            const meta = statusMeta(rental.status);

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
                isPending: rental.status === `pending`,
                isActive: rental.status === `active` || rental.status === `approved`,
                isReturned: rental.status === `returned`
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
                    totalProfit: money(totalProfit),
                    pendingRequests: rentals.filter((rental) => rental.status === `pending`).length
                },
                rentals: tableRows,
                chartData: JSON.stringify(chartData)
            });
        } catch (err) {
            console.error(`getDashboardLister:`, err);
            res.status(500).send(`Error loading dashboard`);
        }
    },

    // /dashboard/renter - what the current user is borrowing
    getDashboardRenter: async function (req, res) {
        try {
            const user = await getCurrentUser(req);

            if (!user) {
                return res.render(`dashboard/dashboard-renter`, {
                    user: null,
                    currentRented: [],
                    requests: [],
                    spend: { total: peso(0), deposit: peso(0) },
                    metrics: emptyMetrics()
                });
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
                .filter((rental) => OUT_STATUSES.includes(rental.status))
                .map((rental) => {
            const meta = statusMeta(rental.status);

            let image;
            let title;
            if (rental.item) {
                image = rental.item.image;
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
                    const when = new Date(rental.startDate);
                    return when.getFullYear() === now.getFullYear() && when.getMonth() === now.getMonth();
                })
                .reduce((sum, rental) => sum + rental.rentalFee, 0);

            const depositHeld = rentals
                .filter((rental) => OUT_STATUSES.includes(rental.status))
                .reduce((sum, rental) => sum + rental.deposit, 0);

            res.render(`dashboard/dashboard-renter`, {
                user: user,
                currentRented: currentRented,
                requests: requests.map((request) => ({
                    title: request.title,
                    description: request.description,
                    offersCount: request.offersCount,
                    timeAgo: timeAgo(request.createdAt)
                })),
                spend: {
                    total: peso(spendThisMonth),
                    deposit: peso(depositHeld)
                },
                metrics: buildMetrics(user, rentals)
            });
        } catch (err) {
            console.error(`getDashboardRenter:`, err);
            res.status(500).send(`Error loading dashboard`);
        }
    }
};

function emptyMetrics() {
    return {
        trustScore: `0.0`,
        reviewCount: 0,
        verificationLabel: `Not verified`,
        onTimeRate: 0,
        itemCareRate: 0,
        completedBorrows: 0,
        depositRefundRate: 0,
        tierLabel: `Tier 1`,
        borrowLimit: peso(BORROW_LIMITS[1]),
        tierProgress: `0 / 5 Rentals`,
        tierProgressPercent: 0,
        nextRank: `Tier 2 Renter`
    };
}

function buildMetrics(user, rentals) {
    const completed = rentals.filter((rental) => rental.status === `completed`);
    const onTime = completed.filter((rental) => rental.returnedOnTime === true).length;
    const refunded = completed.filter((rental) => rental.depositRefunded === true).length;

    const onTimeRate = completed.length ? Math.round((onTime / completed.length) * 100) : 0;
    const itemCareRate = completed.length ? Math.round((refunded / completed.length) * 100) : 0;

    const tier = user.renterRank || 1;
    const progress = completed.length % 5;

    return {
        trustScore: Number(user.renterScore || 0).toFixed(1),
        reviewCount: user.reviewCount || 0,
        verificationLabel: user.verificationDetails && user.verificationDetails.status === `verified`
            ? `PH Govt ID Verified`
            : `Not verified`,
        onTimeRate: onTimeRate,
        itemCareRate: itemCareRate,
        completedBorrows: completed.length,
        depositRefundRate: itemCareRate,
        tierLabel: `Tier ${tier} Verified`,
        borrowLimit: peso(BORROW_LIMITS[tier] || BORROW_LIMITS[1]),
        tierProgress: `${progress} / 5 Rentals`,
        tierProgressPercent: Math.round((progress / 5) * 100),
        nextRank: tier < 5 ? `Tier ${tier + 1} Renter` : `Top Tier`
    };
}

module.exports = dashboardController;
