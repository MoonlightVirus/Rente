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

    await User.updateOne(
        { _id: listerId },
        {
            $set: {
                listerScore: summary ? summary.average : 0,
                listerReviewCount: summary ? summary.count : 0
            }
        }
    );
}

module.exports = { recalculateListerScore };
