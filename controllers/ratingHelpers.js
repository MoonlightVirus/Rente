const Item = require('../models/ItemModel.js');
const Review = require('../models/ReviewModel.js');
const User = require('../models/UserModel.js');

async function recalculateListerScore(listerId) {
    const itemIds = await Item.distinct('_id', { owner: listerId });
    const [summary] = await Review.aggregate([
        { $match: { item: { $in: itemIds } } },
        {
            $group: {
                _id: null,
                average: { $avg: '$rating' },
                count: { $sum: 1 }
            }
        }
    ]);

    let listerScore = 0;
    let listerReviewCount = 0;
    if (summary) {
        listerScore = summary.average;
        listerReviewCount = summary.count;
    }

    await User.updateOne(
        { _id: listerId },
        {
            $set: {
                listerScore: listerScore,
                listerReviewCount: listerReviewCount
            }
        }
    );
}

module.exports = { recalculateListerScore };
